-- Non-destructive ShopConnect inventory import migration.
-- Run in Supabase SQL Editor after the existing ShopConnect schema is installed.
-- The RPC runs as the signed-in user and remains subject to shop-owner RLS.

BEGIN;

ALTER TABLE public.shop_inventory
  ADD COLUMN IF NOT EXISTS sku text,
  ADD COLUMN IF NOT EXISTS model text,
  ADD COLUMN IF NOT EXISTS specifications text,
  ADD COLUMN IF NOT EXISTS availability text,
  ADD COLUMN IF NOT EXISTS gst_rate_percent numeric(5,2),
  ADD COLUMN IF NOT EXISTS is_demo_inventory boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS source_updated_at timestamptz,
  ADD COLUMN IF NOT EXISTS image_url text;

CREATE UNIQUE INDEX IF NOT EXISTS shop_inventory_shop_sku_unique
  ON public.shop_inventory (shop_id, upper(btrim(sku)))
  WHERE sku IS NOT NULL AND btrim(sku) <> '';

CREATE TABLE IF NOT EXISTS public.shop_inventory_imports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id uuid NOT NULL REFERENCES public.shops(id) ON DELETE CASCADE,
  file_name text NOT NULL,
  total_rows integer NOT NULL CHECK (total_rows >= 0),
  inserted_count integer NOT NULL CHECK (inserted_count >= 0),
  updated_count integer NOT NULL CHECK (updated_count >= 0),
  unchanged_count integer NOT NULL CHECK (unchanged_count >= 0),
  failed_count integer NOT NULL CHECK (failed_count >= 0),
  imported_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.shop_inventory_imports ENABLE ROW LEVEL SECURITY;
REVOKE ALL PRIVILEGES ON TABLE public.shop_inventory_imports FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT ON TABLE public.shop_inventory_imports TO authenticated;

DROP POLICY IF EXISTS owner_read_inventory_imports ON public.shop_inventory_imports;
CREATE POLICY owner_read_inventory_imports
  ON public.shop_inventory_imports
  FOR SELECT
  TO authenticated
  USING (shop_id = auth.uid());

DROP POLICY IF EXISTS owner_create_inventory_imports ON public.shop_inventory_imports;
CREATE POLICY owner_create_inventory_imports
  ON public.shop_inventory_imports
  FOR INSERT
  TO authenticated
  WITH CHECK (shop_id = auth.uid());

