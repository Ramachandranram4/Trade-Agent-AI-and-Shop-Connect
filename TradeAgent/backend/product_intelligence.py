"""
Product Intelligence API Routes
Provides real-time product search, trust scoring, and recommendation endpoints
"""

from fastapi import APIRouter, Query

from services.products import catalog

router = APIRouter(
    prefix="/api/v1/products",
    tags=["product-intelligence"]
)

@router.get("/search")
async def product_search(
    query: str = Query("", description="Search query"),
    category: str = Query("", description="Product category"),
    brand: str = Query("", description="Brand filter"),
    budget: str = Query("value", description="Budget preference"),
    features: str = Query("", description="Comma-separated features"),
):
    """Real-time product search across all active providers."""
    feature_list = [f.strip() for f in features.split(",") if f.strip()] if features else None

    products = await catalog.search(
        category=category or query,
        query=query,
        brand=brand if brand else None,
        features=feature_list,
        budget=budget,
    )

    return [p.to_dict() for p in products]

@router.get("/{product_id}/trust")
async def get_trust_score(product_id: str):
    """Get trust score and analysis for a specific product."""
    product = await catalog.fetch_product_async(product_id)
    if product:
        return product.trust.to_dict()
    return {"error": "Product not found", "product_id": product_id}

@router.get("/{product_id}/evidence")
async def get_price_evidence(product_id: str, limit: int = 3):
    """Get live price evidence for a product."""
    product = await catalog.fetch_product_async(product_id)
    if product and product.price_evidence:
        return {"evidence": [e for e in product.price_evidence[:limit]]}
    return {"evidence": []}

@router.post("/refresh-prices")
async def refresh_prices(query: str = Query("", description="Query to refresh prices for")):
    """Force refresh of live prices from all providers."""
    refreshed = await catalog.refresh_prices()
    return {"status": "refresh_initiated", "query": query, "sources_refreshed": len(refreshed) if refreshed else 0}