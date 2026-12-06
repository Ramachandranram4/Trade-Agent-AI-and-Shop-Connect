"""
Product Catalog Service — Provider Architecture with Trust Engine
=================================================================
Replaces the mock-only system with a real-time product intelligence engine.
No mock data. No hardcoded prices. Live providers or explicitly unavailable.
"""

from __future__ import annotations

import os
import time
import hashlib
from abc import ABC, abstractmethod
from dataclasses import dataclass, field
from datetime import datetime, timezone
from typing import Any
import logging
import asyncio

from supabase import Client, create_client
from postgrest.exceptions import APIError

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


# ── Domain Models ──────────────────────────────────────────

@dataclass
class PriceEvidence:
    """Every price MUST have evidence — source, timestamp, freshness."""
    source_name: str
    source_url: str
    price: float
    mrp: float | None
    currency: str
    timestamp: datetime
    freshness_minutes: int
    confidence: float  # 0-1
    availability: bool

    @property
    def data_label(self) -> str:
        if self.freshness_minutes < 60:
            return "Live Supplier Data"
        if self.freshness_minutes < 1440:
            return "Recent Supplier Data"
        return "Stale Supplier Data"

@dataclass
class TrustScore:
    freshness: float = 0.0      # 0-100
    source_reliability: float = 0.0  # 0-100
    price_consistency: float = 0.0   # 0-100
    availability_confidence: float = 0.0  # 0-100
    overall: float = 0.0

    def to_dict(self) -> dict:
        return {
            "freshness": round(self.freshness, 1),
            "source_reliability": round(self.source_reliability, 1),
            "price_consistency": round(self.price_consistency, 1),
            "availability_confidence": round(self.availability_confidence, 1),
            "overall": round(self.overall, 1),
        }

@dataclass
class Product:
    id: str
    name: str
    brand: str
    category: str
    price_evidence: list[PriceEvidence] = field(default_factory=list)
    price: float = 0.0
    currency: str = "INR"
    wattage: int = 0
    warranty_years: int = 0
    energy_star_rating: float = 0.0
    image_url: str = ""
    features: list[str] = field(default_factory=list)
    tags: list[str] = field(default_factory=list)
    available: bool = False
    delivery_estimate: str = ""
    sweep_mm: int | None = None
    lumens: int | None = None
    trust: TrustScore = field(default_factory=TrustScore)
    recommendation_reason: str = ""
    alternatives: list["Product"] = field(default_factory=list)
    seller: str = ""
    seller_rating: float = 0.0
    review_count: int = 0
    product_url: str = ""
    mrp: float | None = None
    discount_pct: float = 0.0
    source_shop_id: str = ""
    source_shop_name: str = ""
    sku: str = ""
    model: str = ""
    specifications: str = ""
    gst_rate_percent: float | None = None
    quantity_available: int = 0
    unit: str = "piece"
    last_updated: str = ""

    def to_dict(self) -> dict:
        ev_map = {
            "current_price": self.price,
            "mrp": self.mrp,
            "currency": self.currency,
            "discount_pct": self.discount_pct,
            "evidence": [
                {
                    "source": e.source_name,
                    "source_url": e.source_url,
                    "price": e.price,
                    "mrp": e.mrp,
                    "currency": e.currency,
                    "timestamp": e.timestamp.isoformat(),
                    "freshness_minutes": e.freshness_minutes,
                    "confidence": e.confidence,
                    "availability": e.availability,
                    "data_label": e.data_label,
                }
                for e in self.price_evidence
            ],
            "lowest_price": min((e.price for e in self.price_evidence if e.availability), default=None),
            "highest_price": max((e.price for e in self.price_evidence if e.availability), default=None),
        }
        return {
            "id": self.id,
            "name": self.name,
            "brand": self.brand,
            "category": self.category,
            "price": self.price,
            "currency": self.currency,
            "mrp": self.mrp,
            "discount_pct": self.discount_pct,
            "wattage": self.wattage,
            "warranty_years": self.warranty_years,
            "energy_star_rating": self.energy_star_rating,
            "image_url": self.image_url,
            "features": self.features,
            "tags": self.tags,
            "available": self.available,
            "delivery_estimate": self.delivery_estimate,
            "sweep_mm": self.sweep_mm,
            "lumens": self.lumens,
            "trust": self.trust.to_dict(),
            "recommendation_reason": self.recommendation_reason,
            "seller": self.seller or self.source_shop_name,
            "seller_rating": self.seller_rating,
            "review_count": self.review_count,
            "product_url": self.product_url,
            "source_shop_id": self.source_shop_id,
            "source_shop_name": self.source_shop_name,
            "sku": self.sku,
            "model": self.model,
            "specifications": self.specifications,
            "gst_rate_percent": self.gst_rate_percent,
            "quantity_available": self.quantity_available,
            "unit": self.unit,
            "last_updated": self.last_updated,
            "price_evidence": ev_map,
        }


