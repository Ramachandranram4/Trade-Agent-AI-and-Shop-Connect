import EmailRoundedIcon from "@mui/icons-material/EmailRounded";
import StoreRoundedIcon from "@mui/icons-material/StoreRounded";
import {
  Alert,
  Box,
  Button,
  Checkbox,
  FormControlLabel,
  InputAdornment,
  Link,
  Paper,
  Stack,
  Step,
  StepLabel,
  Stepper,
  TextField,
  Typography,
} from "@mui/material";
import { useState } from "react";
import { EmailSendRateLimitError, useAuth } from "../hooks/useAuth";
import { colors, shadows } from "../theme";

const STEPS = ["Account", "Shop Details", "Location & Delivery"];

interface FormData {
  email: string;
  password: string;
  confirmPassword: string;
  shop_name: string;
  owner_name: string;
  gstin: string;
  phone: string;
  whatsapp: string;
  address: string;
  city: string;
  delivery_available: boolean;
  delivery_radius_km: string;
  min_order_amount: string;
}

const INITIAL: FormData = {
  email: "",
  password: "",
  confirmPassword: "",
  shop_name: "",
  owner_name: "",
  gstin: "",
  phone: "",
  whatsapp: "",
  address: "",
  city: "Bangalore",
  delivery_available: false,
  delivery_radius_km: "",
  min_order_amount: "",
};

