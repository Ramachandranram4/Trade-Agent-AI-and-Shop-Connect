export interface User {
  id: number;
  email: string;
  full_name: string;
  business_name: string;
  phone: string | null;
  currency: string;
  language: string;
  shop_id?: string | null;
  is_admin?: boolean;
  created_at: string;
}

export interface InventoryItem {
  id: number;
  inventory_id: string;
  shop_id: string;
  sku: string;
  product_name: string;
  category: string | null;
  brand: string | null;
  model: string | null;
  specifications: string | null;
  unit: string;
  selling_price_inr: number;
  stock_quantity: number;
  availability: boolean;
  gst_rate_percent: number;
  is_demo_inventory: boolean;
  last_updated: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export interface Customer {
  id: number;
  user_id: number;
  name: string;
  phone: string;
  email: string | null;
  address: string | null;
  whatsapp: string | null;
  created_at: string;
}

export interface Job {
  id: number;
  user_id: number;
  customer_id: number;
  title: string;
  description: string | null;
  location: string | null;
  photos: string[];
  ai_analysis: AIAnalyzeResult | null;
  status: string;
  created_at: string;
}

export interface QuoteItem {
  description: string;
  category?: "material" | "labour" | "transport" | "accessory";
  quantity: number;
  unit: string;
  unit_price: number;
  total: number;
  ai_generated?: boolean;
  brand_suggestion?: string | null;
  source_shop_id?: string | null;
  source_shop_name?: string | null;
  source_inventory_id?: string | null;
  source_sku?: string | null;
  source_last_updated?: string | null;
}

// ── AI Analysis ───────────────────────────────────────────────

export interface DetectedComponent {
  type: string;
  label: string;
  count: number;
  condition: "new_required" | "existing_good" | "existing_needs_replacement";
  notes: string | null;
  sweep_recommendation_mm: number | null;
  sweep_reason: string | null;
}

export interface RoomMeasurements {
  estimated_width_m: number | null;
  estimated_length_m: number | null;
  estimated_ceiling_height_m: number | null;
  floor_area_sqm: number | null;
  wall_area_sqm: number | null;
  cable_length_estimate_m: number | null;
  conduit_length_estimate_m: number | null;
  reference_used: string | null;
  confidence_pct: number | null;
  confidence_note: string | null;
}

export interface AIAnalyzeResult {
  items: QuoteItem[];
  detected_components?: DetectedComponent[];
  room_measurements?: RoomMeasurements | null;
  measurement_questions?: string[];
  observations?: string[];
  labor_hours?: number;
  complexity?: string;
  safety_notes?: string[];
  notes?: string | null;
  disclaimer: string;
}

// ── Customer Preferences ──────────────────────────────────────

export type BudgetTier = "economy" | "budget" | "value" | "premium" | "luxury";
export type PurchasePreference =
  | "lowest_price"
  | "best_value"
  | "premium"
  | "highest_rated"
  | "fast_delivery"
  | "nearby_shop";

export interface CustomerPreferences {
  budget: BudgetTier;
  brand: string | null;
  features: string[];
  purchase_preference: PurchasePreference;
}

// ── Product Recommendations ───────────────────────────────────

export interface ProductRecommendation {
  id: string;
  name: string;
  brand: string;
  category: string;
  price: number;
  currency: string;
  source_shop_id?: string | null;
  source_shop_name?: string | null;
  sku?: string | null;
  model?: string | null;
  specifications?: string | null;
  gst_rate_percent?: number | null;
  quantity_available?: number;
  unit?: string;
  last_updated?: string | null;
  wattage: number;
  warranty_years: number;
  star_rating: number;
  image_url: string;
  features: string[];
  pros: string[];
  cons: string[];
  tags: string[];
  sweep_mm: number | null;
  lumens: number | null;
  monthly_electricity_cost: number | null;
  annual_electricity_cost: number | null;
  five_year_running_cost: number | null;
  annual_savings_vs_standard: number | null;
  why_recommended: string | null;
}

export interface RecommendationResponse {
  component_type: string;
  sweep_recommendation_mm: number | null;
  sweep_reason: string | null;
  room_area_sqft: number | null;
  products: ProductRecommendation[];
}

// ── Product Intelligence Types ──────────────────────────────────
export interface TrustBadge {
  id: string;
  label: string;
  description: string;
  icon: string;
  severity: "high" | "medium" | "low";
}

export interface PriceEvidence {
  source: string;
  source_url: string;
  price: number;
  mrp?: number;
  currency: string;
  timestamp: string;
  freshness_minutes: number;
  confidence: number;
  availability: boolean;
  data_label: string;
}

export interface ProductData {
  id: string;
  name: string;
  brand: string;
  category: string;
  price: number;
  currency: string;
  mrp?: number;
  discount_pct?: number;
  seller: string;
  source_shop_id?: string | null;
  source_shop_name?: string | null;
  sku?: string | null;
  model?: string | null;
  specifications?: string | null;
  gst_rate_percent?: number | null;
  quantity_available?: number;
  unit?: string;
  last_updated?: string | null;
  seller_rating?: number;
  review_count?: number;
  availability: boolean;
  delivery_estimate: string;
  image_url: string;
  product_url: string;
  features: string[];
  warranty_years: number;
  trust_score: number;
  trust_badges: TrustBadge[];
  explanation: string;
  tradeoffs: string[];
  alternative_ids: string[];
  freshness_minutes: number;
  is_live_data: boolean;
  data_source: string;
  price_evidence: PriceEvidence[];
}

export interface TrustAnalysis {
  product_id: string;
  trust_score: number;
  trust_level: string;
  trust_color: string;
  freshness_score: number;
  source_reliability: number;
  availability_confidence: number;
  price_consistency: number;
  seller_rating: number;
  last_updated: string;
  data_freshness: string;
  confidence_level: string;
  issues_found: string[];
  trust_summary: string;
  recommended_action: string;
  evidence_count: number;
  data_sources: string[];
}

export interface ComparisonResponse {
  base_product: string;
  comparison_products: string[];
  comparison_matrix: Record<string, Record<string, { value: number; rank: number }>>;
  summary: string;
  comparison_count: number;
}

// ── Quotes & Invoices ─────────────────────────────────────────

export interface Quote {
  id: number;
  user_id: number;
  job_id: number | null;
  customer_id: number;
  quote_number: string;
  status: "draft" | "sent" | "approved" | "rejected";
  items: QuoteItem[];
  subtotal: number;
  tax_rate: number;
  tax_amount: number;
  discount: number;
  total: number;
  notes: string | null;
  valid_until: string | null;
  ai_generated: boolean;
  language: string;
  created_at: string;
}

export interface Invoice {
  id: number;
  user_id: number;
  quote_id: number | null;
  customer_id: number;
  invoice_number: string;
  status: "pending" | "sent" | "paid" | "overdue";
  amount: number;
  due_date: string | null;
  paid_date: string | null;
  payment_method: string | null;
  created_at: string;
}

export interface DashboardActivity {
  type: string;
  description: string;
  timestamp: string;
}

export interface Dashboard {
  total_revenue: number;
  pending_amount: number;
  active_jobs: number;
  quotes_this_month: number;
  recent_activity: DashboardActivity[];
}

export interface UploadedPhoto {
  path: string;
  filename: string;
}
