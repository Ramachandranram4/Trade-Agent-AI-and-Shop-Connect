import * as XLSX from "xlsx";

export const SHOP_INVENTORY_WORKBOOKS = [
  { shopName: "Babu Electricals", fileName: "BAB_Electricals_Inventory.xlsx" },
  { shopName: "Ram Electricals", fileName: "RAM_Electricals_Inventory.xlsx" },
  { shopName: "Sri Murugan Electricals", fileName: "SME_Electricals_Inventory.xlsx" },
  { shopName: "Lakshmi Electricals", fileName: "LAK_Electricals_Inventory.xlsx" },
  { shopName: "National Electricals", fileName: "NAT_Electricals_Inventory.xlsx" },
] as const;

export const INVENTORY_IMPORT_HEADERS = [
  "shop_name",
  "sku",
  "category",
  "product_name",
  "brand",
  "model",
  "specifications",
  "unit",
  "selling_price_inr",
  "stock_quantity",
  "availability",
  "gst_rate_percent",
  "is_demo_inventory",
  "last_updated",
] as const;

const REQUIRED_HEADERS = [
  "shop_name",
  "sku",
  "category",
  "product_name",
  "unit",
  "selling_price_inr",
  "stock_quantity",
  "availability",
] as const;

const AVAILABLE_VALUES = new Set(["in_stock", "in stock", "available", "yes", "true", "1"]);
const UNAVAILABLE_VALUES = new Set([
  "out_of_stock",
  "out of stock",
  "unavailable",
  "no",
  "false",
  "0",
]);

export interface InventoryImportRow {
  rowNumber: number;
  shopName: string;
  sku: string;
  category: string;
  productName: string;
  brand: string;
  model: string;
  specifications: string;
  unit: string;
  sellingPriceInr: number;
  stockQuantity: number;
  availability: string;
  gstRatePercent: number | null;
  isDemoInventory: boolean;
  sourceUpdatedAt: string | null;
  inStock: boolean;
  valid: boolean;
  errors: string[];
}

export interface ParsedInventoryWorkbook {
  rows: InventoryImportRow[];
  errors: string[];
}

function headerName(value: unknown): string {
  return String(value ?? "")
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");
}

function text(value: unknown): string {
  return String(value ?? "").trim();
}

function numberValue(value: unknown): number | null {
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  const cleaned = text(value).replace(/[₹,\s]/g, "");
  if (!cleaned) return null;
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : null;
}

function booleanValue(value: unknown): boolean | null {
  if (typeof value === "boolean") return value;
  const normalized = text(value).toLowerCase();
  if (!normalized) return false;
  if (["true", "yes", "1"].includes(normalized)) return true;
  if (["false", "no", "0"].includes(normalized)) return false;
  return null;
}

function sourceDate(value: unknown): string | null | undefined {
  if (value === null || value === undefined || text(value) === "") return null;
  if (value instanceof Date && Number.isFinite(value.getTime())) return value.toISOString();

  if (typeof value === "number") {
    const parsed = XLSX.SSF.parse_date_code(value);
    if (!parsed) return undefined;
    const date = new Date(
      Date.UTC(
        parsed.y,
        parsed.m - 1,
        parsed.d,
        parsed.H,
        parsed.M,
        Math.floor(parsed.S)
      )
    );
    return Number.isFinite(date.getTime()) ? date.toISOString() : undefined;
  }

  const date = new Date(text(value));
  return Number.isFinite(date.getTime()) ? date.toISOString() : undefined;
}

