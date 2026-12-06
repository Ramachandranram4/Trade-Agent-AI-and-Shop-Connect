import MyLocationRoundedIcon from "@mui/icons-material/MyLocationRounded";
import {
  Alert,
  Box,
  Button,
  Checkbox,
  FormControlLabel,
  InputAdornment,
  Paper,
  Skeleton,
  Snackbar,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { geocodeAddress } from "../lib/geocode";
import { useAuth } from "../hooks/useAuth";
import { useShop } from "../hooks/useShop";
import { colors } from "../theme";

export default function ProfilePage() {
  const { user } = useAuth();
  const { shop, isLoading, refetch } = useShop();

  const [form, setForm] = useState({
    shop_name: "",
    owner_name: "",
    gstin: "",
    phone: "",
    whatsapp: "",
    address: "",
    city: "",
    delivery_available: false,
    delivery_radius_km: "",
    min_order_amount: "",
  });
  const [loading, setLoading] = useState(false);
  const [geocoding, setGeocoding] = useState(false);
  const [coordsStatus, setCoordsStatus] = useState<"ok" | "failed" | "pending" | null>(null);
  const [toast, setToast] = useState<{ msg: string; severity: "success" | "error" } | null>(null);

  useEffect(() => {
    if (shop) {
      setForm({
        shop_name: shop.shop_name,
        owner_name: shop.owner_name,
        gstin: shop.gstin ?? "",
        phone: shop.phone,
        whatsapp: shop.whatsapp ?? "",
        address: shop.address,
        city: shop.city,
        delivery_available: shop.delivery_available,
        delivery_radius_km: shop.delivery_radius_km ? String(shop.delivery_radius_km) : "",
        min_order_amount: shop.min_order_amount ? String(shop.min_order_amount) : "",
      });
      setCoordsStatus(shop.lat ? "ok" : "pending");
    }
  }, [shop]);

  const set = (field: string) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm((f) => ({
      ...f,
      [field]: e.target.type === "checkbox" ? e.target.checked : e.target.value,
    }));
    if (field === "address" || field === "city") setCoordsStatus("pending");
  };

  const handleSave = async () => {
    if (!user) return;
    setLoading(true);

    let lat: number | null = shop?.lat ?? null;
    let lng: number | null = shop?.lng ?? null;

    if (coordsStatus === "pending" || !lat) {
      setGeocoding(true);
      const coords = await geocodeAddress(form.address.trim(), form.city.trim());
      setGeocoding(false);
      if (coords) {
        lat = coords.lat;
        lng = coords.lng;
        setCoordsStatus("ok");
      } else {
        setCoordsStatus("failed");
      }
    }

    const { error } = await supabase
      .from("shops")
      .update({
        shop_name: form.shop_name.trim(),
        owner_name: form.owner_name.trim(),
        gstin: form.gstin.trim() || null,
        phone: form.phone.trim(),
        whatsapp: form.whatsapp.trim() || null,
        address: form.address.trim(),
        city: form.city.trim(),
        delivery_available: form.delivery_available,
        delivery_radius_km: form.delivery_radius_km ? parseInt(form.delivery_radius_km) : null,
        min_order_amount: form.min_order_amount ? parseFloat(form.min_order_amount) : null,
        lat,
        lng,
      })
      .eq("id", user.id);

    if (error) {
      setToast({ msg: error.message, severity: "error" });
    } else {
      refetch();
      if (coordsStatus === "failed") {
        setToast({
          msg: "Profile saved, but shop location could not be resolved. Electricians may not see your shop in distance search. Try a more specific address.",
          severity: "error",
        });
      } else {
        setToast({ msg: "Profile updated successfully", severity: "success" });
      }
    }
    setLoading(false);
  };

  if (isLoading) {
    return (
      <Stack spacing={2}>
        <Skeleton variant="rounded" height={60} />
        <Skeleton variant="rounded" height={300} />
      </Stack>
    );
  }

  const isBusy = loading || geocoding;
  const saveLabel = geocoding ? "Locating shop…" : loading ? "Saving…" : "Save Profile";

  return (
    <Box>
      <Typography variant="h4" fontWeight={700} mb={3}>
        Shop Profile
      </Typography>

      <Paper
        variant="outlined"
        sx={{
          p: { xs: 2, sm: 3 },
          maxWidth: 560,
          borderRadius: 2,
        }}
      >
        <Stack spacing={2.5}>
          <TextField
            label="Shop Name"
            value={form.shop_name}
            onChange={set("shop_name")}
            fullWidth
            required
            placeholder="Your electrical shop name"
          />

          <TextField
            label="Owner Name"
            value={form.owner_name}
            onChange={set("owner_name")}
            fullWidth
            required
            placeholder="Your full name"
          />

          <TextField
            label="GSTIN"
            value={form.gstin}
            onChange={set("gstin")}
            fullWidth
            inputProps={{ maxLength: 15, style: { textTransform: "uppercase" } }}
            placeholder="15-digit GSTIN (optional)"
          />

          <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
            <TextField
              label="Phone"
              value={form.phone}
              onChange={set("phone")}
              fullWidth
              required
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start" sx={{ color: "text.secondary" }}>
                    📱
                  </InputAdornment>
                ),
              }}
            />
            <TextField
              label="WhatsApp"
              value={form.whatsapp}
              onChange={set("whatsapp")}
              fullWidth
              placeholder="If different from phone"
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start" sx={{ color: "text.secondary" }}>
                    💬
                  </InputAdornment>
                ),
              }}
            />
          </Stack>

          {/* Address fields */}
          <TextField
            label="Address"
            value={form.address}
            onChange={set("address")}
            fullWidth
            required
            multiline
            rows={2}
            placeholder="Street address, area, landmark"
            helperText="Be specific — include street name and area so your shop can be found by electricians"
            InputProps={{
              endAdornment: (
                <Tooltip
                  title={
                    coordsStatus === "ok"
                      ? "Shop location resolved ✓"
                      : coordsStatus === "failed"
                      ? "Location not resolved — try a more specific address"
                      : "Location will be resolved when you save"
                  }
                >
                  <MyLocationRoundedIcon
                    fontSize="small"
                    sx={{
                      mr: 1,
                      color:
                        coordsStatus === "ok"
                          ? colors.status.success
                          : coordsStatus === "failed"
                          ? colors.status.danger
                          : "text.disabled",
                    }}
                  />
                </Tooltip>
              ),
            }}
          />

          <TextField
            label="City"
            value={form.city}
            onChange={set("city")}
            fullWidth
            required
            placeholder="e.g. Bangalore"
          />

          {coordsStatus === "failed" && (
            <Alert severity="warning" sx={{ borderRadius: 2 }}>
              Could not resolve your shop's location from the address. Electricians won't see your
              shop in distance-based search until location is resolved. Try adding a more specific
              address (street name + area + city).
            </Alert>
          )}

          <FormControlLabel
            control={
              <Checkbox
                checked={form.delivery_available}
                onChange={set("delivery_available")}
                color="primary"
              />
            }
            label="We offer delivery to customers"
          />

          {form.delivery_available && (
            <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
              <TextField
                label="Delivery Radius"
                value={form.delivery_radius_km}
                onChange={set("delivery_radius_km")}
                type="number"
                fullWidth
                InputProps={{
                  endAdornment: (
                    <InputAdornment position="end">km</InputAdornment>
                  ),
                }}
                helperText="Maximum distance you deliver to"
              />
              <TextField
                label="Minimum Order"
                value={form.min_order_amount}
                onChange={set("min_order_amount")}
                type="number"
                fullWidth
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">₹</InputAdornment>
                  ),
                }}
                helperText="Minimum order amount"
              />
            </Stack>
          )}

          <Button
            variant="contained"
            onClick={handleSave}
            disabled={isBusy}
            sx={{ alignSelf: "flex-end", mt: 1 }}
          >
            {saveLabel}
          </Button>
        </Stack>
      </Paper>

      <Snackbar
        open={!!toast}
        autoHideDuration={5000}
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