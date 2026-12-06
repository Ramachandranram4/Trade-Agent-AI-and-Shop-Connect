import { client } from "./client";
import type { ProductData } from "../types";

export interface ProductSearchParams {
  query: string;
  category?: string;
  budget?: "economy" | "budget" | "value" | "premium" | "luxury";
  brands?: string[];
  features?: string[];
  minTrustScore?: number;
  sortBy?: "price" | "trust" | "rating" | "availability" | "discount";
  sortOrder?: "asc" | "desc";
  page?: number;
  limit?: number;
}

export interface ProductSearchResponse {
  products: ProductData[];
  total: number;
  page: number;
  limit: number;
}

export interface TrustAnalysisResponse {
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

export async function searchProducts(params: ProductSearchParams): Promise<ProductSearchResponse> {
  const searchParams = new URLSearchParams();
  searchParams.append("q", params.query);
  if (params.category) searchParams.append("category", params.category);
  if (params.budget) searchParams.append("budget", params.budget);
  if (params.brands?.length) searchParams.append("brands", params.brands.join(","));
  if (params.features?.length) searchParams.append("features", params.features.join(","));
  if (params.minTrustScore) searchParams.append("min_trust_score", String(params.minTrustScore));
  if (params.sortBy) searchParams.append("sort_by", params.sortBy);
  if (params.sortOrder) searchParams.append("sort_order", params.sortOrder);
  if (params.page) searchParams.append("page", String(params.page));
  if (params.limit) searchParams.append("limit", String(params.limit));

  const res = await client.get<ProductSearchResponse>(`/api/v1/products/search?${searchParams.toString()}`);
  return res.data;
}

export async function getProductTrust(productId: string): Promise<TrustAnalysisResponse> {
  const res = await client.get<TrustAnalysisResponse>(`/api/v1/products/${productId}/trust`);
  return res.data;
}

export async function compareProducts(baseProductId: string, otherIds: string[]): Promise<ComparisonResponse> {
  const res = await client.get<ComparisonResponse>(
    `/api/v1/products/${baseProductId}/compare?others=${otherIds.join(",")}`
  );
  return res.data;
}

export async function refreshPrices(query: string): Promise<{ status: string; message: string }> {
  const res = await client.post("/api/v1/products/refresh-prices", { query });
  return res.data;
}