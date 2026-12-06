import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import StarRoundedIcon from "@mui/icons-material/StarRounded";
import {
  Button,
  Chip,
  Divider,
  Drawer,
  Grid,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";

export interface ProductForComparison {
  id: string;
  name: string;
  brand: string;
  price: number;
  currency: string;
  mrp?: number;
  discount_pct?: number;
  seller: string;
  seller_rating?: number;
  review_count?: number;
  availability: boolean;
  delivery_estimate: string;
  trust_score: number;
  features: string[];
  warranty_years: number;
}

interface ComparisonDrawerProps {
  open: boolean;
  onClose: () => void;
  baseProduct: ProductForComparison;
  comparisonProducts: ProductForComparison[];
}

const COMPARISON_FIELDS = [
  { key: "name", label: "Product" },
  { key: "brand", label: "Brand" },
  { key: "price", label: "Price" },
  { key: "mrp", label: "MRP" },
  { key: "discount_pct", label: "Discount" },
  { key: "trust_score", label: "Trust Score" },
  { key: "seller", label: "Seller" },
  { key: "seller_rating", label: "Seller Rating" },
  { key: "availability", label: "Availability" },
  { key: "delivery_estimate", label: "Delivery" },
  { key: "warranty_years", label: "Warranty" },
  { key: "features", label: "Features" },
];

export default function ComparisonDrawer({
  open,
  onClose,
  baseProduct,
  comparisonProducts,
}: ComparisonDrawerProps) {
  const allProducts = [baseProduct, ...comparisonProducts];

  const getValue = (product: ProductForComparison, field: string) => {
    switch (field) {
      case "price":
        return `₹${product.price.toLocaleString("en-IN")}`;
      case "mrp":
        return product.mrp ? `₹${product.mrp.toLocaleString("en-IN")}` : "—";
      case "discount_pct":
        return product.discount_pct ? `${product.discount_pct}%` : "—";
      case "trust_score":
        return `${product.trust_score.toFixed(0)}%`;
      case "seller_rating":
        return product.seller_rating ? `${product.seller_rating}/5 (${product.review_count || 0} reviews)` : "—";
      case "availability":
        return product.availability ? "In Stock" : "Out of Stock";
      case "delivery_estimate":
        return product.delivery_estimate;
      case "warranty_years":
        return `${product.warranty_years} year${product.warranty_years > 1 ? "s" : ""}`;
      case "features":
        return product.features.slice(0, 3).join(", ") + (product.features.length > 3 ? "..." : "");
      default:
        return product[field as keyof ProductForComparison] as string;
    }
  };

  const getBestValue = (field: string) => {
    if (["price", "delivery_estimate"].includes(field)) return;
    // For trust_score, seller_rating, warranty, discount - higher is better
    if (["trust_score", "seller_rating", "warranty_years", "discount_pct"].includes(field)) {
      return Math.max(...allProducts.map((p) => p[field as keyof ProductForComparison] as number));
    }
    return null;
  };

  const isBest = (product: ProductForComparison, field: string) => {
    const best = getBestValue(field);
    if (best === undefined || best === null) return false;
    const val = product[field as keyof ProductForComparison];
    if (typeof val === "number") return val === best;
    return false;
  };

  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={onClose}
      PaperProps={{ sx: { width: 700, maxWidth: "100%" } }}
    >
      <Stack sx={{ p: 2 }}>
        {/* Header */}
        <Stack direction="row" spacing={2} alignItems="center" justifyContent="space-between" sx={{ mb: 2 }}>
          <Typography variant="h6" fontWeight={700}>
            Compare Products
          </Typography>
          <Button onClick={onClose} size="small">
            <CloseRoundedIcon />
          </Button>
        </Stack>

        <Divider sx={{ mb: 2 }} />

        {/* Comparison Table */}
        <TableContainer sx={{ maxHeight: 500, overflow: "auto" }}>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell style={{ width: 150 }}></TableCell>
                <TableCell align="center">
                  <Stack direction="row" spacing={0.5} alignItems="center">
                    <Typography variant="subtitle2" fontWeight={700}>
                      {baseProduct.name}
                    </Typography>
                    <Chip label="Base" size="small" color="primary" />
                  </Stack>
                </TableCell>
                {comparisonProducts.map((p) => (
                  <TableCell key={p.id} align="center">
                    <Typography variant="subtitle2" fontWeight={700}>
                      {p.name}
                    </Typography>
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {COMPARISON_FIELDS.map((field) => {
                return (
                  <TableRow key={field.key}>
                    <TableCell>
                      <Typography variant="body2" fontWeight={500}>
                        {field.label}
                      </Typography>
                    </TableCell>
                    <TableCell align="center">
                      <Stack spacing={0.5} alignItems="center">
                        {getValue(baseProduct, field.key)}
                        {isBest(baseProduct, field.key) && (
                          <Chip label="Best" size="small" color="success" icon={<StarRoundedIcon />} />
                        )}
                      </Stack>
                    </TableCell>
                    {comparisonProducts.map((p) => (
                      <TableCell key={p.id} align="center">
                        <Stack spacing={0.5} alignItems="center">
                          {getValue(p, field.key)}
                          {isBest(p, field.key) && (
                            <Chip label="Best" size="small" color="success" icon={<StarRoundedIcon />} />
                          )}
                        </Stack>
                      </TableCell>
                    ))}
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>

        {/* Summary */}
        <Divider sx={{ my: 2 }} />
        <Paper variant="outlined" sx={{ p: 2, mt: 2 }}>
          <Typography variant="subtitle1" fontWeight={600} gutterBottom>
            Quick Summary
          </Typography>
          <Grid container spacing={2}>
            {allProducts.map((p) => (
              <Grid item xs={12} key={p.id}>
                <Paper variant="outlined" sx={{ p: 1.5 }}>
                  <Typography variant="body2" fontWeight={600}>
                    {p.name}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {p.brand}
                  </Typography>
                  <Stack direction="row" spacing={2} sx={{ mt: 1 }}>
                    <Typography variant="body2" color="primary.main" fontWeight={700}>
                      {`₹${p.price.toLocaleString("en-IN")}`}
                    </Typography>
                    <Chip label={`Trust: ${p.trust_score.toFixed(0)}%`} size="small" color="success" />
                    <Chip label={p.availability ? "In Stock" : "Out of Stock"} size="small" color={p.availability ? "success" : "error"} />
                    <Chip label={`Warranty: ${p.warranty_years}y`} size="small" />
                  </Stack>
                </Paper>
              </Grid>
            ))}
          </Grid>
        </Paper>

        {/* Actions */}
        <Stack direction="row" spacing={2} justifyContent="flex-end" sx={{ mt: 2 }}>
          <Button onClick={onClose} variant="outlined">
            Close
          </Button>
          <Button
            variant="contained"
            color="primary"
            startIcon={<StarRoundedIcon />}
            onClick={() => {
              // This would trigger adding the selected product to quote
            }}
          >
            Add Selected to Quote
          </Button>
        </Stack>
      </Stack>
    </Drawer>
  );
}