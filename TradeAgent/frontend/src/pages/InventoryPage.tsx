import {
  Box,
  Button,
  Chip,
  CircularProgress,
  Grid,
  IconButton,
  InputAdornment,
  Paper,
  Select,
  TextField,
  Typography,
  useTheme,
} from "@mui/material";
import DeleteRoundedIcon from "@mui/icons-material/DeleteRounded";
import EditRoundedIcon from "@mui/icons-material/EditRounded";
import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import useMediaQuery from "@mui/material/useMediaQuery";
import { useState, useEffect, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";

import client from "../api/client";
import { useAuth } from "../hooks/useAuth";
import type { InventoryItem } from "../types";

export default function InventoryPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));

  const [items, setItems] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [stockFilter, setStockFilter] = useState("all");
  const [editId, setEditId] = useState<string | null>(null);
  const [editingPrice, setEditingPrice] = useState("");
  const [editingStock, setEditingStock] = useState("");

  const categories = useMemo(() => [...new Set(items.map((i) => i.category).filter(Boolean))], [items]);

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      const matchSearch =
        item.product_name.toLowerCase().includes(search.toLowerCase()) ||
        item.sku.toLowerCase().includes(search.toLowerCase()) ||
        (item.brand && item.brand.toLowerCase().includes(search.toLowerCase()));
      const matchCategory = categoryFilter === "all" || item.category === categoryFilter;
      let matchStock = true;
      if (stockFilter === "in_stock") matchStock = item.stock_quantity > 0;
      else if (stockFilter === "out_of_stock") matchStock = item.stock_quantity <= 0;
      else if (stockFilter === "low_stock") matchStock = item.stock_quantity > 0 && item.stock_quantity <= 5;
      return matchSearch && matchCategory && matchStock;
    });
  }, [items, search, categoryFilter, stockFilter]);

  useEffect(() => {
    loadInventory();
  }, []);

  const loadInventory = async () => {
    try {
      const res = await client.get<InventoryItem[]>("/api/inventory", {
        params: { shop_id: user?.shop_id, search },
      });
      setItems(res.data);
    } catch (err) {
      console.error("Failed to load inventory", err);
    } finally {
      setLoading(false);
    }
  };

  const updateProduct = async (id: string) => {
    try {
      await client.put(`/api/inventory/${id}`, {
        selling_price_inr: parseFloat(editingPrice) || 0,
        stock_quantity: parseInt(editingStock, 10) || 0,
      });
      setEditId(null);
      await loadInventory();
    } catch (err) {
      alert(t("common.updateFailed") || "Update failed");
    }
  };

  const deleteProduct = async (id: string) => {
    if (!window.confirm(t("common.deleteConfirm") || "Delete this product?")) return;
    try {
      await client.delete(`/api/inventory/${id}`);
      await loadInventory();
    } catch (err) {
      alert(t("common.deleteFailed") || "Delete failed");
    }
  };

  const fmtMoney = (amount: number) => {
    const symbol = user?.currency === "INR" ? "₹" : user?.currency || "₹";
    return `${symbol}${amount.toLocaleString(undefined, { maximumFractionDigits: 0 })}`;
  };

  if (loading) {
    return (
      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "80dvh" }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box sx={{ p: { xs: 2, sm: 3 }, minHeight: "100dvh" }}>
      <Box sx={{ mb: 2, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <Typography variant="h5" fontWeight={700}>
          {t("nav.inventory")}
        </Typography>
        <Button variant="contained" startIcon={<EditRoundedIcon />} onClick={() => navigate("/inventory/add")}>
          {t("common.addProduct") || "Add Product"}
        </Button>
      </Box>

      {/* Search & Filters */}
      <Grid container spacing={2} sx={{ mb: 2 }}>
        <Grid item xs={12} sm={6}>
          <TextField
            fullWidth
            size="small"
            placeholder={t("common.search") || "Search products…"}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchRoundedIcon fontSize="small" />
                </InputAdornment>
              ),
            }}
          />
        </Grid>
        <Grid item xs={6} sm={3}>
          <Select fullWidth size="small" value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
            <option value="all">{t("common.allCategories") || "All Categories"}</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Select>
        </Grid>
        <Grid item xs={6} sm={3}>
          <Select fullWidth size="small" value={stockFilter} onChange={(e) => setStockFilter(e.target.value)}>
            <option value="all">{t("common.allStock") || "All Stock"}</option>
            <option value="in_stock">{t("stock.inStock") || "In Stock"}</option>
            <option value="out_of_stock">{t("stock.outOfStock") || "Out of Stock"}</option>
            <option value="low_stock">{t("stock.lowStock") || "Low Stock"}</option>
          </Select>
        </Grid>
      </Grid>

      {/* Products Grid */}
      {filteredItems.length === 0 ? (
        <Paper sx={{ p: 3, textAlign: "center" }}>
          <Typography variant="body2" color="text.secondary">
            {t("inventory.noProducts") || "No products found"}
          </Typography>
        </Paper>
      ) : (
        <Grid container spacing={2}>
          {filteredItems.map((item) => (
            <Grid key={item.inventory_id} item xs={12} sm={6}>
              <Paper
                variant="outlined"
                sx={{
                  p: 2,
                  display: "flex",
                  flexDirection: isMobile ? "column" : "row",
                  justifyContent: "space-between",
                  alignItems: "center",
                  position: "relative",
                }}
              >
                <Box flex={1} sx={{ mr: isMobile ? 0 : 2, mb: isMobile ? 1.5 : 0 }}>
                  <Typography variant="subtitle2" fontWeight={600} color="text.primary">
                    {item.product_name}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    SKU: {item.sku}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {item.brand} • {item.category} • {item.model}
                  </Typography>
                </Box>

                <Box sx={{ minWidth: 140, textAlign: "right" }}>
                  <Typography variant="h6" fontWeight={700}>
                    {fmtMoney(item.selling_price_inr)}
                  </Typography>
                  <Chip
                    size="small"
                    label={item.stock_quantity > 0 ? t("stock.inStock") || "In Stock" : t("stock.outOfStock") || "Out of Stock"}
                    color={item.stock_quantity > 0 ? "success" : "error"}
                    variant="outlined"
                  />
                  <Typography variant="caption" color="text.secondary">
                    {item.stock_quantity} {item.unit}
                  </Typography>
                </Box>

                <Box sx={{ position: "absolute", right: 1, top: 1, display: "flex", gap: 1 }}>
                  {editId === item.inventory_id ? (
                    <Box sx={{ display: "flex", gap: 1 }}>
                      <TextField
                        size="small"
                        value={editingPrice}
                        onChange={(e) => setEditingPrice(e.target.value)}
                        InputLabelProps={{ shrink: true }}
                        label="Price"
                        sx={{ width: 80 }}
                      />
                      <TextField
                        size="small"
                        value={editingStock}
                        onChange={(e) => setEditingStock(e.target.value)}
                        InputLabelProps={{ shrink: true }}
                        label="Stock"
                        sx={{ width: 70 }}
                      />
                      <Button
                        size="small"
                        variant="contained"
                        color="success"
                        onClick={() => updateProduct(item.inventory_id)}
                      >
                        {t("common.save")}
                      </Button>
                      <Button
                        size="small"
                        variant="outlined"
                        onClick={() => setEditId(null)}
                      >
                        {t("common.cancel")}
                      </Button>
                    </Box>
                  ) : (
                    <>
                      <IconButton size="small" onClick={() => setEditId(item.inventory_id)}>
                        <EditRoundedIcon fontSize="small" />
                      </IconButton>
                      <IconButton size="small" color="error" onClick={() => deleteProduct(item.inventory_id)}>
                        <DeleteRoundedIcon fontSize="small" />
                      </IconButton>
                    </>
                  )}
                </Box>
              </Paper>
            </Grid>
          ))}
        </Grid>
      )}
    </Box>
  );
}
