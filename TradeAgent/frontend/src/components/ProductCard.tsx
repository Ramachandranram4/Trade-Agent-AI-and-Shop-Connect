import {
  Box,
  Button,
  Chip,
  Stack,
  Typography,
} from "@mui/material";
import { motion } from "framer-motion";
import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import StarRoundedIcon from "@mui/icons-material/StarRounded";
import BoltRoundedIcon from "@mui/icons-material/BoltRounded";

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

interface ProductCardProps {
  product: ProductData;
  currency: string;
  selected: boolean;
  onSelect: () => void;
  showComparison?: boolean;
  onCompare?: (productId: string) => void;
}

const formatPrice = (price: number, currency: string) =>
  currency === "INR" ? `₹${price.toLocaleString("en-IN")}` : `${currency} ${price.toLocaleString()}`;

export default function ProductCard({
  product,
  currency,
  selected,
  onSelect,
  showComparison = false,
  onCompare,
}: ProductCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
    >
      <Box
        sx={{
          p: 2,
          borderRadius: 3,
          border: "1px solid",
          borderColor: selected ? "primary.main" : "divider",
          borderWidth: selected ? 2 : 1,
          position: "relative",
          cursor: "pointer",
          transition: "border-color 0.2s, box-shadow 0.2s",
          "&:hover": {
            borderColor: "primary.light",
            boxShadow: 2,
          },
          backgroundColor: "background.paper",
        }}
        onClick={onSelect}
      >
        {/* Selected indicator */}
        {selected && (
          <Box
            sx={{
              position: "absolute",
              top: 12,
              right: 12,
              width: 24,
              height: 24,
              borderRadius: "50%",
              bgcolor: "primary.main",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              zIndex: 1,
            }}
          >
            <CheckCircleRoundedIcon sx={{ color: "#fff", fontSize: 16 }} />
          </Box>
        )}

        <Stack spacing={1.5}>
          {/* Header row */}
          <Stack direction="row" spacing={2} alignItems="flex-start" sx={{ pr: selected ? 6 : 0 }}>
            <Box
              sx={{
                width: 70,
                height: 70,
                borderRadius: 2,
                bgcolor: "action.hover",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
                overflow: "hidden",
              }}
            >
              {product.image_url ? (
                <Box
                  component="img"
                  src={product.image_url}
                  alt={product.name}
                  sx={{ width: "100%", height: "100%", objectFit: "cover" }}
                  onError={(event) => {
                    event.currentTarget.style.display = "none";
                  }}
                />
              ) : (
                <BoltRoundedIcon color="primary" sx={{ fontSize: 28 }} />
              )}
            </Box>

            <Box sx={{ flex: 1 }}>
              <Typography variant="subtitle2" fontWeight={600} lineHeight={1.3}>
                {product.name}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {product.brand}
              </Typography>
              {(product.model || product.specifications) && (
                <Typography variant="caption" color="text.secondary" display="block">
                  {[product.model, product.specifications].filter(Boolean).join(" · ")}
                </Typography>
              )}
              <Stack
                direction="row"
                spacing={0.5}
                flexWrap="wrap"
                useFlexGap
                sx={{ mt: 0.5 }}
              >
                {product.trust_badges.slice(0, 2).map((badge) => (
                  <Chip
                    key={badge.id}
                    label={badge.label}
                    size="small"
                    color={
                      badge.severity === "high"
                        ? "success"
                        : badge.severity === "medium"
                        ? "warning"
                        : "default"
                    }
                    sx={{ fontSize: "0.65rem", height: 20 }}
                  />
                ))}
              </Stack>
            </Box>

            <Box sx={{ textAlign: "right", flexShrink: 0 }}>
              <Typography variant="h6" fontWeight={700} color="primary.main">
                {formatPrice(product.price, currency)}
              </Typography>
              {product.mrp && product.discount_pct && product.discount_pct > 0 && (
                <Stack direction="row" spacing={0.5} alignItems="center" justifyContent="flex-end">
                  <Typography
                    variant="caption"
                    color="text.secondary"
                    sx={{ textDecoration: "line-through" }}
                  >
                    {formatPrice(product.mrp, currency)}
                  </Typography>
                  <Chip
                    label={`-${product.discount_pct}%`}
                    size="small"
                    color="success"
                    sx={{ fontSize: "0.6rem", height: 20 }}
                  />
                </Stack>
              )}
            </Box>
          </Stack>

          {/* Trust score and rating */}
          <Stack direction="row" spacing={2} alignItems="center" sx={{ flexWrap: "wrap" }}>
            <Chip
              label={`Trust: ${product.trust_score.toFixed(0)}%`}
              size="small"
              color={
                product.trust_score >= 80
                  ? "success"
                  : product.trust_score >= 60
                  ? "warning"
                  : "default"
              }
            />
            {product.seller_rating && (
              <Chip
                label={`${product.seller_rating}/5 ${product.review_count ? `(${product.review_count} reviews)` : ""}`}
                size="small"
                icon={<StarRoundedIcon sx={{ fontSize: 14 }} />}
              />
            )}
            <Chip
              label={
                product.availability && product.quantity_available != null
                  ? `${product.quantity_available} ${product.unit || "piece"} available`
                  : product.availability
                  ? "In Stock"
                  : "Out of Stock"
              }
              size="small"
              color={product.availability ? "success" : "error"}
            />
            {product.source_shop_name && (
              <Chip
                label={`Supplier: ${product.source_shop_name}`}
                size="small"
                variant="outlined"
              />
            )}
          </Stack>

          {/* Explanation */}
          {product.explanation && (
            <Box
              sx={{
                p: 1,
                borderRadius: 2,
                bgcolor: "info.light",
                "& .MuiAlert-message": { fontSize: "0.8rem" },
              }}
            >
              <Typography variant="caption" color="info.contrast">
                {product.explanation}
              </Typography>
            </Box>
          )}

          {/* Key features */}
          <Box>
            <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 0.5 }}>
              Key Features:
            </Typography>
            <Stack direction="row" spacing={0.5} flexWrap="wrap">
              {product.features.slice(0, 3).map((feature) => (
                <Chip key={feature} label={feature} size="small" variant="outlined" />
              ))}
            </Stack>
          </Box>

          {/* Warranty and delivery */}
          <Stack direction="row" spacing={3} alignItems="center">
            {product.warranty_years > 0 && (
              <Typography variant="caption" color="text.secondary">
                Warranty: {product.warranty_years} years
              </Typography>
            )}
            {product.delivery_estimate && (
              <Typography variant="caption" color="text.secondary">
                Delivery: {product.delivery_estimate}
              </Typography>
            )}
          </Stack>

          {/* Action buttons */}
          <Stack direction="row" spacing={1}>
            <Button
              size="small"
              color="primary"
              variant={selected ? "outlined" : "contained"}
              onClick={(e) => {
                e.stopPropagation();
                onSelect();
              }}
            >
              {selected ? "Selected" : "Add to Quote"}
            </Button>
            {showComparison && onCompare && (
              <Button
                size="small"
                startIcon={<StarRoundedIcon />}
                onClick={(e) => {
                  e.stopPropagation();
                  onCompare(product.id);
                }}
              >
                Compare
              </Button>
            )}
          </Stack>
        </Stack>
      </Box>
    </motion.div>
  );
}