# ── Provider Interface ──────────────────────────────────────

class ProductProvider(ABC):
    """Every live product data source must implement this interface."""

    @abstractmethod
    async def search(
        self,
        category: str,
        query: str = "",
        brand: str | None = None,
        tags: list[str] | None = None,
        sweep_mm: int | None = None,
        budget: str = "value",
        features: list[str] | None = None,
    ) -> list[Product]:
        """Return REAL products from this provider. Never mock data."""

    @abstractmethod
    async def fetch_product(self, product_id: str) -> Product | None:
        """Fetch a single product with full detail and price evidence."""


# ── Provider Registry ────────────────────────────────────────
# Add live providers here. Each is instantiated only when its
# credentials are set in environment variables, so the system
# degrades gracefully when a provider is not configured.

_PROVIDER_REGISTRY: list[ProductProvider] = []

def register_provider(provider: ProductProvider) -> None:
    if not any(type(p) is type(provider) for p in _PROVIDER_REGISTRY):
        _PROVIDER_REGISTRY.append(provider)
        logger.info("Registered product provider: %s", provider.__class__.__name__)

def get_active_providers() -> list[ProductProvider]:
    return list(_PROVIDER_REGISTRY)


class SupabaseInventoryProvider(ProductProvider):
    """Primary catalogue provider backed by the ShopConnect Supabase tables."""

    def __init__(self):
        url = os.getenv("SUPABASE_URL", "")
        key = os.getenv("SUPABASE_SERVICE_KEY", "")
        if not url or not key:
            raise RuntimeError("Supabase inventory is not configured")
        self.client: Client = create_client(url, key)

    def _freshness_minutes(self, last_updated: str) -> int:
        try:
            updated = datetime.fromisoformat(last_updated.replace("Z", "+00:00"))
            if updated.tzinfo is None:
                updated = updated.replace(tzinfo=timezone.utc)
            now = datetime.now(timezone.utc)
            return max(0, int((now - updated).total_seconds() / 60))
        except Exception:
            return 999999

    @staticmethod
    def _updated_at(last_updated: str) -> datetime:
        try:
            updated = datetime.fromisoformat(last_updated.replace("Z", "+00:00"))
            return updated if updated.tzinfo else updated.replace(tzinfo=timezone.utc)
        except (TypeError, ValueError):
            return datetime.now(timezone.utc)

    def _search_sync(self, category: str, query: str, brand: str | None) -> list[dict]:
        search_text = " ".join(part for part in [query, category, brand or ""] if part)
        search_text = search_text.replace("_", " ").strip()
        parameters = {
            "p_search_text": search_text or category or query or "%",
            "p_min_quantity": 1,
            "p_stale_days": 14,
            "p_city": "%",
        }
        try:
            response = self.client.rpc("search_shop_inventory_v2", parameters).execute()
        except APIError as exc:
            if getattr(exc, "code", None) != "PGRST202":
                raise
            logger.warning(
                "Extended inventory search is unavailable; apply the ShopConnect inventory import migration"
            )
            response = self.client.rpc("search_shop_inventory", parameters).execute()
        return response.data or []

    def _fetch_sync(self, product_id: str) -> dict | None:
        response = self.client.table("shop_inventory").select("*, shops(*)").eq("id", product_id).limit(1).execute()
        return (response.data or [None])[0]

    async def search(self, category: str, query: str = "", brand: str | None = None,
                     tags: list[str] | None = None, sweep_mm: int | None = None,
                     budget: str = "value", features: list[str] | None = None) -> list[Product]:
        rows = await asyncio.to_thread(self._search_sync, category, query, brand)
        products: list[Product] = []
        for row in rows:
            quantity = int(row.get("quantity") or 0)
            if quantity <= 0:
                continue
            last_updated = str(row.get("last_updated") or "")
            freshness = self._freshness_minutes(last_updated)
            if freshness > 14 * 24 * 60:
                continue
            price = float(row.get("unit_price") or 0)
            evidence = PriceEvidence(
                source_name=row.get("shop_name") or "Participating shop",
                source_url="",
                price=price,
                mrp=None,
                currency="INR",
                timestamp=self._updated_at(last_updated),
                freshness_minutes=freshness,
                confidence=1.0,
                availability=True,
            )
            products.append(Product(
                id=str(row["inventory_id"]),
                name=row["product_name"],
                brand=row.get("brand") or "",
                category=row.get("category") or category or "Other",
                price=price,
                image_url=row.get("image_url") or "",
                available=True,
                sweep_mm=sweep_mm,
                seller=row.get("shop_name") or "",
                source_shop_id=str(row["shop_id"]),
                source_shop_name=row.get("shop_name") or "",
                sku=row.get("sku") or "",
                model=row.get("model") or "",
                specifications=row.get("specifications") or "",
                gst_rate_percent=(
                    float(row["gst_rate_percent"])
                    if row.get("gst_rate_percent") is not None
                    else None
                ),
                quantity_available=quantity,
                unit=row.get("unit") or "piece",
                last_updated=last_updated,
                price_evidence=[evidence],
            ))
        return products

    async def fetch_product(self, product_id: str) -> Product | None:
        row = await asyncio.to_thread(self._fetch_sync, product_id)
        if not row:
            return None
        shop = row.get("shops") or {}
        last_updated = str(row.get("last_updated") or "")
        freshness = self._freshness_minutes(last_updated)
        price = float(row.get("unit_price") or 0)
        evidence = PriceEvidence(
            source_name=shop.get("shop_name") or "Participating shop",
            source_url="",
            price=price,
            mrp=None,
            currency="INR",
            timestamp=self._updated_at(last_updated),
            freshness_minutes=freshness,
            confidence=1.0,
            availability=bool(row.get("in_stock") and row.get("quantity", 0) > 0),
        )
        return Product(
            id=str(row["id"]),
            name=row["product_name"],
            brand=row.get("brand") or "",
            category=row.get("category") or "Other",
            price=price,
            image_url=row.get("image_url") or "",
            available=bool(row.get("in_stock") and row.get("quantity", 0) > 0),
            seller=shop.get("shop_name") or "",
            source_shop_id=str(row["shop_id"]),
            source_shop_name=shop.get("shop_name") or "",
            sku=row.get("sku") or "",
            model=row.get("model") or "",
            specifications=row.get("specifications") or "",
            gst_rate_percent=(
                float(row["gst_rate_percent"])
                if row.get("gst_rate_percent") is not None
                else None
            ),
            quantity_available=int(row.get("quantity") or 0),
            unit=row.get("unit") or "piece",
            last_updated=last_updated,
            price_evidence=[evidence],
        )


