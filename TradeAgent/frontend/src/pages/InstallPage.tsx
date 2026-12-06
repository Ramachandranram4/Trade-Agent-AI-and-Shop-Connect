import AppleIcon from "@mui/icons-material/Apple";
import AndroidIcon from "@mui/icons-material/Android";
import BoltRoundedIcon from "@mui/icons-material/BoltRounded";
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
  useTheme,
} from "@mui/material";
import { QRCodeSVG } from "qrcode.react";
import { useEffect, useState } from "react";
import client from "../api/client";
import { colors, gradients, shadows } from "../theme";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export default function InstallPage() {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);

  // Check if already installed (standalone mode)
  useEffect(() => {
    if (window.matchMedia("(display-mode: standalone)").matches) {
      setIsInstalled(true);
    }
  }, []);

  const isLocalOnly =
    window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1";
  const [lanIp, setLanIp] = useState<string | null>(null);
  const [lanIpChecked, setLanIpChecked] = useState(false);

  useEffect(() => {
    if (!isLocalOnly) {
      setLanIpChecked(true);
      return;
    }
    client
      .get<{ lan_ip: string | null }>("/api/network-info")
      .then((res) => setLanIp(res.data.lan_ip))
      .catch(() => setLanIp(null))
      .finally(() => setLanIpChecked(true));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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

  const qrValue =
    isLocalOnly && lanIp
      ? `${window.location.protocol}//${lanIp}:${window.location.port}`
      : window.location.origin;
  const showManualFallback = isLocalOnly && lanIpChecked && !lanIp;

  if (isInstalled) {
    return (
      <Box
        sx={{
          minHeight: "100dvh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: gradients.background,
          p: 3,
        }}
      >
        <Paper
          elevation={0}
          sx={{
            maxWidth: 440,
            width: "100%",
            p: 5,
            borderRadius: 4,
            textAlign: "center",
            border: `1px solid ${colors.border}`,
          }}
        >
          <BoltRoundedIcon sx={{ fontSize: 48, color: colors.brand.primary, mb: 2 }} />
          <Typography variant="h5" fontWeight={700} mb={1}>
            App Installed!
          </Typography>
          <Typography variant="body2" color="text.secondary">
            TradeAgent AI is now installed as a standalone app. Tap the install button again
            to reinstall.
          </Typography>
        </Paper>
      </Box>
    );
  }

  return (
    <Box
      sx={{
        minHeight: "100dvh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: gradients.background,
        p: 3,
      }}
    >
      <Paper
        elevation={0}
        sx={{
          maxWidth: 440,
          width: "100%",
          p: { xs: 3, sm: 5 },
          borderRadius: 4,
          textAlign: "center",
          border: `1px solid ${colors.border}`,
          bgcolor: "background.paper",
        }}
      >
        <Stack alignItems="center" spacing={1.5} sx={{ mb: 3 }}>
          <Box
            sx={{
              width: 56,
              height: 56,
              borderRadius: "16px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              background: gradients.brand,
              boxShadow: shadows.button,
            }}
          >
            <BoltRoundedIcon sx={{ color: "#fff", fontSize: 32 }} />
          </Box>
          <Typography variant="h5" fontWeight={700}>
            Install TradeAgent AI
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
            <code>npm run dev</code> (e.g. http://192.168.1.23:5173) and reload this page.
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
                bgcolor: "background.default",
                borderRadius: 2,
                border: `1px solid ${colors.border}`,
              }}
            >
              <QRCodeSVG value={qrValue} size={180} />
            </Box>
            <Typography variant="body2" color="text.secondary">
              Scan with your phone to install
            </Typography>
            <Typography variant="caption" color="text.disabled" sx={{ maxWidth: 280 }}>
              {qrValue}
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
                your home screen with a lightning bolt icon.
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