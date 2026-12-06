import AddRoundedIcon from "@mui/icons-material/AddRounded";
import CloudUploadRoundedIcon from "@mui/icons-material/CloudUploadRounded";
import InventoryRoundedIcon from "@mui/icons-material/InventoryRounded";
import ReceiptLongRoundedIcon from "@mui/icons-material/ReceiptLongRounded";
import WarningAmberRoundedIcon from "@mui/icons-material/WarningAmberRounded";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Divider,
  Paper,
  Skeleton,
  Stack,
  Typography,
} from "@mui/material";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { supabase } from "../lib/supabase";
import { useAuth } from "../hooks/useAuth";
import { useShop } from "../hooks/useShop";
import type { InventoryItem } from "../types";
import { STALE_DAYS } from "../types";
import { colors } from "../theme";

function daysSince(iso: string | null): number {
  if (!iso) return Infinity;
  return Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
}

interface MetricCardProps {
  label: string;
  value: number | string;
  color?: string;
  icon?: React.ReactNode;
}

function MetricCard({ label, value, color = colors.brand.primary, icon }: MetricCardProps) {
  return (
    <Card
      variant="outlined"
      sx={{
        transition: "transform 150ms ease, box-shadow 150ms ease",
        "&:hover": {
          transform: "translateY(-2px)",
          boxShadow: "0 4px 12px -4px rgba(0, 0, 0, 0.10), 0 8px 16px -4px rgba(0, 0, 0, 0.06)",
        },
      }}
    >
      <CardContent>
        <Stack direction="row" alignItems="center" spacing={1.5}>
          {icon && (
            <Box
              sx={{
                width: 40,
                height: 40,
                borderRadius: 2,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                bgcolor: color,
                color: "#fff",
              }}
            >
              {icon}
            </Box>
          )}
          <Box>
            <Typography variant="body2" color="text.secondary" fontWeight={500}>
              {label}
            </Typography>
            <Typography
              variant="h3"
              fontWeight={700}
              color={color}
              sx={{ fontSize: { xs: "1.75rem", sm: "2rem" } }}
            >
              {value}
            </Typography>
          </Box>
        </Stack>
      </CardContent>
    </Card>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();
  const { shop, isLoading: shopLoading } = useShop();
  const navigate = useNavigate();

  const { data: inventory = [], isLoading: invLoading } = useQuery({
    queryKey: ["inventory", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("shop_inventory")
        .select("*")
        .eq("shop_id", user!.id)
        .order("last_updated", { ascending: false });
      if (error) throw error;
      return data as InventoryItem[];
    },
    enabled: !!user,
  });

  if (shopLoading || invLoading) {
    return (
      <Stack spacing={2}>
        <Skeleton variant="rounded" height={80} />
        <Skeleton variant="rounded" height={120} />
        <Skeleton variant="rounded" height={200} />
      </Stack>
    );
  }

  if (!shop) {
    return (
      <Alert severity="warning">
        Shop profile not found. Please complete registration or contact support.
      </Alert>
    );
  }

  const totalItems = inventory.length;
  const inStockItems = inventory.filter((i) => i.in_stock).length;
  const outOfStockItems = totalItems - inStockItems;
  const lastUpdate = inventory[0]?.last_updated ?? null;
  const isStale = daysSince(lastUpdate) > STALE_DAYS;
  const inventoryValue = inventory.reduce(
    (total, item) => total + item.unit_price * item.quantity,
    0
  );

  const lowStockItems = inventory.filter((i) => i.quantity > 0 && i.quantity <= 5);

  return (
    <Box>
      {/* Header */}
      <Stack
        direction={{ xs: "column", sm: "row" }}
        justifyContent="space-between"
        alignItems={{ xs: "flex-start", sm: "center" }}
        spacing={2}
        mb={3}
      >
        <Box>
          <Typography variant="h4" fontWeight={700}>
            {shop.shop_name}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {shop.address} · {shop.city}
          </Typography>
        </Box>
      </Stack>

      {/* Location not geocoded warning */}
      {!shop.lat && (
        <Alert
          severity="warning"
          icon={<WarningAmberRoundedIcon />}
          sx={{ mb: 2, borderRadius: 2 }}
        >
          Your shop location is not set. Electricians searching nearby won't see your shop.
          Go to Shop Profile and save once to resolve your address.
        </Alert>
      )}

      {/* Stale stock warning */}
      {totalItems > 0 && isStale && (
        <Alert severity="error" icon={<WarningAmberRoundedIcon />} sx={{ mb: 2, borderRadius: 2 }}>
          Your stock was last updated {daysSince(lastUpdate)} days ago. Shops with stale data
          are hidden from electricians. Update your inventory now to stay visible.
        </Alert>
      )}

      {/* Metrics */}
      <Typography variant="subtitle1" fontWeight={700} mb={1}>
        Quick actions
      </Typography>
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "repeat(2, minmax(0, 1fr))", sm: "repeat(3, minmax(0, 1fr))" },
          gap: 1.5,
          mb: 3,
        }}
      >
        <MetricCard
          label="Total Products"
          value={totalItems}
          color={colors.brand.primary}
          icon={<InventoryRoundedIcon />}
        />
        <MetricCard label="In Stock" value={inStockItems} color={colors.status.success} icon={undefined} />
        <MetricCard label="Out of Stock" value={outOfStockItems} color={colors.status.danger} />
        <MetricCard
          label="Inventory Value"
          value={`₹${inventoryValue.toLocaleString("en-IN", { maximumFractionDigits: 0 })}`}
          color={colors.brand.secondary}
        />
        {/* Low Stock indicator card */}
        <Card
          variant="outlined"
          sx={{
            borderRadius: 2,
            border: `1px solid ${colors.status.warning}`,
          }}
        >
          <CardContent>
            <Typography variant="body2" color="text.secondary" fontWeight={500}>
              Low Stock Items
            </Typography>
            <Typography variant="h3" fontWeight={700} color={colors.status.warning}>
              {lowStockItems.length}
            </Typography>
          </CardContent>
        </Card>
      </Box>

      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "repeat(2, minmax(0, 1fr))", sm: "repeat(4, minmax(0, 1fr))" },
          gap: 1,
          mb: 3,
        }}
      >
        <Button
          variant="contained"
          startIcon={<CloudUploadRoundedIcon />}
          onClick={() => navigate("/inventory/bulk-upload")}
          sx={{ minHeight: 52 }}
        >
          Upload Excel
        </Button>
        <Button
          variant="outlined"
          startIcon={<AddRoundedIcon />}
          onClick={() => navigate("/inventory/add")}
          sx={{ minHeight: 52 }}
        >
          Add Product
        </Button>
        <Button
          variant="outlined"
          startIcon={<InventoryRoundedIcon />}
          onClick={() => navigate("/inventory")}
          sx={{ minHeight: 52 }}
        >
          View Inventory
        </Button>
        <Button
          variant="outlined"
          startIcon={<ReceiptLongRoundedIcon />}
          onClick={() => navigate("/orders")}
          sx={{ minHeight: 52 }}
        >
          View Orders
        </Button>
      </Box>

      {/* Low stock alert */}
      {lowStockItems.length > 0 && (
        <>
          <Divider sx={{ mb: 2 }} />
          <Typography variant="subtitle1" fontWeight={600} mb={1}>
            Low Stock (≤ 5 units)
          </Typography>
          <Stack spacing={1}>
            {lowStockItems.slice(0, 5).map((item) => (
              <Stack
                key={item.id}
                direction="row"
                justifyContent="space-between"
                alignItems="center"
                sx={{
                  p: 1.5,
                  border: "1px solid",
                  borderColor: colors.divider,
                  borderRadius: 2,
                  bgcolor: "warning.50",
                }}
              >
                <Box>
                  <Typography variant="body2" fontWeight={600}>
                    {item.product_name}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {item.brand} · {item.category}
                  </Typography>
                </Box>
                <Chip
                  label={`${item.quantity} ${item.unit}`}
                  color="warning"
                  size="small"
                />
              </Stack>
            ))}
          </Stack>
        </>
      )}

      {inventory.length > 0 && (
        <Paper variant="outlined" sx={{ p: 2, mt: 2, borderRadius: 2 }}>
          <Typography variant="subtitle1" fontWeight={700} mb={1}>
            Recent inventory updates
          </Typography>
          <Stack spacing={1}>
            {inventory.slice(0, 5).map((item) => (
              <Stack
                key={item.id}
                direction="row"
                justifyContent="space-between"
                alignItems="center"
                spacing={1}
              >
                <Box sx={{ minWidth: 0 }}>
                  <Typography variant="body2" fontWeight={600} noWrap>
                    {item.product_name}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    ₹{item.unit_price.toLocaleString("en-IN")} · {item.quantity} {item.unit}
                  </Typography>
                </Box>
                <Typography variant="caption" color="text.secondary" textAlign="right">
                  {new Date(item.last_updated).toLocaleDateString()}
                </Typography>
              </Stack>
            ))}
          </Stack>
        </Paper>
      )}

      {totalItems === 0 && (
        <Box textAlign="center" py={6}>
          <InventoryRoundedIcon sx={{ fontSize: 56, color: "text.disabled", mb: 1 }} />
          <Typography variant="h6" fontWeight={600}>
            No products yet
          </Typography>
          <Typography variant="body2" color="text.secondary" mb={2}>
            Add your electrical products so electricians can find your shop
          </Typography>
          <Button variant="contained" onClick={() => navigate("/inventory/add")}>
            Add First Product
          </Button>
        </Box>
      )}
    </Box>
  );
}