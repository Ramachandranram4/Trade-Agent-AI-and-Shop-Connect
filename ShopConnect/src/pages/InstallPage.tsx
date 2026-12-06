import AppleIcon from "@mui/icons-material/Apple";
import AndroidIcon from "@mui/icons-material/Android";
import StoreRoundedIcon from "@mui/icons-material/StoreRounded";
import DownloadRoundedIcon from "@mui/icons-material/DownloadRounded";
import {
  Alert,
  Box,
  Button,
  Divider,
  Paper,
  Stack,
  Typography,
  useMediaQuery,
} from "@mui/material";
import { useEffect, useState } from "react";
import { colors } from "../theme";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export default function InstallPage() {
  const isMobile = useMediaQuery("(max-width:600px)");
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);

  useEffect(() => {
    if (window.matchMedia("(display-mode: standalone)").matches) {
      setIsInstalled(true);
    }
  }, []);

  const [networkInfo, setNetworkInfo] = useState<{
    lan_ip: string | null;
    checked: boolean;
  }>({ lan_ip: null, checked: false });

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    setDeferredPrompt(null);
    if (choice.outcome === "accepted") {
      setIsInstalled(true);
    }
  };

  const isLocalOnly =
    window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1";
  const qrValue =
    isLocalOnly && networkInfo.lan_ip
      ? `${window.location.protocol}//${networkInfo.lan_ip}:${window.location.port}`
      : window.location.origin;

  useEffect(() => {
    if (!isLocalOnly) {
      setNetworkInfo({ lan_ip: null, checked: true });
      return;
    }
    fetch("/api/network-info")
      .then((res) => res.json())
      .then((data) => setNetworkInfo({ lan_ip: data.lan_ip, checked: true }))
      .catch(() => setNetworkInfo({ lan_ip: null, checked: true }));
  }, []);

  if (isInstalled) {
    return (
      <Box
        sx={{
          minHeight: "100dvh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: colors.background.default,
          p: 3,
        }}
      >
        <Paper
          elevation={0}
          sx={{
            maxWidth: 440,
            width: "100%",
            p: 5,
            borderRadius: 2,
            textAlign: "center",
            border: `1px solid ${colors.divider}`,
          }}
        >
          <StoreRoundedIcon sx={{ fontSize: 48, color: colors.brand.primary, mb: 2 }} />
          <Typography variant="h5" fontWeight={700} mb={1}>
            App Installed!
          </Typography>
          <Typography variant="body2" color="text.secondary">
            ShopConnect is now installed as a standalone app.
          </Typography>
        </Paper>
      </Box>
    );
  }

  const showManualFallback = isLocalOnly && networkInfo.checked && !networkInfo.lan_ip;

  return (
    <Box
      sx={{
        minHeight: "100dvh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: colors.background.default,
        p: 3,
      }}
    >
      <Paper
        elevation={0}
        sx={{
          maxWidth: 440,
          width: "100%",
          p: { xs: 3, sm: 5 },
          borderRadius: 2,
          textAlign: "center",
          border: `1px solid ${colors.divider}`,
          bgcolor: colors.background.paper,
        }}
      >
        <Stack alignItems="center" spacing={1.5} sx={{ mb: 3 }}>
          <Box
            sx={{
              width: 56,
              height: 56,
              borderRadius: 12,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              bgcolor: colors.brand.primary,
            }}
          >
            <StoreRoundedIcon sx={{ fontSize: 32, color: "#fff" }} />
          </Box>
          <Typography variant="h5" fontWeight={700}>
            Install ShopConnect
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Access all features offline and use like a native app
          </Typography>
        </Stack>

        {showManualFallback && (
          <Alert severity="warning" sx={{ mb: 3, borderRadius: 2, textAlign: "left" }}>
            Couldn't auto-detect this computer's network address. Make sure your phone is
            on the <strong>same Wi-Fi network</strong> as this computer, then open this app
            using the "Network:" address shown in the terminal running{" "}
            <code>npm run dev</code> (e.g. http://192.168.1.23:5174) and reload this page.
          </Alert>
        )}

        {isMobile ? (
          deferredPrompt ? (
            <Button
              variant="contained"
              size="large"
              fullWidth
              startIcon={<DownloadRoundedIcon />}
              onClick={handleInstallClick}
              sx={{ py: 1.4, mb: 3 }}
            >
              Install App
            </Button>
          ) : (
            <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
              Open this page in Chrome on Android or Safari on iOS to install
            </Typography>
          )
        ) : (
          <Stack alignItems="center" spacing={1.5} sx={{ mb: 3 }}>
            <Box
              sx={{
                p: 2,
                bgcolor: colors.background.default,
                borderRadius: 2,
                border: `1px solid ${colors.divider}`,
                fontFamily: "monospace",
                fontSize: "0.875rem",
                wordBreak: "break-all",
                textAlign: "center",
                maxWidth: "100%",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
            >
              {qrValue}
            </Box>
            <Typography variant="body2" color="text.secondary">
              Open on your phone and look for the install option
            </Typography>
          </Stack>
        )}

        <Divider sx={{ my: 2 }} />

        <Stack spacing={2.5} sx={{ textAlign: "left" }}>
          <Stack direction="row" spacing={1.5} alignItems="flex-start">
            <AppleIcon fontSize="small" sx={{ mt: 0.3 }} />
            <Box>
              <Typography fontWeight={600} variant="body2">
                iPhone / iPad
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Tap the Share button, then "Add to Home Screen". The app will appear on
                your home screen with a store icon.
              </Typography>
            </Box>
          </Stack>
          <Stack direction="row" spacing={1.5} alignItems="flex-start">
            <AndroidIcon fontSize="small" sx={{ mt: 0.3 }} />
            <Box>
              <Typography fontWeight={600} variant="body2">
                Android
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Open this page in Chrome, tap the install button or the + icon in the address bar.
              </Typography>
            </Box>
          </Stack>
        </Stack>
      </Paper>
    </Box>
  );
}