# Setup Guide — ShopConnect + TradeAgent Integration

## Step 1 — Create Supabase Project

1. Go to https://supabase.com → Sign up (free)
2. Click **New Project**
   - Name: `shopconnect`
   - Database Password: save this somewhere safe
   - Region: **Southeast Asia (Singapore)** — closest to Bangalore
3. Wait ~2 minutes for the project to spin up

---

## Step 2 — Run the Database Setup

1. In Supabase dashboard → **SQL Editor** → **New Query**
2. Copy the entire contents of `supabase_setup.sql` and paste it
3. Click **Run** — you should see "Success. No rows returned"

This creates:
- `shops` table with Row-Level Security
- `shop_inventory` table with RLS
- Trigram indexes for fuzzy search
- `search_shop_inventory()` RPC function

### Enable Excel inventory imports

After the existing schema is installed, run `supabase_inventory_bulk_import.sql` in the
Supabase SQL Editor. This is a non-destructive migration that adds SKU/product metadata,
an owner-scoped import history table, a case-insensitive `(shop_id, SKU)` unique index, and
the transactional `import_shop_inventory()` RPC. It does not create shop accounts or import
workbook data.

The upload page always targets the signed-in owner's own shop and the RPC enforces that
ownership with `auth.uid()` and the existing RLS policies. There is no cross-shop admin
selector until an explicit admin role/policy is designed and configured.

---

## Step 3 — Get Your API Keys

In Supabase dashboard → **Project Settings** → **API**:

| Key | Where to use |
|-----|-------------|
| **Project URL** | ShopConnect `.env` + TradeAgent `backend/.env` |
| **anon / public key** | ShopConnect `.env` only |
| **service_role / secret key** | TradeAgent `backend/.env` ONLY — never expose in frontend |

---

## Step 4 — Configure ShopConnect (frontend)

Create `TAshops/.env` (copy from `.env.example`):
```
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGci...your-anon-key
```

---

## Step 5 — Configure TradeAgent Backend

Add these two lines to `TA/backend/.env`:
```
SUPABASE_URL=https://your-project-id.supabase.co
SUPABASE_SERVICE_KEY=your-service-role-key
```

Then install the new dependency:
```bash
cd TA/backend
pip install supabase
```

---

## Step 6 — Run Both Apps

**ShopConnect** (shop owners):
```bash
cd TAshops
npm install
npm run dev
# Opens at http://localhost:5174 (or next free port)
```

**TradeAgent** (electricians) — already running or:
```bash
cd TA/backend
uvicorn main:app --reload

cd TA/frontend
npm run dev
# Opens at http://localhost:5173
```

---

## Step 7 — Test the Full Flow

1. Open ShopConnect → Register a shop (use a test email)
2. Add 3–5 electrical products (e.g., "MCB 32A", "2.5mm copper wire", "3-pin socket")
3. Open TradeAgent → Log in as an electrician
4. Create a quote with similar items
5. On the Quotes page → click the **↓ arrow** on any quote row
6. Click **Find Shops** — you should see the shop you registered

---

## Step 8 — Enable pgvector (Phase 2, optional now)

When ready to switch to AI embedding-based matching:

1. Supabase dashboard → **Database** → **Extensions** → search `vector` → Enable
2. In SQL Editor run:
```sql
ALTER TABLE shop_inventory ADD COLUMN IF NOT EXISTS embedding vector(768);
```
3. Uncomment the Phase 2 function block at the bottom of `supabase_setup.sql` and run it
4. Set up the Supabase Edge Function to auto-generate embeddings on product insert

---

## Troubleshooting

| Error | Fix |
|-------|-----|
| `Missing VITE_SUPABASE_URL` | Create `TAshops/.env` with your keys |
| `Supplier search is not configured` | Add `SUPABASE_URL` + `SUPABASE_SERVICE_KEY` to `TA/backend/.env` |
| Shop not appearing in search | Check: stock updated within 14 days, `is_active=true`, quantity > 0 |
| `new row violates row-level security` | Make sure you're signed in before inserting |
| `function search_shop_inventory does not exist` | Re-run `supabase_setup.sql` in SQL Editor |
