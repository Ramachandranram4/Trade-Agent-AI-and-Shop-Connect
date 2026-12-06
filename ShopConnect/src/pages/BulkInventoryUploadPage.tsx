import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";
import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import CloudUploadRoundedIcon from "@mui/icons-material/CloudUploadRounded";
import DeleteOutlineRoundedIcon from "@mui/icons-material/DeleteOutlineRounded";
import DownloadRoundedIcon from "@mui/icons-material/DownloadRounded";
import InsertDriveFileRoundedIcon from "@mui/icons-material/InsertDriveFileRounded";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
  useMediaQuery,
  useTheme,
} from "@mui/material";
import { useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";
import * as XLSX from "xlsx";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { useShop } from "../hooks/useShop";
import {
  INVENTORY_IMPORT_HEADERS,
  parseInventoryWorkbook,
} from "../lib/inventoryImport";
import type { InventoryImportRow } from "../lib/inventoryImport";
import { supabase } from "../lib/supabase";

const MAX_FILE_BYTES = 20 * 1024 * 1024;

interface ImportSummary {
  import_id: string;
  total_rows: number;
  inserted_count: number;
  updated_count: number;
  unchanged_count: number;
  failed_count: number;
  total_products: number;
  imported_at: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function parseImportSummary(value: unknown): ImportSummary | null {
  if (!isRecord(value)) return null;
  if (
    typeof value.total_rows !== "number" ||
    !Number.isFinite(value.total_rows) ||
    typeof value.inserted_count !== "number" ||
    !Number.isFinite(value.inserted_count) ||
    typeof value.updated_count !== "number" ||
    !Number.isFinite(value.updated_count) ||
    typeof value.unchanged_count !== "number" ||
    !Number.isFinite(value.unchanged_count) ||
    typeof value.failed_count !== "number" ||
    !Number.isFinite(value.failed_count) ||
    typeof value.total_products !== "number" ||
    !Number.isFinite(value.total_products) ||
    typeof value.import_id !== "string" ||
    typeof value.imported_at !== "string"
  ) {
    return null;
  }
  return {
    import_id: value.import_id,
    total_rows: value.total_rows,
    inserted_count: value.inserted_count,
    updated_count: value.updated_count,
    unchanged_count: value.unchanged_count,
    failed_count: value.failed_count,
    total_products: value.total_products,
    imported_at: value.imported_at,
  };
}

function importErrorMessage(error: { code?: string; message: string }): string {
  if (error.code === "PGRST202" || error.code === "42883") {
    return "Bulk import is not enabled in the Supabase database yet. Ask the project owner to apply supabase_inventory_bulk_import.sql, then retry.";
  }
  if (error.code === "42501") {
    return "Supabase denied this import. Confirm you are signed in as the owner of the selected shop.";
  }
  return `Import failed: ${error.message}`;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function downloadTemplate(shopName: string) {
  const sample = [
    shopName,
    "SAMPLE-SKU-001",
    "Lighting",
    "LED Bulb 9W",
    "Sample Brand",
    "Model-9W",
    "9 watt, warm white",
    "pcs",
    120,
    10,
    "IN_STOCK",
    18,
    true,
    new Date().toISOString(),
  ];
  const worksheet = XLSX.utils.aoa_to_sheet([[...INVENTORY_IMPORT_HEADERS], sample]);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Inventory");
  XLSX.writeFile(workbook, "ShopConnect_Inventory_Template.xlsx");
}

export default function BulkInventoryUploadPage() {
  const { user } = useAuth();
  const { shop, isLoading: shopLoading, error: shopError } = useShop();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));
  const fileInput = useRef<HTMLInputElement>(null);

  const [file, setFile] = useState<File | null>(null);
  const [rows, setRows] = useState<InventoryImportRow[]>([]);
  const [parseError, setParseError] = useState<string | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [summary, setSummary] = useState<ImportSummary | null>(null);
  const [isParsing, setIsParsing] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const invalidCount = rows.filter((row) => !row.valid).length;
  const readyToImport = !!file && rows.length > 0 && invalidCount === 0 && !!shop && !!user;
  const clearFile = () => {
    setFile(null);
    setRows([]);
    setParseError(null);
    setImportError(null);
    setSummary(null);
    if (fileInput.current) fileInput.current.value = "";
  };

  const selectFile = async (selectedFile?: File) => {
    if (!selectedFile) return;
    setSummary(null);
    setImportError(null);
    setParseError(null);
    setRows([]);
    setFile(selectedFile);

    if (!/\.(xlsx|xls)$/i.test(selectedFile.name)) {
      setParseError("Choose an Excel workbook with an .xlsx or .xls extension.");
      return;
    }
    if (selectedFile.size > MAX_FILE_BYTES) {
      setParseError("The Excel file must be 20 MB or smaller.");
      return;
    }
    if (!shop) {
      setParseError(shopError ?? "Your shop profile is not available. Refresh the page and try again.");
      return;
    }

    setIsParsing(true);
    try {
      const parsed = await parseInventoryWorkbook(selectedFile, shop.shop_name);
      setRows(parsed.rows);
      setParseError(parsed.errors.length ? parsed.errors.join(" ") : null);
    } finally {
      setIsParsing(false);
    }
  };

  const handleImport = async () => {
    if (!readyToImport || !file || !user || !shop) return;
    setConfirmOpen(false);
    setIsImporting(true);
    setImportError(null);

    const payload = rows.map((row) => ({
      sku: row.sku,
      product_name: row.productName,
      category: row.category,
      brand: row.brand || null,
      model: row.model || null,
      specifications: row.specifications || null,
      unit: row.unit,
      selling_price_inr: row.sellingPriceInr,
      stock_quantity: row.stockQuantity,
      availability: row.availability,
      gst_rate_percent: row.gstRatePercent,
      is_demo_inventory: row.isDemoInventory,
      source_updated_at: row.sourceUpdatedAt,
    }));

    try {
      const { data, error } = await supabase.rpc("import_shop_inventory", {
        p_shop_id: user.id,
        p_file_name: file.name,
        p_file_shop_name: rows[0].shopName,
        p_rows: payload,
      });
      if (error) {
        setImportError(importErrorMessage(error));
        return;
      }

      const result = parseImportSummary(data);
      if (!result) {
        setImportError("The database returned an invalid import result. No success was reported.");
        return;
      }

      setSummary(result);
      await queryClient.invalidateQueries({ queryKey: ["inventory", user.id] });
      await queryClient.invalidateQueries({ queryKey: ["inventory-imports", user.id] });
    } catch (error) {
      setImportError(
        error instanceof Error ? `Import failed: ${error.message}` : "Import failed unexpectedly."
      );
    } finally {
      setIsImporting(false);
    }
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    void selectFile(event.dataTransfer.files[0]);
  };

  return (
    <Box sx={{ pb: 2 }}>
      <Stack direction="row" alignItems="center" spacing={1} mb={1}>
        <Button
          onClick={() => navigate("/inventory")}
          startIcon={<ArrowBackRoundedIcon />}
          sx={{ minWidth: "auto" }}
          aria-label="Back to inventory"
        />
        <Box>
          <Typography variant="h5" fontWeight={700}>
            Bulk Inventory Upload
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Upload your shop&apos;s complete product inventory using Excel.
          </Typography>
        </Box>
      </Stack>

      <Stack spacing={2} mt={2}>
        <Paper variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
          <Typography variant="subtitle1" fontWeight={700} mb={0.5}>
            Shop account
          </Typography>
          {shopLoading ? (
            <Alert severity="warning">Loading your shop profile…</Alert>
          ) : shop ? (
            <Alert severity="info">
              Signed in to <strong>{shop.shop_name}</strong>.
            </Alert>
          ) : shopError ? (
            <Alert severity="error">{shopError}</Alert>
          ) : (
            <Alert severity="error">
              No shop profile is linked to this account. An owner profile must exist before
              inventory can be imported.
            </Alert>
          )}
        </Paper>

        <Paper variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
          <Typography variant="subtitle1" fontWeight={700} mb={0.5}>
            Step 2 — Download template
          </Typography>
          <Typography variant="body2" color="text.secondary" mb={1.5}>
            Use the exact column headers in the template. The sample row is for guidance only;
            replace it with real product data.
          </Typography>
          <Button
            variant="outlined"
            startIcon={<DownloadRoundedIcon />}
            onClick={() => downloadTemplate(shop?.shop_name ?? "Your Shop")}
            fullWidth={isMobile}
            disabled={!shop}
          >
            Download Excel Template
          </Button>
        </Paper>

        <Paper variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
          <Typography variant="subtitle1" fontWeight={700} mb={0.5}>
            Step 3 — Upload Excel
          </Typography>
          <Typography variant="body2" color="text.secondary" mb={1.5}>
            Choose an .xlsx or .xls workbook (maximum 20 MB). Excel files only.
          </Typography>

          {!file ? (
            <Box
              onDragEnter={(event) => {
                event.preventDefault();
                setIsDragging(true);
              }}
              onDragOver={(event) => event.preventDefault()}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              sx={{
                p: { xs: 2, sm: 3 },
                textAlign: "center",
                border: "2px dashed",
                borderColor: isDragging ? "primary.main" : "divider",
                bgcolor: isDragging ? "action.hover" : "background.default",
                borderRadius: 2,
              }}
            >
              <CloudUploadRoundedIcon color="primary" sx={{ fontSize: 40 }} />
              <Typography fontWeight={600}>Upload Excel File</Typography>
              <Typography variant="body2" color="text.secondary" mb={1.5}>
                Choose .xlsx or .xls file
              </Typography>
              <Button variant="contained" component="label">
                Choose File
                <input
                  ref={fileInput}
                  hidden
                  type="file"
                  accept=".xlsx,.xls,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
                  onChange={(event) => {
                    void selectFile(event.target.files?.[0]);
                    event.target.value = "";
                  }}
                />
              </Button>
              {!isMobile && (
                <Typography variant="caption" display="block" color="text.secondary" mt={1}>
                  Or drag and drop a workbook here
                </Typography>
              )}
            </Box>
          ) : (
            <Stack
              direction={{ xs: "column", sm: "row" }}
              alignItems={{ xs: "stretch", sm: "center" }}
              spacing={1.5}
              sx={{ p: 1.5, border: "1px solid", borderColor: "divider", borderRadius: 2 }}
            >
              <InsertDriveFileRoundedIcon color="primary" />
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography fontWeight={600} noWrap>{file.name}</Typography>
                <Typography variant="caption" color="text.secondary">
                  {formatBytes(file.size)}
                </Typography>
              </Box>
              {isParsing && <CircularProgress size={20} />}
              <Stack direction="row" spacing={1}>
                <Button size="small" onClick={() => fileInput.current?.click()} disabled={isParsing}>
                  Replace
                </Button>
                <Button
                  size="small"
                  color="error"
                  startIcon={<DeleteOutlineRoundedIcon />}
                  onClick={clearFile}
                  disabled={isParsing || isImporting}
                >
                  Remove
                </Button>
              </Stack>
              <input
                ref={fileInput}
                hidden
                type="file"
                accept=".xlsx,.xls"
                onChange={(event) => {
                  void selectFile(event.target.files?.[0]);
                  event.target.value = "";
                }}
              />
            </Stack>
          )}
          {parseError && <Alert severity="error" sx={{ mt: 1.5 }}>{parseError}</Alert>}
        </Paper>

        {(rows.length > 0 || isParsing) && (
          <Paper variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
            <Typography variant="subtitle1" fontWeight={700} mb={1}>
              Step 4 — Preview inventory
            </Typography>
            {isParsing ? (
              <Stack direction="row" alignItems="center" spacing={1}>
                <CircularProgress size={20} />
                <Typography>Reading and validating workbook…</Typography>
              </Stack>
            ) : (
              <>
                <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap mb={1.5}>
                  <Chip label={`${rows.length} rows`} />
                  <Chip label={`${rows.length - invalidCount} valid`} color="success" />
                  {invalidCount > 0 && <Chip label={`${invalidCount} invalid`} color="error" />}
                </Stack>

                {isMobile ? (
                  <Stack spacing={1}>
                    {rows.map((row) => (
                      <Card
                        key={`${row.rowNumber}-${row.sku}`}
                        variant="outlined"
                        sx={{ borderColor: row.valid ? "divider" : "error.main" }}
                      >
                        <CardContent sx={{ "&:last-child": { pb: 2 } }}>
                          <Stack direction="row" justifyContent="space-between" spacing={1}>
                            <Box sx={{ minWidth: 0 }}>
                              <Typography fontWeight={700} sx={{ overflowWrap: "anywhere" }}>
                                {row.productName || "(missing product name)"}
                              </Typography>
                              <Typography variant="caption" color="text.secondary">
                                SKU {row.sku || "—"} · {row.brand || "Brand not specified"}
                              </Typography>
                            </Box>
                            <Chip
                              size="small"
                              label={row.valid ? row.availability : "Invalid"}
                              color={row.valid ? (row.inStock ? "success" : "default") : "error"}
                            />
                          </Stack>
                          <Typography variant="body2" mt={1}>
                            {row.category} · {row.model || "Model not specified"} · {row.unit}
                          </Typography>
                          <Typography variant="body2" fontWeight={600}>
                            ₹{row.sellingPriceInr.toLocaleString("en-IN")} · {row.stockQuantity} in stock
                          </Typography>
                          {row.specifications && (
                            <Typography variant="caption" color="text.secondary" display="block">
                              {row.specifications}
                            </Typography>
                          )}
                          {row.errors.map((message) => (
                            <Typography key={message} variant="caption" color="error" display="block">
                              Row {row.rowNumber}: {message}
                            </Typography>
                          ))}
                        </CardContent>
                      </Card>
                    ))}
                  </Stack>
                ) : (
                  <TableContainer sx={{ maxHeight: 480 }}>
                    <Table size="small" stickyHeader>
                      <TableHead>
                        <TableRow>
                          <TableCell>SKU</TableCell>
                          <TableCell>Product</TableCell>
                          <TableCell>Category / Brand / Model</TableCell>
                          <TableCell>Unit</TableCell>
                          <TableCell align="right">Price</TableCell>
                          <TableCell align="right">Stock</TableCell>
                          <TableCell>Availability</TableCell>
                          <TableCell>Validation</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {rows.map((row) => (
                          <TableRow key={`${row.rowNumber}-${row.sku}`} sx={{ verticalAlign: "top" }}>
                            <TableCell>{row.sku || "—"}</TableCell>
                            <TableCell>
                              <Typography variant="body2" fontWeight={600}>{row.productName || "—"}</Typography>
                              {row.specifications && (
                                <Typography variant="caption" color="text.secondary">{row.specifications}</Typography>
                              )}
                            </TableCell>
                            <TableCell>{[row.category, row.brand, row.model].filter(Boolean).join(" · ")}</TableCell>
                            <TableCell>{row.unit || "—"}</TableCell>
                            <TableCell align="right">₹{row.sellingPriceInr.toLocaleString("en-IN")}</TableCell>
                            <TableCell align="right">{row.stockQuantity}</TableCell>
                            <TableCell>{row.availability || "—"}</TableCell>
                            <TableCell>
                              {row.valid ? (
                                <Chip size="small" label="Valid" color="success" />
                              ) : (
                                <Typography variant="caption" color="error">
                                  Row {row.rowNumber}: {row.errors.join(" ")}
                                </Typography>
                              )}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </TableContainer>
                )}
              </>
            )}
          </Paper>
        )}

        {importError && <Alert severity="error">{importError}</Alert>}

        {!summary && (
          <Paper variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
            <Typography variant="subtitle1" fontWeight={700} mb={1}>
              Step 5 — Update database
            </Typography>
            <Typography variant="body2" color="text.secondary" mb={1.5}>
              Existing SKUs in this shop will be updated. Re-uploading unchanged rows will not
              create duplicates.
            </Typography>
            <Button
              variant="contained"
              size="large"
              fullWidth
              disabled={!readyToImport || isImporting || isParsing}
              startIcon={isImporting ? <CircularProgress size={18} color="inherit" /> : <CloudUploadRoundedIcon />}
              onClick={() => setConfirmOpen(true)}
            >
              {isImporting ? "Updating database…" : "Update Database"}
            </Button>
            {invalidCount > 0 && (
              <Typography variant="caption" color="error" display="block" mt={1}>
                Correct all invalid rows before updating the database.
              </Typography>
            )}
          </Paper>
        )}

        {summary && (
          <Paper variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
            <Stack direction="row" spacing={1} alignItems="center" mb={1}>
              <CheckCircleRoundedIcon color="success" />
              <Typography variant="h6" fontWeight={700}>Import completed</Typography>
            </Stack>
            <Divider sx={{ mb: 1.5 }} />
            <Stack spacing={0.75}>
              <Typography>Total rows: {summary.total_rows}</Typography>
              <Typography>New products: {summary.inserted_count}</Typography>
              <Typography>Updated products: {summary.updated_count}</Typography>
              <Typography>Unchanged products: {summary.unchanged_count}</Typography>
              <Typography>Failed rows: {summary.failed_count}</Typography>
              <Typography>Total products in this shop: {summary.total_products}</Typography>
            </Stack>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={1} mt={2}>
              <Button variant="contained" onClick={() => navigate("/inventory")} fullWidth={isMobile}>
                View Inventory
              </Button>
              <Button variant="outlined" onClick={clearFile} fullWidth={isMobile}>
                Upload Another File
              </Button>
            </Stack>
          </Paper>
        )}
      </Stack>

      <Dialog open={confirmOpen} onClose={() => setConfirmOpen(false)} fullWidth maxWidth="xs">
        <DialogTitle>Update this shop&apos;s inventory?</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary">
            {rows.length} valid product rows from <strong>{file?.name}</strong> will be imported
            into <strong>{shop?.shop_name}</strong>. Matching SKUs will be updated; unchanged rows
            will be left as they are.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ flexDirection: { xs: "column-reverse", sm: "row" }, p: 2 }}>
          <Button onClick={() => setConfirmOpen(false)} fullWidth={isMobile}>Cancel</Button>
          <Button variant="contained" onClick={() => void handleImport()} fullWidth={isMobile}>
            Confirm Import
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
