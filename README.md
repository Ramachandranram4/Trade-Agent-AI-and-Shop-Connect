# TradeAgent AI + ShopConnect

A quoting and inventory platform for electricians and electrical suppliers.

- **TradeAgent AI** creates and manages customer quotes and invoices.
- **ShopConnect** lets electrical suppliers manage their shop inventory.
- **Live prototypes:** [TradeAgent](https://tradeagent-ai.vercel.app) · [ShopConnect](https://shopconnect-eight.vercel.app)

## Repository layout

```text
TradeAgent/
  backend/   FastAPI API
  frontend/  React + Vite electrician app
ShopConnect/ React + Vite supplier inventory app
```

## Run locally

### TradeAgent backend

```powershell
cd TradeAgent\backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

Create `TradeAgent\backend\.env` locally with `GEMINI_API_KEY`, `CEREBRAS_API_KEY`, `SECRET_KEY`, `SUPABASE_URL`, and `SUPABASE_SERVICE_KEY`. Never commit this file or expose the Supabase secret key to browser code.

```powershell
python -m uvicorn main:app --reload
```

### TradeAgent frontend

```powershell
cd TradeAgent\frontend
npm ci
npm run dev
```

Set `VITE_GOOGLE_CLIENT_ID` in a local `TradeAgent\frontend\.env` if Google sign-in is needed. The API defaults to port 8000 on the same host as the page.

### ShopConnect

```powershell
cd ShopConnect
npm ci
npm run dev
```

Configure `VITE_SUPABASE_URL` and the browser-safe `VITE_SUPABASE_ANON_KEY` in a local `ShopConnect\.env`. Use a publishable/anon key only; never put a Supabase secret/service-role key in a `VITE_` variable.

## Deployment

The frontends are Vite applications and the TradeAgent API is FastAPI. For Vercel, configure each project's root directory and production environment variables for the corresponding app. Keep all private credentials in the hosting provider's environment-variable settings.

## Security

Environment files, local databases, logs, dependencies, build output, and deployment metadata are excluded from this repository. Review changes for credentials before committing.