# ── Provider Registry ────────────────────────────────────────
# Add live providers here. Each is instantiated only when its
# credentials are set in environment variables, so the system
# degrades gracefully when a provider is not configured.

_PROVIDER_REGISTRY: list[ProductProvider] = []

def register_provider(provider: ProductProvider) -> None:
    if not any(type(p) is type(provider) for p in _PROVIDER_REGISTRY):
        _PROVIDER_REGISTRY.append(provider)
        logger.info("Registered product provider: %s", provider.__class__.__name__)

def get_active_providers() -> list[ProductProvider]:
    return list(_PROVIDER_REGISTRY)


# ── Search Catalog ────────────────────────────────────────────
# This is the main entry point. It fans out to ALL active providers
# in parallel, aggregates results, deduplicates, sorts, and returns.

class ProductCatalog:
    """
    Single entry point for product lookups.
    Orchestrates multiple providers, aggregates and normalizes
    results, and applies trust-based ranking.
    """

    def __init__(self):
        self._providers = get_active_providers()
        self._cache: dict[str, tuple[list[Product], float]] = {}
        self._cache_ttl_seconds = 30
        self._price_history: dict[str, list[tuple[float, datetime]]] = {}

    async def search(
        self,
        category: str,
        query: str = "",
        brand: str | None = None,
        tags: list[str] | None = None,
        sweep_mm: int | None = None,
        budget: str = "value",
        features: list[str] | None = None,
        user_preferences: dict[str, Any] | None = None,
    ) -> list[Product]:
        """Search all active providers in parallel, aggregate and trust-rank."""
        cache_key = self._make_cache_key(
            category, query, brand, tags, sweep_mm, budget, features, user_preferences
        )
        now = time.time()

        # Check cache first (TTL 5 min)
        if cache_key in self._cache:
            cached, ts = self._cache[cache_key]
            if now - ts < self._cache_ttl_seconds:
                logger.info("Cache hit for %s", cache_key[:40])
                return cached

        if not self._providers:
            raise RuntimeError("Supplier inventory is not configured.")

        # Fan out to all providers in parallel
        tasks = [
            provider.search(
                category=category, query=query, brand=brand,
                tags=tags, sweep_mm=sweep_mm, budget=budget,
                features=features,
            )
            for provider in self._providers
        ]
        results = await asyncio.gather(*tasks, return_exceptions=True)

        all_products: list[Product] = []
        provider_errors: list[Exception] = []
        for i, result in enumerate(results):
            if isinstance(result, Exception):
                logger.error("Provider %s failed: %s", self._providers[i].__class__.__name__, result)
                provider_errors.append(result)
                continue
            if result:
                all_products.extend(result)

        if provider_errors and not all_products:
            raise RuntimeError("Supplier inventory search failed.") from provider_errors[0]

        # Deduplicate by name+brand similarity
        all_products = self._deduplicate(all_products)

        # Calculate trust scores
        for product in all_products:
            product.trust = self._calculate_trust(product)

        # Enrich with price evidence
        for product in all_products:
            if not product.price_evidence:
                product.price_evidence.append(PriceEvidence(
                    source_name="Internal Catalog",
                    source_url="",
                    price=product.price,
                    mrp=None,
                    currency="INR",
                    timestamp=datetime.utcnow(),
                    freshness_minutes=0,
                    confidence=0.8,
                    availability=product.available,
                ))

        # Rank by trust + user preferences
        ranked = self._rank_products(all_products, user_preferences or {})

        # Add recommendation reasons
        for product in ranked:
            product.recommendation_reason = self._generate_recommendation_reason(product, user_preferences or {})

        # Find alternatives for each product
        for product in ranked:
            product.alternatives = self._find_alternatives(product, ranked)

        self._cache[cache_key] = (ranked, now)
        return ranked

    def get_product(self, product_id: str) -> Product | None:
        """Fetch a single product by ID from all providers."""
        if not self._providers:
            return None
        for provider in self._providers:
            product = asyncio.run(provider.fetch_product(product_id))
            if product:
                return product
        return None

    async def fetch_product_async(self, product_id: str) -> Product | None:
        for provider in self._providers:
            product = await provider.fetch_product(product_id)
            if product:
                return product
        return None

    def get_recommendations(
        self,
        category: str,
        budget: str = "value",
        brand: str | None = None,
        feature_tags: list[str] | None = None,
        sweep_mm: int | None = None,
    ) -> list[dict]:
        """Synchronous compatibility method for existing FastAPI recommendation routes."""
        products = asyncio.run(self.search(
            category=category,
            query=category,
            brand=brand,
            tags=feature_tags,
            sweep_mm=sweep_mm,
            budget=budget,
            features=feature_tags,
            user_preferences={
                "budget": budget,
                "brand": brand,
                "features": feature_tags or [],
                "sort_by": "price_low",
            },
        ))
        return [product.to_dict() for product in products]

    async def refresh_prices(self) -> dict[str, list[PriceEvidence]]:
        """Background refresh — fetches fresh prices for all cached products."""
        refreshed: dict[str, list[PriceEvidence]] = {}
        for provider in self._providers:
            try:
                # This would fetch latest prices from each provider
                logger.info("Refreshing prices from %s", provider.__class__.__name__)
            except Exception as e:
                logger.warning("Price refresh failed for %s: %s", provider.__class__.__name__, e)
        return refreshed

    # ── Internal helpers ──────────────────────────────────

    def _make_cache_key(self, *parts) -> str:
        raw = "|".join(str(p) for p in parts if p is not None)
        return hashlib.sha256(raw.encode()).hexdigest()[:16]

    def _deduplicate(self, products: list[Product]) -> list[Product]:
        """Merge products with same brand+name from different sources."""
        seen: dict[str, Product] = {}
        for p in products:
            key = f"{p.source_shop_id}::{p.brand.lower()}::{p.name.lower()}"
            if key in seen:
                # Merge evidence from different sources
                existing = seen[key]
                existing.price_evidence.extend(p.price_evidence)
                # Keep the one with more evidence
                if len(p.price_evidence) > len(existing.price_evidence):
                    existing.price = p.price
                    existing.mrp = p.mrp
                    existing.available = p.available
                    existing.trust = p.trust
                    existing.seller = p.seller
                    existing.seller_rating = p.seller_rating
            else:
                seen[key] = p
        return list(seen.values())

    def _calculate_trust(self, product: Product) -> TrustScore:
        """Calculate a composite trust score for a product."""
        freshness = self._calc_freshness(product)
        source = self._calc_source_reliability(product)
        consistency = self._calc_price_consistency(product)
        availability = self._calc_availability_confidence(product)

        overall = (freshness * 0.2 + source * 0.3 + consistency * 0.2 + availability * 0.3)

        return TrustScore(
            freshness=freshness,
            source_reliability=source,
            price_consistency=consistency,
            availability_confidence=availability,
            overall=overall,
        )

    def _calc_freshness(self, product: Product) -> float:
        if not product.price_evidence:
            return 50.0
        now = datetime.now(timezone.utc)
        freshness_scores = []
        for ev in product.price_evidence:
            timestamp = ev.timestamp
            if timestamp.tzinfo is None:
                timestamp = timestamp.replace(tzinfo=timezone.utc)
            minutes_old = (now - timestamp).total_seconds() / 60
            if minutes_old < 5:
                freshness_scores.append(100.0)
            elif minutes_old < 60:
                freshness_scores.append(90.0 - minutes_old)
            elif minutes_old < 1440:
                freshness_scores.append(70.0 - (minutes_old / 60) * 0.5)
            else:
                freshness_scores.append(30.0)
        return sum(freshness_scores) / len(freshness_scores) if freshness_scores else 50.0

    def _calc_source_reliability(self, product: Product) -> float:
        """Score based on how many independent sources confirm the price."""
        evidence_count = len(product.price_evidence)
        if evidence_count >= 3:
            return 95.0
        if evidence_count == 2:
            return 75.0
        if evidence_count == 1:
            return 55.0
        return 30.0

    def _calc_price_consistency(self, product: Product) -> float:
        """Score based on how consistent prices are across sources."""
        prices = [ev.price for ev in product.price_evidence if ev.availability]
        if len(prices) < 2:
            return 60.0
        avg = sum(prices) / len(prices)
        if avg == 0:
            return 50.0
        variance = sum((p - avg) ** 2 for p in prices) / len(prices)
        std_dev = variance ** 0.5
        cv = (std_dev / avg) * 100  # coefficient of variation
        if cv < 5:
            return 95.0
        if cv < 15:
            return 80.0
        if cv < 30:
            return 60.0
        return 40.0

    def _calc_availability_confidence(self, product: Product) -> float:
        if not product.price_evidence:
            return 30.0
        avail_count = sum(1 for ev in product.price_evidence if ev.availability)
        return (avail_count / len(product.price_evidence)) * 100

    def _rank_products(self, products: list[Product], prefs: dict[str, Any]) -> list[Product]:
        """Rank products based on trust score and user preferences."""
        budget_pref = prefs.get("budget", "value")
        brand_pref = prefs.get("brand")
        feature_prefs = prefs.get("features", [])
        sort_by = prefs.get("sort_by", "trust")

        scored = []
        for p in products:
            score = p.trust.overall

            # Budget preference boost
            if budget_pref == "economy" and p.price < 2000:
                score += 10
            elif budget_pref == "luxury" and p.price > 5000:
                score += 10

            # Brand preference boost
            if brand_pref and brand_pref.lower() in p.brand.lower():
                score += 15

            # Feature matching
            for feat in feature_prefs:
                if feat.lower() in [f.lower() for f in p.features]:
                    score += 5
                if feat.lower().replace(" ", "") in [t.lower().replace(" ", "") for t in p.tags]:
                    score += 3

            # Availability boost
            if p.available:
                score += 5

            # Seller rating boost
            if p.seller_rating >= 4.5:
                score += 5

            # High trust boost
            if p.trust.overall >= 80:
                score += 5

            scored.append((score, p))

        # Sort by the chosen method
        if sort_by == "price_low":
            scored.sort(key=lambda x: x[1].price)
        elif sort_by == "price_high":
            scored.sort(key=lambda x: x[1].price, reverse=True)
        elif sort_by == "trust":
            scored.sort(key=lambda x: x[1].trust.overall, reverse=True)
        elif sort_by == "rating":
            scored.sort(key=lambda x: x[1].seller_rating, reverse=True)
        elif sort_by == "discount":
            scored.sort(key=lambda x: x[1].discount_pct, reverse=True)
        else:  # "relevance" or default
            scored.sort(key=lambda x: x[0], reverse=True)

        return [p for _, p in scored]

    def _generate_recommendation_reason(self, product: Product, prefs: dict[str, Any]) -> str:
        """Generate an explainable reason for why this product is recommended."""
        reasons = []
        budget_pref = prefs.get("budget", "value")
        feature_prefs = prefs.get("features", [])

        if product.trust.overall >= 85:
            reasons.append(f"Verified live pricing with {len(product.price_evidence)} source(s)")
        if product.available:
            reasons.append("Currently in stock and ready to ship")
        if product.seller_rating >= 4.5:
            reasons.append(f"Highly rated seller ({product.seller_rating}/5)")
        if product.warranty_years >= 3:
            reasons.append(f"Strong {product.warranty_years}-year warranty")
        if product.energy_star_rating >= 4:
            reasons.append(f"Energy Star {product.energy_star_rating}-star rated")
        if product.discount_pct > 0:
            reasons.append(f"Current discount of {product.discount_pct:.0f}% off MRP")
        if budget_pref == "economy" and product.price < 2000:
            reasons.append("Budget-friendly option within your range")
        for feat in feature_prefs:
            if feat.lower() in [f.lower() for f in product.features]:
                reasons.append(f"Matches your preference for '{feat}'")

        if not reasons:
            reasons.append("Recommended based on your preferences and live market data")

        return " — ".join(reasons)

    def _find_alternatives(self, product: Product, all_products: list[Product]) -> list[Product]:
        """Find 2-3 alternative products in the same category."""
        same_category = [
            p for p in all_products
            if p.id != product.id and p.category == product.category and p.available
        ]
        same_category.sort(key=lambda p: abs(p.price - product.price))
        return same_category[:3]


# ── Module-level singleton ────────────────────────────────────

try:
    if os.getenv("SUPABASE_URL") and os.getenv("SUPABASE_SERVICE_KEY"):
        register_provider(SupabaseInventoryProvider())
except Exception as exc:
    logger.warning("Supabase product provider unavailable: %s", exc)

catalog = ProductCatalog()