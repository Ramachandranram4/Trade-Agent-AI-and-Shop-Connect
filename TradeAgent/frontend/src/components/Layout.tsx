import AddCircleRoundedIcon from "@mui/icons-material/AddCircleRounded";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import BoltRoundedIcon from "@mui/icons-material/BoltRounded";
import DarkModeRoundedIcon from "@mui/icons-material/DarkModeRounded";
import DashboardRoundedIcon from "@mui/icons-material/DashboardRounded";
import DownloadRoundedIcon from "@mui/icons-material/DownloadRounded";
import InventoryRoundedIcon from "@mui/icons-material/InventoryRounded";
import LightModeRoundedIcon from "@mui/icons-material/LightModeRounded";
import LogoutRoundedIcon from "@mui/icons-material/LogoutRounded";
import PersonRoundedIcon from "@mui/icons-material/PersonRounded";
import ReceiptLongRoundedIcon from "@mui/icons-material/ReceiptLongRounded";
import TranslateRoundedIcon from "@mui/icons-material/TranslateRounded";
import MenuRoundedIcon from "@mui/icons-material/MenuRounded";
import {
  AppBar,
  Avatar,
  Box,
  Button,
  Divider,
  Drawer,
  Fab,
  IconButton,
  Menu,
  MenuItem,
  Stack,
  SwipeableDrawer,
  Toolbar,
  Typography,
  useMediaQuery,
  useTheme,
} from "@mui/material";
import BottomNavigation from "@mui/material/BottomNavigation";
import BottomNavigationAction from "@mui/material/BottomNavigationAction";
import Paper from "@mui/material/Paper";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link as RouterLink, Outlet, useLocation, useNavigate } from "react-router-dom";

import { useColorMode } from "../hooks/useColorMode";
import { useAuth } from "../hooks/useAuth";

const DRAWER_WIDTH = 240;

const SUPPORTED_LANGUAGES = [
  { code: "en", label: "English" },
  { code: "ta", label: "தமிழ்" },
  { code: "hi", label: "हिन्दी" },
];

function useNavItems() {
  const { t } = useTranslation();
  return [
    { path: "/", label: t("nav.dashboard"), icon: <DashboardRoundedIcon /> },
    { path: "/inventory", label: t("nav.inventory"), icon: <InventoryRoundedIcon /> },
    { path: "/inventory/bulk-upload", label: t("nav.upload"), icon: <AddRoundedIcon /> },
    { path: "/orders", label: t("nav.orders"), icon: <ReceiptLongRoundedIcon /> },
    { path: "/profile", label: t("nav.profile"), icon: <PersonRoundedIcon /> },
  ];
}

