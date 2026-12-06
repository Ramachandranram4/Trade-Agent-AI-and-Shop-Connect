-- ============================================================
-- ShopConnect + TradeAgent — Supabase Database Setup
-- Run this entire file in Supabase SQL Editor (one shot)
-- ============================================================

-- 1. Enable extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";   -- for trigram text similarity
-- NOTE: enable pgvector from the Supabase dashboard:
--   Database → Extensions → search "vector" → enable
-- Then uncomment the next line:
-- CREATE EXTENSION IF NOT EXISTS vector;

-- ============================================================
-- 2. SHOPS TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS shops (
  id                  uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  shop_name           text NOT NULL,
  owner_name          text NOT NULL,
  gstin               text,
  phone               text NOT NULL,
  whatsapp            text,
  address             text NOT NULL,
  city                text NOT NULL DEFAULT 'Bangalore',
  lat                 double precision,
  lng                 double precision,
  delivery_available  boolean NOT NULL DEFAULT false,
  delivery_radius_km  int,
  min_order_amount    numeric(10,2),
  is_active           boolean NOT NULL DEFAULT true,
  created_at          timestamptz NOT NULL DEFAULT now()
);

-- Row-level security: shop owners can only touch their own row
ALTER TABLE shops ENABLE ROW LEVEL SECURITY;

CREATE POLICY "owner_manage_shop" ON shops
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- TradeAgent (via service-role key) and public can READ all active shops
CREATE POLICY "public_read_shops" ON shops
  FOR SELECT USING (is_active = true);

-- ============================================================
-- 3. SHOP INVENTORY TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS shop_inventory (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id       uuid NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  product_name  text NOT NULL,
  brand         text,
  category      text NOT NULL DEFAULT 'Other',
  unit          text NOT NULL DEFAULT 'piece',
  unit_price    numeric(10,2) NOT NULL,
  quantity      int NOT NULL DEFAULT 0,
  in_stock      boolean NOT NULL DEFAULT true,
  -- Phase 2: uncomment after enabling pgvector extension
  -- embedding   vector(768),
  last_updated  timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE shop_inventory ENABLE ROW LEVEL SECURITY;

-- Shop owners manage their own inventory
CREATE POLICY "owner_manage_inventory" ON shop_inventory
  USING (shop_id = auth.uid())
  WITH CHECK (shop_id = auth.uid());

-- Anyone (TradeAgent electricians) can read inventory
CREATE POLICY "public_read_inventory" ON shop_inventory
  FOR SELECT USING (true);

-- ============================================================
-- 4. INDEXES
-- ============================================================
-- Fast lookups by shop
CREATE INDEX IF NOT EXISTS idx_inventory_shop_id ON shop_inventory(shop_id);
-- Filter by freshness
CREATE INDEX IF NOT EXISTS idx_inventory_last_updated ON shop_inventory(last_updated DESC);
-- Trigram index for fuzzy text search
CREATE INDEX IF NOT EXISTS idx_inventory_product_trgm
  ON shop_inventory USING gin(product_name gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_inventory_brand_trgm
  ON shop_inventory USING gin(brand gin_trgm_ops);

-- ============================================================
-- 5. HELPER FUNCTION: fuzzy text search for TradeAgent
--    Called by TradeAgent Python backend when finding suppliers
-- ============================================================
CREATE OR REPLACE FUNCTION search_shop_inventory(
  p_search_text   text,
  p_min_quantity  int       DEFAULT 1,
  p_stale_days    int       DEFAULT 14,
  p_city          text      DEFAULT 'Bangalore'
)
RETURNS TABLE(
  inventory_id  uuid,
  shop_id       uuid,
  product_name  text,
  brand         text,
  category      text,
  unit          text,
  unit_price    numeric,
  quantity      int,
  last_updated  timestamptz,
  similarity    real,
  shop_name     text,
  owner_name    text,
  phone         text,
  whatsapp      text,
  address       text,
  delivery_available boolean,
  delivery_radius_km int,
  min_order_amount   numeric,
  shop_lat      double precision,
  shop_lng      double precision
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    si.id             AS inventory_id,
    si.shop_id,
    si.product_name,
    si.brand,
    si.category,
    si.unit,
    si.unit_price,
    si.quantity,
    si.last_updated,
    greatest(
      similarity(si.product_name, p_search_text),
      coalesce(similarity(si.brand, p_search_text), 0)
    )                 AS similarity,
    s.shop_name,
    s.owner_name,
    s.phone,
    s.whatsapp,
    s.address,
    s.delivery_available,
    s.delivery_radius_km,
    s.min_order_amount,
    s.lat             AS shop_lat,
    s.lng             AS shop_lng
  FROM shop_inventory si
  JOIN shops s ON s.id = si.shop_id
  WHERE
    si.quantity >= p_min_quantity
    AND si.in_stock = true
    AND s.is_active = true
    AND s.city ILIKE p_city
    AND si.last_updated > now() - (p_stale_days || ' days')::interval
    AND (
      similarity(si.product_name, p_search_text) > 0.15
      OR p_search_text ILIKE '%' || si.product_name || '%'
      OR coalesce(similarity(si.brand, p_search_text), 0) > 0.2
    )
  ORDER BY similarity DESC, si.last_updated DESC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================
-- 6. OPTIONAL: Phase 2 pgvector similarity search function
--    Uncomment after enabling vector extension and adding
--    the embedding column to shop_inventory
-- ============================================================
-- CREATE OR REPLACE FUNCTION match_inventory_by_embedding(
--   p_query_embedding vector(768),
--   p_min_quantity    int     DEFAULT 1,
--   p_stale_days      int     DEFAULT 14,
--   p_city            text    DEFAULT 'Bangalore',
--   p_match_threshold float   DEFAULT 0.7,
--   p_match_count     int     DEFAULT 20
-- )
-- RETURNS TABLE(
--   inventory_id uuid,
--   shop_id      uuid,
--   product_name text,
--   brand        text,
--   unit         text,
--   unit_price   numeric,
--   quantity     int,
--   similarity   float,
--   shop_name    text,
--   phone        text,
--   shop_lat     double precision,
--   shop_lng     double precision
-- ) AS $$
-- BEGIN
--   RETURN QUERY
--   SELECT
--     si.id, si.shop_id, si.product_name, si.brand, si.unit,
--     si.unit_price, si.quantity,
--     1 - (si.embedding <=> p_query_embedding) AS similarity,
--     s.shop_name, s.phone, s.lat, s.lng
--   FROM shop_inventory si
--   JOIN shops s ON s.id = si.shop_id
--   WHERE
--     1 - (si.embedding <=> p_query_embedding) > p_match_threshold
--     AND si.quantity >= p_min_quantity
--     AND si.in_stock = true
--     AND s.is_active = true
--     AND s.city ILIKE p_city
--     AND si.last_updated > now() - (p_stale_days || ' days')::interval
--   ORDER BY si.embedding <=> p_query_embedding
--   LIMIT p_match_count;
-- END;
-- $$ LANGUAGE plpgsql SECURITY DEFINER;
