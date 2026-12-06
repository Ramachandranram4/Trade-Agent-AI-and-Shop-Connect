-- ============================================================
-- TradeAgent AI + ShopConnect — New Supabase Project Setup
-- Safe for a blank or pre-created project. No destructive data changes.
-- ============================================================

-- Supabase normally provides the pg_trgm extension namespace as "extensions".
-- If it is already installed elsewhere, IF NOT EXISTS preserves that installation.
CREATE EXTENSION IF NOT EXISTS pg_trgm WITH SCHEMA extensions;

-- ============================================================
-- 1. SHOPS
-- ============================================================
CREATE TABLE IF NOT EXISTS public.shops (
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
  delivery_radius_km  integer,
  min_order_amount    numeric(10,2),
  is_active           boolean NOT NULL DEFAULT true,
  created_at          timestamptz NOT NULL DEFAULT now(),
  updated_at          timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.shops
  ADD COLUMN IF NOT EXISTS gstin text,
  ADD COLUMN IF NOT EXISTS whatsapp text,
  ADD COLUMN IF NOT EXISTS lat double precision,
  ADD COLUMN IF NOT EXISTS lng double precision,
  ADD COLUMN IF NOT EXISTS delivery_radius_km integer,
  ADD COLUMN IF NOT EXISTS min_order_amount numeric(10,2),
  ADD COLUMN IF NOT EXISTS is_active boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS created_at timestamptz NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

-- ============================================================
-- 2. SHOP INVENTORY
-- ============================================================
CREATE TABLE IF NOT EXISTS public.shop_inventory (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id       uuid NOT NULL REFERENCES public.shops(id) ON DELETE CASCADE,
  product_name  text NOT NULL,
  brand         text,
  category      text NOT NULL DEFAULT 'Other',
  unit          text NOT NULL DEFAULT 'piece',
  unit_price    numeric(10,2) NOT NULL CHECK (unit_price >= 0),
  quantity      integer NOT NULL DEFAULT 0 CHECK (quantity >= 0),
  in_stock      boolean NOT NULL DEFAULT true,
  image_url     text,
  last_updated  timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.shop_inventory
  ADD COLUMN IF NOT EXISTS brand text,
  ADD COLUMN IF NOT EXISTS category text NOT NULL DEFAULT 'Other',
  ADD COLUMN IF NOT EXISTS unit text NOT NULL DEFAULT 'piece',
  ADD COLUMN IF NOT EXISTS unit_price numeric(10,2) NOT NULL DEFAULT 0 CHECK (unit_price >= 0),
  ADD COLUMN IF NOT EXISTS quantity integer NOT NULL DEFAULT 0 CHECK (quantity >= 0),
  ADD COLUMN IF NOT EXISTS in_stock boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS image_url text,
  ADD COLUMN IF NOT EXISTS last_updated timestamptz NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

-- ============================================================
-- 3. INDEXES
-- ============================================================
CREATE INDEX IF NOT EXISTS idx_inventory_shop_id
  ON public.shop_inventory(shop_id);
CREATE INDEX IF NOT EXISTS idx_inventory_last_updated
  ON public.shop_inventory(last_updated DESC);
CREATE INDEX IF NOT EXISTS idx_inventory_stock_fresh
  ON public.shop_inventory(shop_id, in_stock, quantity, last_updated DESC);
CREATE INDEX IF NOT EXISTS idx_shops_active_city
  ON public.shops(city, is_active);

-- Resolve the actual installed pg_trgm namespace and create trigram indexes
-- against the matching operator class. This handles public/extensions placement.
DO $$
DECLARE
  trgm_schema text;
BEGIN
  SELECT n.nspname
  INTO trgm_schema
  FROM pg_extension e
  JOIN pg_namespace n ON n.oid = e.extnamespace
  WHERE e.extname = 'pg_trgm';

  IF trgm_schema IS NULL THEN
    RAISE EXCEPTION 'pg_trgm is not installed';
  END IF;

  EXECUTE format(
    'CREATE INDEX IF NOT EXISTS idx_inventory_product_trgm '
    'ON public.shop_inventory USING gin (product_name %I.gin_trgm_ops)',
    trgm_schema
  );

  EXECUTE format(
    'CREATE INDEX IF NOT EXISTS idx_inventory_brand_trgm '
    'ON public.shop_inventory USING gin (brand %I.gin_trgm_ops)',
    trgm_schema
  );
END;
$$;

-- ============================================================
-- 4. UPDATED-AT / LAST-UPDATED AUTOMATION
-- ============================================================
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = pg_catalog, public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.set_inventory_last_updated()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = pg_catalog, public
AS $$
BEGIN
  NEW.last_updated = now();
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger
    WHERE tgrelid = 'public.shops'::regclass
      AND tgname = 'trg_shops_updated_at'
      AND NOT tgisinternal
  ) THEN
    CREATE TRIGGER trg_shops_updated_at
      BEFORE UPDATE ON public.shops
      FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
  END IF;
END;
$$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger
    WHERE tgrelid = 'public.shop_inventory'::regclass
      AND tgname = 'trg_inventory_last_updated'
      AND NOT tgisinternal
  ) THEN
    CREATE TRIGGER trg_inventory_last_updated
      BEFORE INSERT OR UPDATE ON public.shop_inventory
      FOR EACH ROW EXECUTE FUNCTION public.set_inventory_last_updated();
  END IF;
