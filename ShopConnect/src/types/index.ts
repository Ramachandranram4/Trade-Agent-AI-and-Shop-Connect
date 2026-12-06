export interface Shop {
  id: string;
  shop_name: string;
  owner_name: string;
  gstin?: string;
  phone: string;
  whatsapp?: string;
  address: string;
  city: string;
  lat?: number;
  lng?: number;
  delivery_available: boolean;
  delivery_radius_km?: number;
  min_order_amount?: number;
  is_active: boolean;
  created_at: string;
}

export interface InventoryItem {
  id: string;
  shop_id: string;
  product_name: string;
  sku?: string | null;
  brand?: string;
  category: string;
  unit: string;
  unit_price: number;
  quantity: number;
  in_stock: boolean;
  model?: string | null;
  specifications?: string | null;
  availability?: string | null;
  gst_rate_percent?: number | null;
  is_demo_inventory?: boolean;
  image_url?: string;
  last_updated: string;
  source_updated_at?: string | null;
}

export const CATEGORIES = [
  "Wires & Cables",
  "MCBs & Breakers",
  "Switches & Sockets",
  "Conduit & Fittings",
  "Distribution Boards",
  "Lighting",
  "Fans",
  "Motors & Pumps",
  "Tools & Safety",
  "Cement",
  "Other",
] as const;

export type Category = (typeof CATEGORIES)[number];

export const UNITS = ["piece", "meter", "roll", "box", "set", "kg", "pair", "bag"] as const;
export type Unit = (typeof UNITS)[number];

export const STALE_DAYS = 14;
