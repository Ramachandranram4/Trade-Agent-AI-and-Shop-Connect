import AddRoundedIcon from "@mui/icons-material/AddRounded";
import UploadFileRoundedIcon from "@mui/icons-material/UploadFileRounded";
import DeleteRoundedIcon from "@mui/icons-material/DeleteRounded";
import EditRoundedIcon from "@mui/icons-material/EditRounded";
import InventoryRoundedIcon from "@mui/icons-material/InventoryRounded";
import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import ToggleOffRoundedIcon from "@mui/icons-material/ToggleOffRounded";
import ToggleOnRoundedIcon from "@mui/icons-material/ToggleOnRounded";
import {
  Alert,
  Box,
  Button,
  Card,
  CardActions,
  CardContent,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  InputAdornment,
  MenuItem,
  Paper,
  Skeleton,
  Snackbar,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
  Typography,
  useMediaQuery,
  useTheme,
} from "@mui/material";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../lib/supabase";
import { useAuth } from "../hooks/useAuth";
import StockFreshnessChip from "../components/StockFreshnessChip";
import type { InventoryItem } from "../types";

// Stock badge component
interface StockBadgeProps {
  inStock: boolean;
  quantity: number;
}

function StockBadge({ inStock, quantity }: StockBadgeProps) {
  let color: "success" | "warning" | "error" = "success";
  let label = "In Stock";

  if (!inStock || quantity <= 0) {
    color = "error";
    label = "Out of Stock";
  } else if (quantity <= 5) {
    color = "warning";
    label = "Low Stock";
  }

  return (
    <Chip
      label={label}
      color={color}
      size="small"
      sx={{
        fontWeight: 600,
        variant: "filled",
      }}
    />
  );
}