export default function Layout() {
  const theme = useTheme();
  // Mobile-first: use xs breakpoint (600px) for mobile detection
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));
  const isDesktop = useMediaQuery(theme.breakpoints.up("sm"));
  const location = useLocation();
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  const { mode, toggleColorMode } = useColorMode();
  const { user, logout } = useAuth();

  const [langAnchor, setLangAnchor] = useState<null | HTMLElement>(null);
  const [userAnchor, setUserAnchor] = useState<null | HTMLElement>(null);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  const changeLanguage = (code: string) => {
    i18n.changeLanguage(code);
    setLangAnchor(null);
  };

  const handleLogout = () => {
    setUserAnchor(null);
    setMobileDrawerOpen(false);
    logout();
    navigate("/login", { replace: true });
  };

  const navItems = useNavItems();
  const activeIndex = navItems.findIndex((item) => item.path === location.pathname);

  const pageTitle =
    location.pathname === "/quotes/new"
      ? t("createQuote.title")
      : navItems[activeIndex]?.label ?? t("app.name");

  // Drawer header
  const drawerHeader = (
    <Stack direction="row" alignItems="center" spacing={1} sx={{ p: 2.5 }}>
      <Box
        sx={{
          width: 36,
          height: 36,
          borderRadius: "10px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(135deg, #1A6FA8, #4A94C7)",
        }}
      >
        <BoltRoundedIcon sx={{ color: "#fff", fontSize: 22 }} />
      </Box>
      <Typography variant="subtitle1" fontWeight={700}>
        {t("app.name")}
      </Typography>
    </Stack>
  );

  return (
    <Box
      sx={{
        display: "flex",
        flexDirection: isMobile ? "column" : "row",
        width: "100%",
        minHeight: "100dvh",
      }}
    >
      {/* Desktop sidebar */}
      {isDesktop && (
        <Drawer
          variant="permanent"
          sx={{
            width: DRAWER_WIDTH,
            flexShrink: 0,
            [`& .MuiDrawer-paper`]: {
              width: DRAWER_WIDTH,
              boxSizing: "border-box",
              borderRight: `1px solid ${theme.palette.divider}`,
            },
          }}
        >
          {drawerHeader}

          <Box sx={{ px: 1.5, flexGrow: 1 }}>
            {navItems.map((item) => {
              const active = location.pathname === item.path;
              return (
                <Box
                  key={item.path}
                  component={RouterLink}
                  to={item.path}
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    gap: 1.5,
                    px: 2,
                    py: 1.3,
                    mb: 0.5,
                    borderRadius: 2,
                    textDecoration: "none",
                    color: active ? "primary.main" : "text.primary",
                    bgcolor: active
                      ? theme.palette.mode === "light"
                        ? "rgba(26,111,168,0.08)"
                        : "rgba(74,148,199,0.15)"
                      : "transparent",
                    fontWeight: active ? 600 : 500,
                    transition: "background-color 150ms ease",
                    "&:hover": {
                      bgcolor: theme.palette.mode === "light" ? "rgba(0,0,0,0.04)" : "rgba(255,255,255,0.06)",
                    },
                  }}
                >
                  {item.icon}
                  <Typography variant="body2" fontWeight="inherit">
                    {item.label}
                  </Typography>
                </Box>
              );
            })}

            <Box
              component={RouterLink}
              to="/quotes/new"
              sx={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 1,
                mt: 2,
                py: 1.3,
                borderRadius: 2,
                textDecoration: "none",
                color: "#fff",
                background: "linear-gradient(135deg, #1A6FA8, #4A94C7)",
                fontWeight: 600,
                boxShadow: "0 6px 16px rgba(26,111,168,0.3)",
              }}
            >
              <AddCircleRoundedIcon fontSize="small" />
              <Typography variant="body2" fontWeight={600} color="inherit">
                {t("nav.newQuote")}
              </Typography>
            </Box>
          </Box>

          <Divider />
          <Box
            component={RouterLink}
            to="/install"
            sx={{
              display: "flex",
              alignItems: "center",
              gap: 1.5,
              px: 3,
              py: 1.5,
              color: "text.secondary",
              textDecoration: "none",
            }}
          >
            <MenuRoundedIcon fontSize="small" />
            <Typography variant="body2">{t("nav.install")}</Typography>
          </Box>
          <Button
            fullWidth
            startIcon={<LogoutRoundedIcon fontSize="small" />}
            onClick={handleLogout}
            sx={{
              justifyContent: "flex-start",
              px: 3,
              py: 1.5,
              borderRadius: 0,
              color: "text.secondary",
              textTransform: "none",
            }}
          >
            {t("nav.logout")}
          </Button>
        </Drawer>
      )}

      {/* Mobile: top app bar with hamburger menu */}
      {isMobile && (
        <AppBar
          position="sticky"
          color="inherit"
          sx={{
            width: "100%",
            flexShrink: 0,
            bgcolor: "background.paper",
            borderBottom: `1px solid ${theme.palette.divider}`,
          }}
        >
          <Toolbar sx={{ justifyContent: "space-between", minHeight: 56, px: 1.5 }}>
            <IconButton
              edge="start"
              onClick={() => setMobileDrawerOpen(true)}
              size="large"
              sx={{
                "&:focus-visible": {
                  outline: `2px solid ${theme.palette.primary.main}`,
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
              {pageTitle}
            </Typography>
            <Stack direction="row" spacing={0.5} alignItems="center">
              <IconButton
                onClick={() => navigate("/install")}
                size="small"
                aria-label={t("nav.install")}
                sx={{
                  "&:focus-visible": {
                    outline: `2px solid ${theme.palette.primary.main}`,
                    outlineOffset: "2px",
                  },
                }}
              >
                <DownloadRoundedIcon />
              </IconButton>
              <IconButton
                onClick={(e) => setLangAnchor(e.currentTarget)}
                size="small"
                sx={{
                  "&:focus-visible": {
                    outline: `2px solid ${theme.palette.primary.main}`,
                    outlineOffset: "2px",
                  },
                }}
              >
                <TranslateRoundedIcon />
              </IconButton>
              <Menu
                anchorEl={langAnchor}
                open={!!langAnchor}
                onClose={() => setLangAnchor(null)}
              >
                {SUPPORTED_LANGUAGES.map((lang) => (
                  <MenuItem
                    key={lang.code}
                    selected={i18n.language === lang.code}
                    onClick={() => changeLanguage(lang.code)}
                  >
                    {lang.label}
                  </MenuItem>
                ))}
              </Menu>

              <IconButton
                onClick={toggleColorMode}
                size="small"
                sx={{
                  "&:focus-visible": {
                    outline: `2px solid ${theme.palette.primary.main}`,
                    outlineOffset: "2px",
                  },
                }}
              >
                {mode === "light" ? <DarkModeRoundedIcon /> : <LightModeRoundedIcon />}
              </IconButton>

              <IconButton
                onClick={(e) => setUserAnchor(e.currentTarget)}
                size="small"
                sx={{
                  "&:focus-visible": {
                    outline: `2px solid ${theme.palette.primary.main}`,
                    outlineOffset: "2px",
                  },
                }}
              >
                <Avatar
                  sx={{
                    width: 32,
                    height: 32,
                    bgcolor: "primary.main",
                    fontSize: 14,
                    fontWeight: 600,
                  }}
                >
                  {user?.full_name?.[0]?.toUpperCase() ?? "U"}
                </Avatar>
              </IconButton>
              <Menu
                anchorEl={userAnchor}
                open={!!userAnchor}
                onClose={() => setUserAnchor(null)}
              >
                <MenuItem
                  disabled
                  sx={{ opacity: "1 !important" }}
                >
                  <Stack>
                    <Typography variant="body2" fontWeight={600}>
                      {user?.full_name}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {user?.business_name}
                    </Typography>
                  </Stack>
                </MenuItem>
                <Divider />
                <MenuItem
                  onClick={handleLogout}
                >
                  <LogoutRoundedIcon fontSize="small" />
                  <Typography variant="body2" sx={{ ml: 1 }}>
                    {t("nav.logout")}
                  </Typography>
                </MenuItem>
              </Menu>
            </Stack>
          </Toolbar>
        </AppBar>
      )}

      {/* Mobile: swipeable drawer */}
      {isMobile && (
        <SwipeableDrawer
          open={mobileDrawerOpen}
          onOpen={() => setMobileDrawerOpen(true)}
          onClose={() => setMobileDrawerOpen(false)}
          ModalProps={{
            keepMounted: true,
          }}
          anchor="left"
        >
          <Box
            sx={{
              width: DRAWER_WIDTH,
              flexShrink: 0,
            }}
            role="presentation"
          >
            {drawerHeader}
            <Box sx={{ px: 1.5, py: 1 }}>
              {navItems.map((item) => {
                const active = location.pathname === item.path;
                return (
                  <Box
                    key={item.path}
                    component={RouterLink}
                    to={item.path}
                    onClick={() => setMobileDrawerOpen(false)}
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      gap: 1.5,
                      px: 2,
                      py: 1.2,
                      borderRadius: 2,
                      textDecoration: "none",
                      color: active ? "primary.main" : "text.primary",
                      bgcolor: active ? "action.hover" : "transparent",
                      fontWeight: active ? 600 : 500,
                      transition: "background-color 150ms ease",
                      "&:hover": {
                        bgcolor: "action.hover",
                      },
                    }}
                  >
                    {item.icon}
                    <Typography variant="body2">{item.label}</Typography>
                  </Box>
                );
              })}
            </Box>

            <Divider sx={{ margin: "8px 0" }} />
            <Box
              component={RouterLink}
              to="/quotes/new"
              onClick={() => setMobileDrawerOpen(false)}
              sx={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 1,
                px: 2,
                py: 1.2,
                borderRadius: 2,
                textDecoration: "none",
                color: "#fff",
                background: "linear-gradient(135deg, #1A6FA8, #4A94C7)",
                fontWeight: 600,
                mb: 1,
              }}
            >
              <AddCircleRoundedIcon fontSize="small" />
              <Typography variant="body2">{t("nav.newQuote")}</Typography>
            </Box>

            <Box
              component={RouterLink}
              to="/install"
              onClick={() => setMobileDrawerOpen(false)}
              sx={{
                display: "flex",
                alignItems: "center",
                gap: 1.5,
                px: 2,
                py: 1.5,
                color: "text.secondary",
                textDecoration: "none",
              }}
            >
              <MenuRoundedIcon fontSize="small" />
              <Typography variant="body2">{t("nav.install")}</Typography>
            </Box>
            <Button
              fullWidth
              startIcon={<LogoutRoundedIcon fontSize="small" />}
              onClick={handleLogout}
              sx={{
                justifyContent: "flex-start",
                px: 3,
                py: 1.5,
                borderRadius: 0,
                color: "text.secondary",
                textTransform: "none",
              }}
            >
              {t("nav.logout")}
            </Button>
          </Box>
        </SwipeableDrawer>
      )}

      {/* Main content */}
      <Box
        component="main"
        sx={{
          flexGrow: 1,
          width: isMobile ? "100%" : undefined,
          p: { xs: 2, sm: 3 },
          pb: { xs: 8, sm: 3 },
          bgcolor: "background.default",
          minWidth: 0,
        }}
      >
        <Outlet />
      </Box>

      {/* Mobile: Bottom navigation */}
      {isMobile && (
        <Paper
          elevation={8}
          sx={{
            position: "fixed",
            bottom: 0,
            left: 0,
            right: 0,
            zIndex: 10,
          }}
        >
          <BottomNavigation
            showLabels
            value={navItems.findIndex((n) => n.path === location.pathname)}
            onChange={(_, newValue) => {
              if (newValue !== null) {
                navigate(navItems[newValue].path);
              }
            }}
            sx={{
              "& .MuiBottomNavigationAction-root": {
                "& .Mui-selected": {
                  color: "primary.main",
                },
              },
              pb: "env(safe-area-inset-bottom)", // Safe area support for notches
            }}
          >
            {navItems.map((item, i) => (
              <BottomNavigationAction
                key={item.path}
                label={item.label}
                icon={item.icon}
                value={i}
              />
            ))}
          </BottomNavigation>
        </Paper>
      )}

      {/* Mobile: Floating action button for "New Quote" */}
      {isMobile && (
        <Fab
          color="primary"
          component={RouterLink}
          to="/quotes/new"
          sx={{
            position: "fixed",
            bottom: 80,
            right: 16,
            zIndex: 11,
            boxShadow: "0 4px 16px rgba(57, 120, 246, 0.4)",
            "&:focus-visible": {
              outline: `2px solid ${theme.palette.primary.main}`,
              outlineOffset: "2px",
            },
          }}
          aria-label={t("nav.newQuote")}
        >
          <AddCircleRoundedIcon />
        </Fab>
      )}
    </Box>
  );
}