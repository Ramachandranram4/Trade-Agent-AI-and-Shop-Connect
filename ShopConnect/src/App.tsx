import { Box, CircularProgress, CssBaseline, ThemeProvider } from "@mui/material";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { lazy, Suspense } from "react";
import { Navigate, Route, BrowserRouter as Router, Routes } from "react-router-dom";
import { AuthProvider, useAuth } from "./hooks/useAuth";
import { ShopProvider, useShop } from "./hooks/useShop";
import Layout from "./components/Layout";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import DashboardPage from "./pages/DashboardPage";
import InventoryPage from "./pages/InventoryPage";
import AddEditProductPage from "./pages/AddEditProductPage";
import ProfilePage from "./pages/ProfilePage";
import OrdersPage from "./pages/OrdersPage";
import InstallPage from "./pages/InstallPage";
import NetworkStatus from "./components/NetworkStatus";
import "./index.css";
import { lightTheme } from "./theme";

const BulkInventoryUploadPage = lazy(() => import("./pages/BulkInventoryUploadPage"));

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false } },
});

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, isLoading: authLoading } = useAuth();
  if (authLoading) return null;
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

// Guard that also checks shop profile exists.
// If a user confirmed email on a different device, sessionStorage is empty
// and finalizePendingShop won't run — they land here with no shop row.
// Redirect them to /register so they can complete shop setup.
function ShopGuard({ children }: { children: React.ReactNode }) {
  const { shop, isLoading } = useShop();
  if (isLoading) return null;
  if (!shop) return <Navigate to="/register" replace />;
  return <>{children}</>;
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/install" element={<InstallPage />} />
      <Route
        element={
          <ProtectedRoute>
            <ShopProvider>
              <ShopGuard>
                <Layout />
              </ShopGuard>
            </ShopProvider>
          </ProtectedRoute>
        }
      >
        <Route path="/" element={<DashboardPage />} />
        <Route path="/inventory" element={<InventoryPage />} />
        <Route
          path="/inventory/bulk-upload"
          element={
            <Suspense
              fallback={
                <Box sx={{ display: "grid", placeItems: "center", minHeight: 160 }}>
                  <CircularProgress size={28} />
                </Box>
              }
            >
              <BulkInventoryUploadPage />
            </Suspense>
          }
        />
        <Route path="/inventory/add" element={<AddEditProductPage />} />
        <Route path="/inventory/edit/:id" element={<AddEditProductPage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/orders" element={<OrdersPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider theme={lightTheme}>
        <CssBaseline />
        <AuthProvider>
          <Router>
            <AppRoutes />
            <NetworkStatus />
          </Router>
        </AuthProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}