export async function parseInventoryWorkbook(
  file: File,
  expectedShopName: string
): Promise<ParsedInventoryWorkbook> {
  if (!/\.(xlsx|xls)$/i.test(file.name)) {
    return { rows: [], errors: ["Choose an Excel workbook with an .xlsx or .xls extension."] };
  }

  let workbook: XLSX.WorkBook;
  try {
    workbook = XLSX.read(await file.arrayBuffer(), { type: "array", cellDates: true });
  } catch {
    return { rows: [], errors: ["This file could not be read as an Excel workbook."] };
  }

  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) return { rows: [], errors: ["The workbook does not contain a worksheet."] };

  const matrix = XLSX.utils.sheet_to_json<unknown[]>(workbook.Sheets[firstSheetName], {
    header: 1,
    defval: "",
    blankrows: true,
    raw: true,
  });
  if (!matrix.length) return { rows: [], errors: ["The worksheet is empty."] };

  const headers = matrix[0].map(headerName);
  const missingHeaders = REQUIRED_HEADERS.filter((header) => !headers.includes(header));
  if (missingHeaders.length) {
    return {
      rows: [],
      errors: [`Missing required columns: ${missingHeaders.join(", ")}.`],
    };
  }

  const duplicateHeaders = headers.filter(
    (header, index) => header !== "" && headers.indexOf(header) !== index
  );
  if (duplicateHeaders.length) {
    return {
      rows: [],
      errors: [`Duplicate column names: ${[...new Set(duplicateHeaders)].join(", ")}.`],
    };
  }

  const columnIndex = new Map(headers.map((header, index) => [header, index]));
  const expectedShop = expectedShopName.trim().toLocaleLowerCase();
  if (!expectedShop) {
    return { rows: [], errors: ["Your shop profile must load before you can import inventory."] };
  }

  const rows: InventoryImportRow[] = [];
  matrix.slice(1).forEach((cells, index) => {
    if (cells.every((cell) => text(cell) === "")) return;
    const get = (column: string) => cells[columnIndex.get(column) ?? -1] ?? "";
    const shopName = text(get("shop_name"));
    const sku = text(get("sku")).toUpperCase();
    const productName = text(get("product_name"));
    const category = text(get("category"));
    const unit = text(get("unit"));
    const availability = text(get("availability"));
    const sellingPriceInr = numberValue(get("selling_price_inr"));
    const stockQuantity = numberValue(get("stock_quantity"));
    const gstRaw = text(get("gst_rate_percent"));
    const gstRatePercent = gstRaw ? numberValue(get("gst_rate_percent")) : null;
    const demoValue = booleanValue(get("is_demo_inventory"));
    const updatedAt = sourceDate(get("last_updated"));
    const errors: string[] = [];

    if (!shopName) errors.push("Shop name is required.");
    else if (shopName.toLocaleLowerCase() !== expectedShop) {
      errors.push(`Workbook shop "${shopName}" does not match your shop profile.`);
    }
    if (!sku) errors.push("SKU is required.");
    if (!productName) errors.push("Product name is required.");
    if (!category) errors.push("Category is required.");
    if (!unit) errors.push("Unit is required.");
    if (sellingPriceInr === null || sellingPriceInr <= 0) {
      errors.push("Selling price must be a positive number.");
    }
    if (
      stockQuantity === null ||
      !Number.isInteger(stockQuantity) ||
      stockQuantity < 0
    ) {
      errors.push("Stock quantity must be a non-negative whole number.");
    }
    const normalizedAvailability = availability.toLowerCase();
    if (
      !AVAILABLE_VALUES.has(normalizedAvailability) &&
      !UNAVAILABLE_VALUES.has(normalizedAvailability)
    ) {
      errors.push("Availability must be IN_STOCK or OUT_OF_STOCK.");
    }
    if (gstRaw && (gstRatePercent === null || gstRatePercent < 0 || gstRatePercent > 100)) {
      errors.push("GST rate must be a number from 0 to 100.");
    }
    if (demoValue === null) errors.push("Demo inventory must be true or false.");
    if (updatedAt === undefined) errors.push("Last updated must be a valid date.");

    const hasStock =
      AVAILABLE_VALUES.has(normalizedAvailability) && (stockQuantity ?? 0) > 0;
    rows.push({
      rowNumber: index + 2,
      shopName,
      sku,
      category,
      productName,
      brand: text(get("brand")),
      model: text(get("model")),
      specifications: text(get("specifications")),
      unit,
      sellingPriceInr: sellingPriceInr ?? 0,
      stockQuantity: stockQuantity ?? 0,
      availability,
      gstRatePercent,
      isDemoInventory: demoValue ?? false,
      sourceUpdatedAt: updatedAt ?? null,
      inStock: hasStock,
      valid: errors.length === 0,
      errors,
    });
  });

  if (!rows.length) return { rows: [], errors: ["The worksheet has no product rows."] };

  const skuRows = new Map<string, InventoryImportRow[]>();
  for (const row of rows) {
    if (!row.sku) continue;
    const matches = skuRows.get(row.sku) ?? [];
    matches.push(row);
    skuRows.set(row.sku, matches);
  }
  for (const [sku, matches] of skuRows) {
    if (matches.length < 2) continue;
    for (const row of matches) {
      row.errors.push(`Duplicate SKU "${sku}" in this workbook.`);
      row.valid = false;
    }
  }

  return { rows, errors: [] };
}