export default function RegisterPage() {
  const { registerWithShop } = useAuth();
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<FormData>(INITIAL);
  const [error, setError] = useState<string | null>(null);
  const [emailRateLimited, setEmailRateLimited] = useState(false);
  const [loading, setLoading] = useState(false);
  const [awaitingConfirmation, setAwaitingConfirmation] = useState(false);

  const set = (field: keyof FormData) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({
      ...f,
      [field]: e.target.type === "checkbox" ? e.target.checked : e.target.value,
    }));

  const validateStep = (): string | null => {
    if (step === 0) {
      if (!form.email) return "Email is required";
      if (form.password.length < 6) return "Password must be at least 6 characters";
      if (form.password !== form.confirmPassword) return "Passwords do not match";
    }
    if (step === 1) {
      if (!form.shop_name.trim()) return "Shop name is required";
      if (!form.owner_name.trim()) return "Owner name is required";
      if (!form.phone.trim()) return "Phone number is required";
    }
    if (step === 2) {
      if (!form.address.trim()) return "Address is required";
    }
    return null;
  };

  const handleNext = () => {
    const err = validateStep();
    if (err) {
      setEmailRateLimited(false);
      setError(err);
      return;
    }
    setError(null);
    setEmailRateLimited(false);
    setStep((s) => s + 1);
  };

  const goBack = () => {
    setError(null);
    setEmailRateLimited(false);
    setStep((s) => Math.max(0, s - 1));
  };

  const handleSubmit = async () => {
    const err = validateStep();
    if (err) {
      setEmailRateLimited(false);
      setError(err);
      return;
    }
    setError(null);
    setEmailRateLimited(false);
    setLoading(true);

    const shopData = {
      shop_name: form.shop_name.trim(),
      owner_name: form.owner_name.trim(),
      gstin: form.gstin.trim() || null,
      phone: form.phone.trim(),
      whatsapp: form.whatsapp.trim() || null,
      address: form.address.trim(),
      city: form.city.trim() || "Bangalore",
      delivery_available: form.delivery_available,
      delivery_radius_km: form.delivery_radius_km ? parseInt(form.delivery_radius_km) : null,
      min_order_amount: form.min_order_amount ? parseFloat(form.min_order_amount) : null,
    };

    try {
      const { needsEmailConfirmation } = await registerWithShop(
        form.email,
        form.password,
        shopData
      );

      if (needsEmailConfirmation) {
        setAwaitingConfirmation(true);
      }
    } catch (err: unknown) {
      setEmailRateLimited(err instanceof EmailSendRateLimitError);
      setError(err instanceof Error ? err.message : "Registration failed");
    } finally {
      setLoading(false);
    }
  };

  const pageBg = colors.background.default;

  if (awaitingConfirmation) {
    return (
      <Box
        sx={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          bgcolor: pageBg,
          p: 2,
        }}
      >
        <Paper
          variant="outlined"
          sx={{
            p: { xs: 3, sm: 4 },
            width: "100%",
            maxWidth: 440,
            textAlign: "center",
            borderRadius: 2,
            border: `1px solid ${colors.divider}`,
          }}
        >
          <EmailRoundedIcon sx={{ fontSize: 56, color: colors.brand.primary, mb: 2 }} />
          <Typography variant="h5" fontWeight={700} mb={1}>
            Check your email
          </Typography>
          <Typography color="text.secondary" mb={3}>
            We sent a confirmation link to <strong>{form.email}</strong>. Click it to activate
            your account — your shop profile will be created automatically.
          </Typography>
          <Alert severity="info" sx={{ textAlign: "left", mb: 3, borderRadius: 2 }}>
            <strong>Using the same browser?</strong> The link will sign you in automatically.
            <br />
            <strong>Different device?</strong> Sign in manually after confirming.
          </Alert>
          <Typography variant="body2" color="text.secondary">
            Already confirmed?{" "}
            <Link href="/login" underline="hover">
              Sign in
            </Link>
          </Typography>
        </Paper>
      </Box>
    );
  }

  return (
    <Box
      sx={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        bgcolor: pageBg,
        p: 2,
      }}
    >
      <Paper
        variant="outlined"
        sx={{
          p: { xs: 3, sm: 4 },
          width: "100%",
          maxWidth: 480,
          borderRadius: 2,
          border: `1px solid ${colors.divider}`,
          boxShadow: shadows.card,
        }}
      >
        <Stack alignItems="center" spacing={1.5} mb={3}>
          <Box
            sx={{
              width: 56,
              height: 56,
              borderRadius: 2,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              bgcolor: colors.brand.primary,
            }}
          >
            <StoreRoundedIcon sx={{ fontSize: 32, color: "#fff" }} />
          </Box>
          <Typography variant="h5" fontWeight={700}>
            Register Your Shop
          </Typography>
        </Stack>

        <Stepper activeStep={step} sx={{ mb: 3 }}>
          {STEPS.map((label) => (
            <Step key={label}>
              <StepLabel>{label}</StepLabel>
            </Step>
          ))}
        </Stepper>

        {error && (
          <Alert severity={emailRateLimited ? "warning" : "error"} sx={{ mb: 2, borderRadius: 2 }}>
            {error}
          </Alert>
        )}

        {step === 0 && (
          <Stack spacing={2}>
            <TextField
              label="Email"
              type="email"
              value={form.email}
              onChange={set("email")}
              fullWidth
              required
              autoComplete="email"
            />
            <TextField
              label="Password"
              type="password"
              value={form.password}
              onChange={set("password")}
              fullWidth
              required
              helperText="Minimum 6 characters"
              autoComplete="new-password"
            />
            <TextField
              label="Confirm Password"
              type="password"
              value={form.confirmPassword}
              onChange={set("confirmPassword")}
              fullWidth
              required
              autoComplete="new-password"
            />
          </Stack>
        )}

        {step === 1 && (
          <Stack spacing={2}>
            <TextField
              label="Shop Name"
              value={form.shop_name}
              onChange={set("shop_name")}
              fullWidth
              required
              placeholder="e.g. Sri Vinayaka Electricals"
            />
            <TextField
              label="Owner Name"
              value={form.owner_name}
              onChange={set("owner_name")}
              fullWidth
              required
            />
            <TextField
              label="Phone Number"
              value={form.phone}
              onChange={set("phone")}
              fullWidth
              required
              placeholder="+91 98765 43210"
            />
            <TextField
              label="WhatsApp Number (optional)"
              value={form.whatsapp}
              onChange={set("whatsapp")}
              fullWidth
              placeholder="If different from phone"
            />
            <TextField
              label="GSTIN (optional)"
              value={form.gstin}
              onChange={set("gstin")}
              fullWidth
              inputProps={{ maxLength: 15, style: { textTransform: "uppercase" } }}
              helperText="15-character GST Identification Number"
            />
          </Stack>
        )}

        {step === 2 && (
          <Stack spacing={2}>
            <TextField
              label="Shop Address"
              value={form.address}
              onChange={set("address")}
              fullWidth
              required
              multiline
              rows={2}
              placeholder="Street, Area, Landmark"
              helperText="Be specific so electricians can find your shop"
            />
            <TextField
              label="City"
              value={form.city}
              onChange={set("city")}
              fullWidth
              required
            />
            <FormControlLabel
              control={
                <Checkbox checked={form.delivery_available} onChange={set("delivery_available")} />
              }
              label="We offer delivery"
            />
            {form.delivery_available && (
              <Stack direction="row" spacing={2}>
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
                  helperText="km radius for delivery"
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
          </Stack>
        )}

        <Stack direction="row" spacing={2} mt={3}>
          {step > 0 && (
            <Button variant="outlined" onClick={goBack} disabled={loading}>
              Back
            </Button>
          )}
          {step < STEPS.length - 1 ? (
            <Button variant="contained" onClick={handleNext} fullWidth>
              Next
            </Button>
          ) : (
            <Button variant="contained" onClick={handleSubmit} fullWidth disabled={loading}>
              {loading ? "Registering…" : "Register Shop"}
            </Button>
          )}
        </Stack>

        <Typography variant="body2" align="center" mt={2}>
          Already registered?{" "}
          <Link href="/login" underline="hover">
            Sign in
          </Link>
        </Typography>
      </Paper>
    </Box>
  );
}