export default function InventoryPage() {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [brandFilter, setBrandFilter] = useState("all");
  const [stockFilter, setStockFilter] = useState("all");
  const [sortBy, setSortBy] = useState("name");
  const [deleteTarget, setDeleteTarget] = useState<InventoryItem | null>(null);
  const [toast, setToast] = useState<{ msg: string; severity: "success" | "error" } | null>(null);

  const { data: inventory = [], isLoading } = useQuery({
    queryKey: ["inventory", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("shop_inventory")
        .select("*")
        .eq("shop_id", user!.id)
        .order("product_name", { ascending: true });
      if (error) throw error;
      return data as InventoryItem[];
    },
    enabled: !!user,
  });

  const categories = [...new Set(inventory.map((item) => item.category).filter(Boolean))].sort();
  const brands = [...new Set(inventory.map((item) => item.brand ?? "").filter(Boolean))].sort();
  const filtered = inventory
    .filter((item) => {
      const searchText = search.trim().toLowerCase();
      const matchesSearch =
        !searchText ||
        [
          item.product_name,
          item.sku ?? "",
          item.brand ?? "",
          item.category,
          item.model ?? "",
          item.specifications ?? "",
        ].some((value) => value.toLowerCase().includes(searchText));
      const matchesCategory = categoryFilter === "all" || item.category === categoryFilter;
      const matchesBrand = brandFilter === "all" || item.brand === brandFilter;
      const matchesStock =
        stockFilter === "all" ||
        (stockFilter === "in" && item.in_stock && item.quantity > 0) ||
        (stockFilter === "out" && (!item.in_stock || item.quantity <= 0)) ||
        (stockFilter === "low" && item.in_stock && item.quantity > 0 && item.quantity <= 5);
      return matchesSearch && matchesCategory && matchesBrand && matchesStock;
    })
    .sort((left, right) => {
      if (sortBy === "price-asc") return left.unit_price - right.unit_price;
      if (sortBy === "price-desc") return right.unit_price - left.unit_price;
      if (sortBy === "stock-asc") return left.quantity - right.quantity;
      if (sortBy === "stock-desc") return right.quantity - left.quantity;
      if (sortBy === "recent") {
        return new Date(right.last_updated).getTime() - new Date(left.last_updated).getTime();
      }
      return left.product_name.localeCompare(right.product_name);
    });

  const toggleStock = async (item: InventoryItem) => {
    const { error } = await supabase
      .from("shop_inventory")
      .update({ in_stock: !item.in_stock, last_updated: new Date().toISOString() })
      .eq("id", item.id);
    if (error) {
      setToast({ msg: "Failed to update stock status", severity: "error" });
    } else {
      queryClient.invalidateQueries({ queryKey: ["inventory"] });
      setToast({ msg: item.in_stock ? "Marked out of stock" : "Marked in stock", severity: "success" });
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    const { error } = await supabase.from("shop_inventory").delete().eq("id", deleteTarget.id);
    if (error) {
      setToast({ msg: "Delete failed", severity: "error" });
    } else {
      queryClient.invalidateQueries({ queryKey: ["inventory"] });
      setToast({ msg: "Product deleted", severity: "success" });
    }
    setDeleteTarget(null);
  };

  return (
    <Box>
      {/* Header */}
      <Stack direction="row" justifyContent="space-between" alignItems="center" mb={3}>
        <Typography variant="h4" fontWeight={700}>
          Inventory
        </Typography>
        <Stack direction="row" spacing={1}>
          <Button
            variant="outlined"
            startIcon={<UploadFileRoundedIcon />}
            onClick={() => navigate("/inventory/bulk-upload")}
          >
            Bulk Upload
          </Button>
          <Button
            variant="contained"
            startIcon={<AddRoundedIcon />}
            onClick={() => navigate("/inventory/add")}
          >
            Add
          </Button>
        </Stack>
      </Stack>

      {/* Search */}
      <TextField
        placeholder="Search by name, brand, or category..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        fullWidth
        size="small"
        sx={{ mb: 2 }}
        InputProps={{
          startAdornment: (
            <InputAdornment position="start">
              <SearchRoundedIcon fontSize="small" />
            </InputAdornment>
          ),
        }}
      />

      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "repeat(2, minmax(0, 1fr))", sm: "repeat(4, minmax(0, 1fr))" },
          gap: 1,
          mb: 2,
        }}
      >
        <TextField
          select
          size="small"
          label="Category"
          value={categoryFilter}
          onChange={(event) => setCategoryFilter(event.target.value)}
        >
          <MenuItem value="all">All categories</MenuItem>
          {categories.map((category) => <MenuItem key={category} value={category}>{category}</MenuItem>)}
        </TextField>
        <TextField
          select
          size="small"
          label="Brand"
          value={brandFilter}
          onChange={(event) => setBrandFilter(event.target.value)}
        >
          <MenuItem value="all">All brands</MenuItem>
          {brands.map((brand) => <MenuItem key={brand} value={brand}>{brand}</MenuItem>)}
        </TextField>
        <TextField
          select
          size="small"
          label="Stock"
          value={stockFilter}
          onChange={(event) => setStockFilter(event.target.value)}
        >
          <MenuItem value="all">All stock</MenuItem>
          <MenuItem value="in">In stock</MenuItem>
          <MenuItem value="out">Out of stock</MenuItem>
          <MenuItem value="low">Low stock (≤ 5)</MenuItem>
        </TextField>
        <TextField
          select
          size="small"
          label="Sort by"
          value={sortBy}
          onChange={(event) => setSortBy(event.target.value)}
        >
          <MenuItem value="name">Name</MenuItem>
          <MenuItem value="recent">Recently updated</MenuItem>
          <MenuItem value="price-asc">Price: low to high</MenuItem>
          <MenuItem value="price-desc">Price: high to low</MenuItem>
          <MenuItem value="stock-asc">Stock: low to high</MenuItem>
          <MenuItem value="stock-desc">Stock: high to low</MenuItem>
        </TextField>
      </Box>

      {/* Content */}
      {isLoading ? (
        <Stack spacing={1}>
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} variant="rounded" height={52} />
          ))}
        </Stack>
      ) : filtered.length === 0 ? (
        <Paper
          variant="outlined"
          sx={{
            p: 6,
            textAlign: "center",
            borderRadius: 2,
          }}
        >
          <InventoryRoundedIcon sx={{ fontSize: 56, color: "text.disabled", mb: 1 }} />
          <Typography variant="h6" fontWeight={600} mb={1}>
            {inventory.length === 0
              ? "No products yet"
              : search || categoryFilter !== "all" || brandFilter !== "all" || stockFilter !== "all"
                ? "No products match these filters"
                : "No products yet"}
          </Typography>
          <Typography variant="body2" color="text.secondary" mb={2}>
            {inventory.length > 0
              ? "Try changing the search or filters"
              : "Upload an Excel inventory or add your first product"}
          </Typography>
          {!search && (
            <Button
              variant="contained"
              onClick={() => navigate("/inventory/bulk-upload")}
              sx={{ mr: 1 }}
            >
              Upload Excel Inventory
            </Button>
          )}
          {inventory.length === 0 && (
            <Button variant="outlined" onClick={() => navigate("/inventory/add")}>
              Add Product
            </Button>
          )}
        </Paper>
      ) : (
        <>
          {isMobile && (
            <Stack spacing={1.5}>
              {filtered.map((item) => (
                <Card variant="outlined" key={item.id} sx={{ borderRadius: 2 }}>
                  <CardContent sx={{ pb: 1 }}>
                    <Stack direction="row" justifyContent="space-between" spacing={1}>
                      {item.image_url && (
                        <Box
                          component="img"
                          src={item.image_url}
                          alt=""
                          sx={{ width: 52, height: 52, objectFit: "cover", borderRadius: 1.5 }}
                        />
                      )}
                      <Box sx={{ minWidth: 0 }}>
                        <Typography variant="subtitle1" fontWeight={700} noWrap>
                          {item.product_name}
                        </Typography>
                        <Typography variant="body2" color="text.secondary" noWrap>
                          {[item.brand, item.category].filter(Boolean).join(" · ") || "Other"}
                        </Typography>
                        {item.sku && (
                          <Typography variant="caption" color="text.secondary" sx={{ display: "block" }}>
                            SKU {item.sku}
                          </Typography>
                        )}
                        {item.model && (
                          <Typography variant="caption" color="text.secondary" display="block">
                            {item.model}
                          </Typography>
                        )}
                      </Box>
                      <StockBadge inStock={item.in_stock} quantity={item.quantity} />
                    </Stack>
                    <Stack direction="row" justifyContent="space-between" mt={1.5}>
                      <Typography variant="body2" fontWeight={600}>
                        ₹{item.unit_price}/{item.unit}
                      </Typography>
                      <Typography variant="body2">
                        {item.quantity} {item.unit}
                      </Typography>
                    </Stack>
                    <Box mt={1}>
                      <StockFreshnessChip lastUpdated={item.last_updated} />
                    </Box>
                  </CardContent>
                  <CardActions sx={{ justifyContent: "flex-end", px: 1.5, pb: 1.5 }}>
                    <Tooltip title={item.in_stock ? "Mark out of stock" : "Mark in stock"}>
                      <IconButton
                        size="small"
                        onClick={() => toggleStock(item)}
                        aria-label={item.in_stock ? "Mark out of stock" : "Mark in stock"}
                      >
                        {item.in_stock ? (
                          <ToggleOnRoundedIcon color="success" />
                        ) : (
                          <ToggleOffRoundedIcon color="disabled" />
                        )}
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="Edit">
                      <IconButton
                        size="small"
                        onClick={() => navigate(`/inventory/edit/${item.id}`)}
                        aria-label="Edit product"
                      >
                        <EditRoundedIcon />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="Delete">
                      <IconButton
                        size="small"
                        color="error"
                        onClick={() => setDeleteTarget(item)}
                        aria-label="Delete product"
                      >
                        <DeleteRoundedIcon />
                      </IconButton>
                    </Tooltip>
                  </CardActions>
                </Card>
              ))}
            </Stack>
          )}
          {!isMobile && (
            <TableContainer
              component={Paper}
              variant="outlined"
              sx={{ borderRadius: 2, overflow: "hidden" }}
            >
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Product</TableCell>
                <TableCell>Category</TableCell>
                <TableCell align="right">Price</TableCell>
                <TableCell align="right">Qty</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Freshness</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filtered.map((item) => (
                <TableRow key={item.id} hover>
                  <TableCell>
                    <Stack direction="row" spacing={1} alignItems="center">
                      {item.image_url && (
                        <Box
                          component="img"
                          src={item.image_url}
                          alt=""
                          sx={{ width: 36, height: 36, objectFit: "cover", borderRadius: 1 }}
                        />
                      )}
                      <Typography variant="body2" fontWeight={600}>
                        {item.product_name}
                      </Typography>
                    </Stack>
                    {item.brand && (
                      <Typography variant="caption" color="text.secondary">
                        {item.brand}
                      </Typography>
                    )}
                    {item.sku && (
                      <Typography variant="caption" color="text.secondary" sx={{ display: "block" }}>
                        SKU {item.sku}
                      </Typography>
                    )}
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2">{item.category}</Typography>
                  </TableCell>
                  <TableCell align="right">
                    <Typography variant="body2" fontWeight={500}>
                      ₹{item.unit_price}/{item.unit}
                    </Typography>
                  </TableCell>
                  <TableCell align="right">
                    <Typography variant="body2">
                      {item.quantity} {item.unit}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <StockBadge inStock={item.in_stock} quantity={item.quantity} />
                  </TableCell>
                  <TableCell>
                    <StockFreshnessChip lastUpdated={item.last_updated} />
                  </TableCell>
                  <TableCell align="right">
                    <Stack direction="row" spacing={0.5} justifyContent="flex-end">
                      <Tooltip title={item.in_stock ? "Mark out of stock" : "Mark in stock"}>
                        <IconButton size="small" onClick={() => toggleStock(item)}>
                          {item.in_stock ? (
                            <ToggleOnRoundedIcon fontSize="small" color="success" />
                          ) : (
                            <ToggleOffRoundedIcon fontSize="small" color="disabled" />
                          )}
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Edit">
                        <IconButton
                          size="small"
                          onClick={() => navigate(`/inventory/edit/${item.id}`)}
                        >
                          <EditRoundedIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Delete">
                        <IconButton size="small" color="error" onClick={() => setDeleteTarget(item)}>
                          <DeleteRoundedIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </Stack>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
            </TableContainer>
          )}
        </>
      )}

      {/* Delete confirmation */}
      <Dialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        PaperProps={{
          sx: {
            borderRadius: 2,
          },
        }}
      >
        <DialogTitle>Delete Product?</DialogTitle>
        <DialogContent>
          <Typography>
            Are you sure you want to delete <strong>{deleteTarget?.product_name}</strong>? This
            cannot be undone.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteTarget(null)}>Cancel</Button>
          <Button color="error" variant="contained" onClick={confirmDelete}>
            Delete
          </Button>
        </DialogActions>
      </Dialog>

      {/* Toast */}
      <Snackbar
        open={!!toast}
        autoHideDuration={3000}
        onClose={() => setToast(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      >
        <Alert severity={toast?.severity} onClose={() => setToast(null)}>
          {toast?.msg}
        </Alert>
      </Snackbar>
    </Box>
  );
}