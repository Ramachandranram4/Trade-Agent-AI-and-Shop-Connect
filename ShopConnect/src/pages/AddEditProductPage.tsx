import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";
import CloudUploadRoundedIcon from "@mui/icons-material/CloudUploadRounded";
import {
  Alert,
  Box,
  Button,
  FormControl,
  IconButton,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { supabase } from "../lib/supabase";
import { useAuth } from "../hooks/useAuth";
import { CATEGORIES, UNITS } from "../types";
import type { InventoryItem } from "../types";

interface FormData {
  product_name: string;
  sku: string;
  brand: string;
  category: string;
  unit: string;
  unit_price: string;
  quantity: string;
}

const EMPTY: FormData = {
  product_name: "",
  sku: "",
  brand: "",
  category: "Other",
  unit: "piece",
  unit_price: "",
  quantity: "",
};

export default function AddEditProductPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { id } = useParams<{ id?: string }>();
  const isEdit = !!id;

  const [form, setForm] = useState<FormData>(EMPTY);
  const [loading, setLoading] = useState(false);
  const [fetchLoading, setFetchLoading] = useState(isEdit);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ msg: string; severity: "success" | "error" } | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>("");
  const [existingImageUrl, setExistingImageUrl] = useState<string>("");

  useEffect(() => {
    if (!isEdit) return;
    supabase
      .from("shop_inventory")
      .select("*")
      .eq("id", id)
      .single()
      .then(({ data, error }) => {
        if (error || !data) {
          setError("Product not found");
        } else {
          const item = data as InventoryItem;
          setForm({
            product_name: item.product_name,
            sku: item.sku ?? "",
            brand: item.brand ?? "",
            category: item.category,
            unit: item.unit,
            unit_price: String(item.unit_price),
            quantity: String(item.quantity),
          });
          setExistingImageUrl((item as InventoryItem & { image_url?: string }).image_url ?? "");
        }
        setFetchLoading(false);
      });
  }, [id, isEdit]);

  const set = (field: keyof FormData) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [field]: e.target.value }));

  const handleImageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    setError(null);
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Only JPEG, PNG, or WebP product images are allowed");
      event.target.value = "";
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("Product image must be 5 MB or smaller");
      event.target.value = "";
      return;
    }
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const validate = (): string | null => {
    if (!form.product_name.trim()) return "Product name is required";
    if (!form.unit_price || parseFloat(form.unit_price) <= 0) return "Enter a valid price";
    if (!form.quantity || parseInt(form.quantity) < 0) return "Enter a valid quantity";
    return null;
  };

  const handleSave = async () => {
    const err = validate();
    if (err) {
      setError(err);
      return;
    }
    setError(null);
    setLoading(true);

    let imageUrl = existingImageUrl;
    if (imageFile) {
      const extension = imageFile.name.split(".").pop()?.toLowerCase() || "jpg";
      const objectPath = `${user!.id}/${crypto.randomUUID()}.${extension}`;
      const { error: uploadError } = await supabase.storage
        .from("product-images")
        .upload(objectPath, imageFile, {
          cacheControl: "3600",
          upsert: false,
          contentType: imageFile.type,
        });
      if (uploadError) {
        setToast({ msg: `Image upload failed: ${uploadError.message}`, severity: "error" });
        setLoading(false);
        return;
      }
      const { data: publicUrl } = supabase.storage
        .from("product-images")
        .getPublicUrl(objectPath);
      imageUrl = publicUrl.publicUrl;
    }

    const payload = {
      shop_id: user!.id,
      product_name: form.product_name.trim(),
      sku: form.sku.trim() || null,
      brand: form.brand.trim() || null,
      category: form.category,
      unit: form.unit,
      unit_price: parseFloat(form.unit_price),
      quantity: parseInt(form.quantity),
      in_stock: parseInt(form.quantity) > 0,
      image_url: imageUrl || null,
      last_updated: new Date().toISOString(),
    };

    const { error: dbError } = isEdit
      ? await supabase.from("shop_inventory").update(payload).eq("id", id)
      : await supabase.from("shop_inventory").insert(payload);

    if (dbError) {
      setToast({ msg: dbError.message, severity: "error" });
      setLoading(false);
    } else {
      setToast({ msg: "Product saved successfully", severity: "success" });
      setTimeout(() => navigate("/inventory"), 1000);
    }
  };

  if (fetchLoading) return <Typography p={3}>Loading…</Typography>;

  return (
    <Box>
      {/* Header */}
      <Stack direction="row" alignItems="center" spacing={1} mb={3}>
        <IconButton onClick={() => navigate("/inventory")} size="large">
          <ArrowBackRoundedIcon />
        </IconButton>
        <Typography variant="h5" fontWeight={700}>
          {isEdit ? "Edit Product" : "Add Product"}
        </Typography>
      </Stack>

      {/* Form */}
      <Paper
        variant="outlined"
        sx={{
          p: { xs: 2, sm: 3 },
          maxWidth: 560,
          borderRadius: 2,
        }}
      >
        {error && (
          <Alert severity="error" sx={{ mb: 2, borderRadius: 2 }}>
            {error}
          </Alert>
        )}

        {toast && (
          <Alert severity={toast.severity} sx={{ mb: 2, borderRadius: 2 }}>
            {toast.msg}
          </Alert>
        )}

        <Stack spacing={2.5}>
          <Box>
            <Typography variant="subtitle2" fontWeight={600} mb={1}>Product Image</Typography>
            {(imagePreview || existingImageUrl) && (
              <Box
                component="img"
                src={imagePreview || existingImageUrl}
                alt="Product preview"
                sx={{ width: "100%", maxHeight: 220, objectFit: "contain", borderRadius: 2, mb: 1, bgcolor: "grey.100" }}
              />
            )}
            <Button component="label" variant="outlined" startIcon={<CloudUploadRoundedIcon />} fullWidth>
              {imagePreview || existingImageUrl ? "Change Image" : "Upload Product Image"}
              <input hidden type="file" accept="image/jpeg,image/png,image/webp" onChange={handleImageChange} />
            </Button>
            <Typography variant="caption" color="text.secondary">
              JPEG, PNG or WebP · Maximum 5 MB
            </Typography>
          </Box>

          <TextField
            label="Product Name"
            value={form.product_name}
            onChange={set("product_name")}
            fullWidth
            required
            placeholder="e.g. Finolex 2.5mm copper wire"
            helperText="Be descriptive — include size, spec, and type so electricians can find your product"
          />

          <TextField
            label="SKU (optional)"
            value={form.sku}
            onChange={set("sku")}
            fullWidth
            placeholder="e.g. FLX-CU-2.5"
            helperText="Use the exact manufacturer or shop SKU for accurate matching"
          />

          <TextField
            label="Brand (optional)"
            value={form.brand}
            onChange={set("brand")}
            fullWidth
            placeholder="e.g. Finolex, Havells, Schneider"
          />

          <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
            <FormControl fullWidth required>
              <InputLabel>Category</InputLabel>
              <Select
                value={form.category}
                label="Category"
                onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
              >
                {CATEGORIES.map((c) => (
                  <MenuItem key={c} value={c}>
                    {c}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <FormControl fullWidth required>
              <InputLabel>Unit</InputLabel>
              <Select
                value={form.unit}
                label="Unit"
                onChange={(e) => setForm((f) => ({ ...f, unit: e.target.value }))}
              >
                {UNITS.map((u) => (
                  <MenuItem key={u} value={u}>
                    {u}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Stack>

          <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
            <TextField
              label="Price (₹)"
              value={form.unit_price}
              onChange={set("unit_price")}
              type="number"
              required
              fullWidth
              InputProps={{
                startAdornment: (
                  <InputLabel sx={{ pointerEvents: "none" }}>₹</InputLabel>
                ),
              }}
              helperText="Price per unit"
            />
            <TextField
              label="Quantity Available"
              value={form.quantity}
              onChange={set("quantity")}
              type="number"
              required
              fullWidth
              helperText="Number of units in stock"
            />
          </Stack>

          <Typography variant="caption" color="text.secondary">
            💡 Products not updated in 14 days are hidden from electrician searches.
          </Typography>

          <Stack direction="row" spacing={2} justifyContent="flex-end">
            <Button variant="outlined" onClick={() => navigate("/inventory")} disabled={loading}>
              Cancel
            </Button>
            <Button
              variant="contained"
              onClick={handleSave}
              disabled={loading}
              sx={{ minWidth: { xs: "auto", sm: 120 } }}
            >
              {loading ? "Saving…" : isEdit ? "Save Changes" : "Add Product"}
            </Button>
          </Stack>
        </Stack>
      </Paper>
    </Box>
  );
}