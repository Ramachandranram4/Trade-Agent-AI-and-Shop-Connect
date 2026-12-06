import AddRoundedIcon from "@mui/icons-material/AddRounded";
import CloudUploadRoundedIcon from "@mui/icons-material/CloudUploadRounded";
import DashboardRoundedIcon from "@mui/icons-material/DashboardRounded";
import DownloadRoundedIcon from "@mui/icons-material/DownloadRounded";
import InventoryRoundedIcon from "@mui/icons-material/InventoryRounded";
import MenuRoundedIcon from "@mui/icons-material/MenuRounded";
import LogoutRoundedIcon from "@mui/icons-material/LogoutRounded";
import ReceiptLongRoundedIcon from "@mui/icons-material/ReceiptLongRounded";
import StoreRoundedIcon from "@mui/icons-material/StoreRounded";
import {
  AppBar,
  Avatar,
  Box,
  Divider,
  Drawer,
  IconButton,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  BottomNavigation,
  BottomNavigationAction,
  Paper,
  SwipeableDrawer,
  Toolbar,
  Tooltip,
  Typography,
  useMediaQuery,
  useTheme,
} from "@mui/material";
import { useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { useShop } from "../hooks/useShop";
import { colors } from "../theme";

const DRAWER_WIDTH = 240;

const NAV = [
  { label: "Dashboard", icon: <DashboardRoundedIcon />, path: "/" },
  { label: "Inventory", icon: <InventoryRoundedIcon />, path: "/inventory" },
  { label: "Bulk Upload", icon: <CloudUploadRoundedIcon />, path: "/inventory/bulk-upload" },
  { label: "Add Product", icon: <AddRoundedIcon />, path: "/inventory/add" },
  { label: "Orders", icon: <ReceiptLongRoundedIcon />, path: "/orders" },
  { label: "Profile", icon: <StoreRoundedIcon />, path: "/profile" },
  { label: "Install", icon: <DownloadRoundedIcon />, path: "/install" },
];

const BOTTOM_NAV = [
  { label: "Dashboard", icon: <DashboardRoundedIcon />, path: "/" },
  { label: "Inventory", icon: <InventoryRoundedIcon />, path: "/inventory" },
  { label: "Upload", icon: <CloudUploadRoundedIcon />, path: "/inventory/bulk-upload" },
  { label: "Orders", icon: <ReceiptLongRoundedIcon />, path: "/orders" },
  { label: "Profile", icon: <StoreRoundedIcon />, path: "/profile" },
];

export default function Layout() {
  const { signOut } = useAuth();
  const { shop } = useShop();
  const navigate = useNavigate();
  const location = useLocation();
  const theme = useTheme();
  // Mobile-first: use xs breakpoint (600px) for mobile detection
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));
  const [drawerOpen, setDrawerOpen] = useState(false);

  const activeNavIndex =
    location.pathname === "/inventory/bulk-upload"
      ? 2
      : location.pathname.startsWith("/inventory")
        ? 1
        : BOTTOM_NAV.findIndex((n) => n.path === location.pathname);

  const drawer = (
    <Box sx={{ display: "flex", flexDirection: "column", height: "100%" }}>
      <Toolbar sx={{ gap: 1, px: 2, py: 1.5 }}>
        <StoreRoundedIcon color="primary" />
        <Typography variant="subtitle1" fontWeight={700} color="primary">
          {shop?.shop_name ?? "ShopConnect"}
        </Typography>
      </Toolbar>

      <Box sx={{ flex: 1, px: 1 }}>
        {NAV.map((item) => (
          <ListItem key={item.path} disablePadding sx={{ mb: 0.5 }}>
            <ListItemButton
              selected={location.pathname === item.path}
              onClick={() => {
                navigate(item.path);
                setDrawerOpen(false);
              }}
              sx={{
                borderRadius: 2,
                mx: 1,
                "&:hover": {
                  backgroundColor: "rgba(0, 0, 0, 0.04)",
                },
              }}
            >
              <ListItemIcon sx={{ minWidth: 36 }}>{item.icon}</ListItemIcon>
              <ListItemText
                primary={item.label}
                primaryTypographyProps={{
                  fontWeight: location.pathname === item.path ? 600 : 500,
                }}
              />
            </ListItemButton>
          </ListItem>
        ))}
      </Box>

      <Divider />

      <Box sx={{ px: 2, py: 1.5 }}>
        <ListItemButton onClick={signOut} sx={{ borderRadius: 2 }}>
          <ListItemIcon sx={{ minWidth: 36 }}>
            <LogoutRoundedIcon />
          </ListItemIcon>
          <ListItemText primary="Log out" />
        </ListItemButton>
      </Box>
    </Box>
  );

  return (
    <Box sx={{ display: "flex", minHeight: "100dvh", bgcolor: colors.background.default }}>
      {/* Desktop sidebar */}
      {!isMobile && (
        <Drawer
          variant="permanent"
          sx={{
            width: DRAWER_WIDTH,
            flexShrink: 0,
            "& .MuiDrawer-paper": {
              width: DRAWER_WIDTH,
              boxSizing: "border-box",
              borderRight: `1px solid ${colors.divider}`,
              bgcolor: colors.background.default,
            },
          }}
        >
          {drawer}
        </Drawer>
      )}

      {/* Main content */}
      <Box
        component="main"
        sx={{
          flexGrow: 1,
          p: { xs: 2, sm: 3 },
          maxWidth: 900,
          mx: "auto",
          width: "100%",
        }}
      >
        {/* Mobile top app bar with hamburger menu */}
        {isMobile && (
          <AppBar position="sticky" color="default" elevation={0} sx={{ mb: 2 }}>
            <Toolbar sx={{ justifyContent: "space-between", minHeight: 56, px: 1 }}>
              <IconButton
                edge="start"
                onClick={() => setDrawerOpen(true)}
                size="large"
                sx={{
                  "&:focus-visible": {
                    outline: `2px solid ${colors.brand.primary}`,
                    outlineOffset: "2px",
                  },
                }}
              >
                <MenuRoundedIcon />
              </IconButton>
              <Typography
                variant="h6"
                fontWeight={600}
                sx={{
                  flex: 1,
                  mr: 2,
                  maxWidth: { xs: 120 },
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  textAlign: "center",
                }}
                noWrap
              >
                {shop?.shop_name ?? "ShopConnect"}
              </Typography>
              <IconButton
                onClick={() => navigate("/install")}
                size="small"
                aria-label="Install ShopConnect"
                sx={{
                  mr: 0.5,
                  color: "primary.main",
                  "&:focus-visible": {
                    outline: `2px solid ${colors.brand.primary}`,
                    outlineOffset: "2px",
                  },
                }}
              >
                <DownloadRoundedIcon />
              </IconButton>
              <Tooltip title="Log out">
                <IconButton
                  onClick={signOut}
                  size="small"
                  aria-label="Log out"
                  sx={{
                    color: "text.secondary",
                    "&:focus-visible": {
                      outline: `2px solid ${colors.brand.primary}`,
                      outlineOffset: "2px",
                    },
                  }}
                >
                  <LogoutRoundedIcon />
                </IconButton>
              </Tooltip>
              <Avatar
                sx={{
                  width: 32,
                  height: 32,
                  fontSize: 14,
                  fontWeight: 600,
                  bgcolor: "primary.main",
                }}
              >
                {shop?.owner_name?.[0] ?? "S"}
              </Avatar>
            </Toolbar>
          </AppBar>
        )}

        {/* Mobile: swipeable drawer */}
        {isMobile && (
          <SwipeableDrawer
            open={drawerOpen}
            onOpen={() => setDrawerOpen(true)}
            onClose={() => setDrawerOpen(false)}
            ModalProps={{
              keepMounted: true,
            }}
            anchor="left"
          >
            {drawer}
          </SwipeableDrawer>
        )}

        {/* Page content */}
        <Outlet />

        {/* Mobile: Bottom navigation */}
        {isMobile && (
          <Box
            component="nav"
            sx={{
              position: "fixed",
              bottom: 0,
              left: 0,
              right: 0,
              bgcolor: colors.background.default,
              borderTop: `1px solid ${colors.divider}`,
              pb: "env(safe-area-inset-bottom)", // Safe area support for notches
            }}
          >
            <Paper
              elevation={8}
              sx={{
                borderRadius: 0,
              }}
            >
              <BottomNavigation
                showLabels
                value={activeNavIndex}
                onChange={(_, newValue) => {
                  if (newValue !== null) {
                    navigate(BOTTOM_NAV[newValue].path);
                  }
                }}
                sx={{
                  "& .MuiBottomNavigationAction-root": {
                    minWidth: 0,
                    px: 0.5,
                    fontSize: { xs: "0.68rem", sm: "0.75rem" },
                    "& .Mui-selected": {
                      color: colors.brand.primary,
                    },
                  },
                }}
              >
                {BOTTOM_NAV.map((item) => (
                  <BottomNavigationAction
                    key={item.path}
                    label={item.label}
                    icon={item.icon}
                    value={BOTTOM_NAV.findIndex((n) => n.path === item.path)}
                  />
                ))}
              </BottomNavigation>
            </Paper>
          </Box>
        )}

        {/* Mobile: Floating action button for Add Product */}
        {isMobile &&
          !location.pathname.startsWith("/inventory/add") &&
          location.pathname !== "/inventory/bulk-upload" && (
          <Box
            component="button"
            onClick={() => navigate("/inventory/add")}
            sx={{
              position: "fixed",
              bottom: 80,
              right: 16,
              zIndex: 1100,
              width: 56,
              height: 56,
              borderRadius: "50%",
              bgcolor: colors.brand.primary,
              color: "#fff",
              border: "none",
              boxShadow: "0 4px 16px rgba(15, 118, 110, 0.4)",
              cursor: "pointer",
              "&:focus-visible": {
                outline: `2px solid ${colors.brand.primary}`,
                outlineOffset: "2px",
              },
              "&:hover": {
                bgcolor: colors.brand.secondary,
              },
            }}
            aria-label="Add Product"
          >
            <AddRoundedIcon />
          </Box>
        )}
      </Box>
    </Box>
  );
}