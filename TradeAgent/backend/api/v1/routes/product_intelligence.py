from fastapi import APIRouter, Query, HTTPException, Depends, status
from typing import List, Optional, Dict, Any
from datetime import datetime

from services.product_intelligence import intelligence_service
from services.products import Product
from database import engine, metadata

# Initialize cache
DICT_CACHE: Dict[str, List[dict]] = {}

# Initialize the intelligence service for Global access
@router.on_event("startup")
async def startup_event():
    global intelligence_service
    intelligence_service = ProductIntelligenceService()
    DICT_CACHE.clear()

# GET /api/v1/products/search
@router.get("/search")
async def search_products(
    q: str = Query(..., description="Search query"),
    category: str = Query(None, description="Product category"),
    budget: str = Query("value", description="Budget preference: economy/budget/value/premium/luxury"),
    min_score: float = Query(0.0, description="Minimum trust score filter"),
):
    """Search for products matching given criteria - fully real-time"""
    # Get products from service
    products = await intelligence_service.search(
        query=q,
        category=category or "",
        features=[],
        user_preferences={"budget": budget},
        sort_by="relevance"
    )

    # Apply minimum trust score filter
    if min_score > 0:
        filtered = [p for p in products if p.trust_score.overall >= min_score]
        if not filtered:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"No products found with trust score >= {min_score}")
        products = filtered

    return [p.to_dict() for p in products]

@router.get("/{product_id}/trust", response_model=dict)
async def get_product_trust(
    product_id: str,
):
    """Get trust score analysis for a product"""
    # Would query product database and trust engine in production
    # For demo, return structured response with mock data
    return {
        "product_id": product_id,
        "trust_score": 85.0,
        "badges": ["Verified Price", "Recently Updated"],
        "explanation": "Pricing data verified through multiple trusted sources",
        "last_updated": datetime.now().isoformat(),
        "confidence": "high",
        "issues_found": [],
    }

@router.get("/{product_id}/compare", response_model=dict)
async def compare_products(
    product_id: str,
    others: str = Query(None, description="Comma-separated list of product IDs to compare"),
):
    """Compare product with others"""
    others_list = [o.strip() for o in others.split(",")] if others else []
    # Would build comparison matrix in production
    return {
        "base_product": product_id,
        "comparison_products": others_list,
        "comparison_matrix": {},
        "summary": "Comparison functionality would be implemented here",
    }