CREATE OR REPLACE FUNCTION public.import_shop_inventory(
  p_shop_id uuid,
  p_file_name text,
  p_file_shop_name text,
  p_rows jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_actual_shop_name text;
  v_row record;
  v_existing public.shop_inventory%ROWTYPE;
  v_has_stock boolean;
  v_total integer;
  v_inserted integer := 0;
  v_updated integer := 0;
  v_unchanged integer := 0;
  v_duplicate_skus integer;
  v_total_products integer;
  v_import_id uuid;
  v_availability text;
BEGIN
  IF auth.uid() IS NULL OR auth.uid() IS DISTINCT FROM p_shop_id THEN
    RAISE EXCEPTION 'You may only import inventory for your own shop'
      USING ERRCODE = '42501';
  END IF;

  IF jsonb_typeof(p_rows) IS DISTINCT FROM 'array' OR jsonb_array_length(p_rows) = 0 THEN
    RAISE EXCEPTION 'The workbook must contain at least one product row'
      USING ERRCODE = '22023';
  END IF;

  SELECT s.shop_name
    INTO v_actual_shop_name
    FROM public.shops AS s
    WHERE s.id = p_shop_id
    FOR UPDATE;

  IF v_actual_shop_name IS NULL THEN
    RAISE EXCEPTION 'Shop profile not found for the signed-in owner'
      USING ERRCODE = 'P0002';
  END IF;

  IF lower(btrim(coalesce(p_file_shop_name, ''))) <> lower(btrim(v_actual_shop_name)) THEN
    RAISE EXCEPTION 'Workbook shop_name does not match your shop profile'
      USING ERRCODE = '22023';
  END IF;

  SELECT count(*)
    INTO v_duplicate_skus
    FROM (
      SELECT upper(btrim(items.sku)) AS normalized_sku
        FROM jsonb_to_recordset(p_rows) AS items(sku text)
        GROUP BY upper(btrim(items.sku))
        HAVING count(*) > 1
    ) AS duplicates;

  IF v_duplicate_skus > 0 THEN
    RAISE EXCEPTION 'Workbook contains duplicate SKUs'
      USING ERRCODE = '22023';
  END IF;

  v_total := jsonb_array_length(p_rows);

  FOR v_row IN
    SELECT *
      FROM jsonb_to_recordset(p_rows) AS items(
        sku text,
        product_name text,
        category text,
        brand text,
        model text,
        specifications text,
        unit text,
        selling_price_inr numeric,
        stock_quantity integer,
        availability text,
        gst_rate_percent numeric,
        is_demo_inventory boolean,
        source_updated_at timestamptz
      )
  LOOP
    IF nullif(btrim(v_row.sku), '') IS NULL
      OR nullif(btrim(v_row.product_name), '') IS NULL
      OR nullif(btrim(v_row.category), '') IS NULL
      OR nullif(btrim(v_row.unit), '') IS NULL
      OR v_row.selling_price_inr IS NULL
      OR v_row.selling_price_inr <= 0
      OR v_row.stock_quantity IS NULL
      OR v_row.stock_quantity < 0
    THEN
      RAISE EXCEPTION 'Workbook contains a row with missing or invalid required values'
        USING ERRCODE = '22023';
    END IF;

    IF v_row.gst_rate_percent IS NOT NULL
      AND (v_row.gst_rate_percent < 0 OR v_row.gst_rate_percent > 100)
    THEN
      RAISE EXCEPTION 'Workbook contains an invalid GST rate'
        USING ERRCODE = '22023';
    END IF;

    v_availability := lower(btrim(coalesce(v_row.availability, '')));
    IF v_availability IN ('in_stock', 'in stock', 'available', 'yes', 'true', '1') THEN
      v_has_stock := v_row.stock_quantity > 0;
    ELSIF v_availability IN ('out_of_stock', 'out of stock', 'unavailable', 'no', 'false', '0') THEN
      v_has_stock := false;
    ELSE
      RAISE EXCEPTION 'Workbook contains an unsupported availability value'
        USING ERRCODE = '22023';
    END IF;

    SELECT *
      INTO v_existing
      FROM public.shop_inventory AS current_item
      WHERE current_item.shop_id = p_shop_id
        AND upper(btrim(current_item.sku)) = upper(btrim(v_row.sku))
      FOR UPDATE;

    IF FOUND THEN
      IF ROW(
        v_existing.product_name,
        v_existing.brand,
        v_existing.category,
        v_existing.unit,
        v_existing.unit_price,
        v_existing.quantity,
        v_existing.in_stock,
        v_existing.model,
        v_existing.specifications,
        v_existing.availability,
        v_existing.gst_rate_percent,
        v_existing.is_demo_inventory,
        v_existing.source_updated_at
      ) IS DISTINCT FROM ROW(
        btrim(v_row.product_name),
        nullif(btrim(v_row.brand), ''),
        btrim(v_row.category),
        btrim(v_row.unit),
        v_row.selling_price_inr,
        v_row.stock_quantity,
        v_has_stock,
        nullif(btrim(v_row.model), ''),
        nullif(btrim(v_row.specifications), ''),
        btrim(v_row.availability),
        v_row.gst_rate_percent,
        coalesce(v_row.is_demo_inventory, false),
        v_row.source_updated_at
      ) THEN
        UPDATE public.shop_inventory
          SET product_name = btrim(v_row.product_name),
              brand = nullif(btrim(v_row.brand), ''),
              category = btrim(v_row.category),
              unit = btrim(v_row.unit),
              unit_price = v_row.selling_price_inr,
              quantity = v_row.stock_quantity,
              in_stock = v_has_stock,
              model = nullif(btrim(v_row.model), ''),
              specifications = nullif(btrim(v_row.specifications), ''),
              availability = btrim(v_row.availability),
              gst_rate_percent = v_row.gst_rate_percent,
              is_demo_inventory = coalesce(v_row.is_demo_inventory, false),
              source_updated_at = v_row.source_updated_at,
              last_updated = now()
          WHERE id = v_existing.id;
        v_updated := v_updated + 1;
      ELSE
        v_unchanged := v_unchanged + 1;
      END IF;
    ELSE
      INSERT INTO public.shop_inventory (
        shop_id,
        sku,
        product_name,
        brand,
        category,
        unit,
        unit_price,
        quantity,
        in_stock,
        model,
        specifications,
        availability,
        gst_rate_percent,
        is_demo_inventory,
        source_updated_at,
        last_updated
      ) VALUES (
        p_shop_id,
        upper(btrim(v_row.sku)),
        btrim(v_row.product_name),
        nullif(btrim(v_row.brand), ''),
        btrim(v_row.category),
        btrim(v_row.unit),
        v_row.selling_price_inr,
        v_row.stock_quantity,
        v_has_stock,
        nullif(btrim(v_row.model), ''),
        nullif(btrim(v_row.specifications), ''),
        btrim(v_row.availability),
        v_row.gst_rate_percent,
        coalesce(v_row.is_demo_inventory, false),
        v_row.source_updated_at,
        now()
      );
      v_inserted := v_inserted + 1;
    END IF;
  END LOOP;

  SELECT count(*)
    INTO v_total_products
    FROM public.shop_inventory
    WHERE shop_id = p_shop_id;

  INSERT INTO public.shop_inventory_imports (
    shop_id,
    file_name,
    total_rows,
    inserted_count,
    updated_count,
    unchanged_count,
    failed_count
  ) VALUES (
    p_shop_id,
    left(coalesce(p_file_name, 'inventory.xlsx'), 255),
    v_total,
    v_inserted,
    v_updated,
    v_unchanged,
    0
  )
  RETURNING id INTO v_import_id;

  RETURN jsonb_build_object(
    'import_id', v_import_id,
    'total_rows', v_total,
    'inserted_count', v_inserted,
    'updated_count', v_updated,
    'unchanged_count', v_unchanged,
    'failed_count', 0,
    'total_products', v_total_products,
    'imported_at', now()
  );
END;
$$;

REVOKE ALL ON FUNCTION public.import_shop_inventory(uuid, text, text, jsonb)
  FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.import_shop_inventory(uuid, text, text, jsonb)
  TO authenticated;

CREATE OR REPLACE FUNCTION public.search_shop_inventory_v2(
  p_search_text text,
  p_min_quantity integer DEFAULT 1,
  p_stale_days integer DEFAULT 14,
  p_city text DEFAULT '%'
)
RETURNS TABLE (
  inventory_id uuid,
  shop_id uuid,
  sku text,
  product_name text,
  brand text,
  model text,
  specifications text,
  category text,
  unit text,
  unit_price numeric,
  quantity integer,
  in_stock boolean,
  availability text,
  gst_rate_percent numeric,
  image_url text,
  last_updated timestamptz,
  similarity real,
  shop_name text,
  owner_name text,
  phone text,
  whatsapp text,
  address text,
  delivery_available boolean,
  delivery_radius_km integer,
  min_order_amount numeric,
  shop_lat double precision,
  shop_lng double precision
)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = pg_catalog, extensions, public
AS $$
  SELECT
    si.id,
    si.shop_id,
    si.sku,
    si.product_name,
    si.brand,
    si.model,
    si.specifications,
    si.category,
    si.unit,
    si.unit_price,
    si.quantity,
    si.in_stock,
    si.availability,
    si.gst_rate_percent,
    si.image_url,
    si.last_updated,
    greatest(
      similarity(
        concat_ws(' ', si.product_name, si.brand, si.model, si.specifications, si.category),
        coalesce(p_search_text, '')
      ),
      0
    )::real,
    s.shop_name,
    s.owner_name,
    s.phone,
    s.whatsapp,
    s.address,
    s.delivery_available,
    s.delivery_radius_km,
    s.min_order_amount,
    s.lat,
    s.lng
  FROM public.shop_inventory AS si
  JOIN public.shops AS s ON s.id = si.shop_id
  WHERE si.quantity >= greatest(coalesce(p_min_quantity, 1), 1)
    AND si.in_stock = true
    AND s.is_active = true
    AND (p_city IS NULL OR p_city = '' OR p_city = '%' OR s.city ILIKE p_city)
    AND si.last_updated > now() - make_interval(days => greatest(coalesce(p_stale_days, 14), 0))
    AND (
      coalesce(btrim(p_search_text), '') = ''
      OR concat_ws(' ', si.product_name, si.brand, si.model, si.specifications, si.category)
        ILIKE '%' || btrim(p_search_text) || '%'
      OR similarity(
        concat_ws(' ', si.product_name, si.brand, si.model, si.specifications, si.category),
        btrim(p_search_text)
      ) > 0.1
    )
  ORDER BY similarity(
    concat_ws(' ', si.product_name, si.brand, si.model, si.specifications, si.category),
    coalesce(p_search_text, '')
  ) DESC, si.last_updated DESC;
$$;

REVOKE ALL ON FUNCTION public.search_shop_inventory_v2(text, integer, integer, text)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.search_shop_inventory_v2(text, integer, integer, text)
  TO service_role;

COMMIT;