END;
$$;

-- ============================================================
-- 5. ROW LEVEL SECURITY
-- ============================================================
ALTER TABLE public.shops ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shop_inventory ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'shops'
      AND policyname = 'owner_manage_shop'
  ) THEN
    CREATE POLICY owner_manage_shop
      ON public.shops
      FOR ALL
      TO authenticated
      USING (auth.uid() = id)
      WITH CHECK (auth.uid() = id);
  END IF;
END;
$$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'shop_inventory'
      AND policyname = 'owner_manage_inventory'
  ) THEN
    CREATE POLICY owner_manage_inventory
      ON public.shop_inventory
      FOR ALL
      TO authenticated
      USING (shop_id = auth.uid())
      WITH CHECK (shop_id = auth.uid());
  END IF;
END;
$$;

REVOKE ALL PRIVILEGES ON TABLE public.shops
  FROM PUBLIC, anon, authenticated;
REVOKE ALL PRIVILEGES ON TABLE public.shop_inventory
  FROM PUBLIC, anon, authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.shops TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.shop_inventory TO authenticated;
GRANT ALL PRIVILEGES ON TABLE public.shops TO service_role;
GRANT ALL PRIVILEGES ON TABLE public.shop_inventory TO service_role;

-- ============================================================
-- 6. SUPPLIER SEARCH RPC
-- Exact Python call contract:
--   search_shop_inventory(p_search_text, p_min_quantity,
--                         p_stale_days, p_city)
-- ============================================================
CREATE OR REPLACE FUNCTION public.search_shop_inventory(
  p_search_text  text,
  p_min_quantity integer DEFAULT 1,
  p_stale_days   integer DEFAULT 14,
  p_city         text DEFAULT '%'
)
RETURNS TABLE (
  inventory_id       uuid,
  shop_id            uuid,
  product_name       text,
  brand              text,
  category           text,
  unit               text,
  unit_price         numeric,
  quantity           integer,
  image_url          text,
  last_updated       timestamptz,
  similarity         real,
  shop_name          text,
  owner_name         text,
  phone              text,
  whatsapp           text,
  address            text,
  delivery_available boolean,
  delivery_radius_km integer,
  min_order_amount   numeric,
  shop_lat           double precision,
  shop_lng           double precision
)
LANGUAGE plpgsql
STABLE
SECURITY INVOKER
SET search_path = pg_catalog, extensions, public
AS $$
BEGIN
  RETURN QUERY
  SELECT
    si.id AS inventory_id,
    si.shop_id,
    si.product_name,
    si.brand,
    si.category,
    si.unit,
    si.unit_price,
    si.quantity,
    si.image_url,
    si.last_updated,
    greatest(
      similarity(si.product_name, coalesce(p_search_text, '')),
      coalesce(similarity(si.brand, coalesce(p_search_text, '')), 0)
    )::real AS similarity,
    s.shop_name,
    s.owner_name,
    s.phone,
    s.whatsapp,
    s.address,
    s.delivery_available,
    s.delivery_radius_km,
    s.min_order_amount,
    s.lat AS shop_lat,
    s.lng AS shop_lng
  FROM public.shop_inventory si
  JOIN public.shops s ON s.id = si.shop_id
  WHERE
    si.quantity >= greatest(coalesce(p_min_quantity, 1), 1)
    AND si.in_stock = true
    AND s.is_active = true
    AND (p_city IS NULL OR p_city = '' OR p_city = '%' OR s.city ILIKE p_city)
    AND si.last_updated > now() - make_interval(
      days => greatest(coalesce(p_stale_days, 14), 0)
    )
    AND (
      coalesce(p_search_text, '') = ''
      OR similarity(si.product_name, p_search_text) > 0.15
      OR si.product_name ILIKE '%' || p_search_text || '%'
      OR coalesce(similarity(si.brand, p_search_text), 0) > 0.2
      OR si.brand ILIKE '%' || p_search_text || '%'
    )
  ORDER BY
    greatest(
      similarity(si.product_name, coalesce(p_search_text, '')),
      coalesce(similarity(si.brand, coalesce(p_search_text, '')), 0)
    )::real DESC,
    si.last_updated DESC;
END;
$$;

REVOKE ALL ON FUNCTION public.search_shop_inventory(text, integer, integer, text)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.search_shop_inventory(text, integer, integer, text)
  TO service_role;

-- ============================================================
-- 7. SCHEMA PRIVILEGES
-- ============================================================
GRANT USAGE ON SCHEMA public TO authenticated, service_role;
GRANT USAGE ON SCHEMA extensions TO service_role;
GRANT EXECUTE ON FUNCTION public.set_updated_at() TO service_role;
GRANT EXECUTE ON FUNCTION public.set_inventory_last_updated() TO service_role;
