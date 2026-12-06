import CloudOffRoundedIcon from "@mui/icons-material/CloudOffRounded";
import RefreshRoundedIcon from "@mui/icons-material/RefreshRounded";
import { Alert, Button, Snackbar } from "@mui/material";
import { useEffect, useState } from "react";

export default function NetworkStatus() {
  const [offline, setOffline] = useState(() => !navigator.onLine);
  const [updateAvailable, setUpdateAvailable] = useState(false);

  useEffect(() => {
    const onOnline = () => setOffline(false);
    const onOffline = () => setOffline(true);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);

    const onControllerChange = () => setUpdateAvailable(true);
    navigator.serviceWorker?.addEventListener("controllerchange", onControllerChange);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
      navigator.serviceWorker?.removeEventListener("controllerchange", onControllerChange);
    };
  }, []);

  return (
    <>
      <Snackbar open={offline} anchorOrigin={{ vertical: "top", horizontal: "center" }}>
        <Alert
          severity="warning"
          icon={<CloudOffRoundedIcon />}
          sx={{ width: "100%", maxWidth: 420 }}
        >
          You are offline. Private data may not refresh until your connection returns.
        </Alert>
      </Snackbar>
      <Snackbar open={updateAvailable} anchorOrigin={{ vertical: "bottom", horizontal: "center" }}>
        <Alert
          severity="info"
          action={
            <Button
              size="small"
              startIcon={<RefreshRoundedIcon />}
              onClick={() => window.location.reload()}
            >
              Update
            </Button>
          }
        >
          A new TradeAgent version is ready.
        </Alert>
      </Snackbar>
    </>
  );
}
