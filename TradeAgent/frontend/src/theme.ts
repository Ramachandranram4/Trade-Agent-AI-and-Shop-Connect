import { createTheme, type ThemeOptions } from "@mui/material/styles";

// ─────────────────────────────────────────────────────────────────────────────
// TRADEAGENT AI - PREMIUM MIDNIGHT ENTERPRISE THEME
// Deep midnight navy, electric blue accents, cyan highlights
// ─────────────────────────────────────────────────────────────────────────────

export const colors = {
  brand: {
    primary: "#3978F6",   // Electric blue
    secondary: "#4B8BFF", // Brighter electric blue
    accent: "#35C9E8",    // Cyan highlight
    dark: "#0F4C72",      // Deep navy blue
    light: "#7BB4DC",     // Light blue
  },
  background: {
    default: "#080E1C",   // Midnight navy background
    paper: "#111C31",     // Card surface
    sidebar: "#0B1223",   // Sidebar background
    secondary: "#16243B", // Secondary surfaces
  },
  text: {
    primary: "#F4F7FF",   // Primary text
    secondary: "#94A3B8", // Secondary text / labels
    disabled: "#64748B",  // Disabled text
  },
  status: {
    success: "#22C58B",
    warning: "#F5A623",
    danger: "#F06464",
    info: "#3978F6",
  },
  border: "rgba(148, 163, 184, 0.14)",
};

export const shadows = {
  card: "0 4px 12px -4px rgba(0, 0, 0, 0.10), 0 8px 16px -4px rgba(0, 0, 0, 0.06)",
  elevated: "0 8px 24px -4px rgba(0, 0, 0, 0.14), 0 16px 24px -8px rgba(0, 0, 0, 0.10)",
  modal: "0 16px 32px -8px rgba(0, 0, 0, 0.20)",
  button: "0 4px 12px -4px rgba(57, 120, 246, 0.25)",
};

export const gradients = {
  brand: "linear-gradient(135deg, #3978F6 0%, #4B8BFF 100%)",
  brandDark: "linear-gradient(135deg, #0F4C72 0%, #111C31 100%)",
  background: "linear-gradient(160deg, #080E1C 0%, #121212 100%)",
  login: "linear-gradient(160deg, #0F1E28 0%, #121212 100%)",
  loginLight: "linear-gradient(160deg, #E8F2FA 0%, #FFFFFF 60%)",
  card: "linear-gradient(145deg, rgba(255, 255, 255, 0.03) 0%, rgba(255, 255, 255, 0) 100%)",
};

// Legacy exports
const BRAND = "#1A6FA8";
const BRAND_LIGHT = "#4A94C7";
const BRAND_DARK = "#0F4C72";

const baseOptions: ThemeOptions = {
  typography: {
    fontFamily: [
      "Inter",
      "-apple-system",
      "BlinkMacSystemFont",
      "Segoe UI",
      "Roboto",
      "Helvetica Neue",
      "Arial",
      "sans-serif",
    ].join(","),
    h1: { fontWeight: 700 },
    h2: { fontWeight: 700 },
    h3: { fontWeight: 700 },
    h4: { fontWeight: 700 },
    h5: { fontWeight: 600 },
    h6: { fontWeight: 600 },
    button: { fontWeight: 600, textTransform: "none" },
  },
  shape: {
    borderRadius: 12,
  },
  components: {
    MuiButton: {
      defaultProps: {
        disableElevation: false,
      },
      styleOverrides: {
        root: {
          borderRadius: 12,
          padding: "10px 20px",
          fontWeight: 600,
          transition: "all 150ms ease",
          textTransform: "none",
          "&:active": {
            transform: "scale(0.97)",
          },
          "&.Mui-disabled": {
            opacity: 0.5,
          },
        },
        containedPrimary: {
          background: gradients.brand,
          boxShadow: "0 4px 14px rgba(57, 120, 246, 0.25)",
          "&:hover": {
            background: gradients.brand,
            boxShadow: "0 6px 20px rgba(57, 120, 246, 0.35)",
          },
        },
        outlined: {
          borderColor: colors.border,
          "&:hover": {
            backgroundColor: "rgba(255, 255, 255, 0.04)",
          },
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          borderRadius: 16,
          transition: "transform 200ms ease, box-shadow 200ms ease",
          border: `1px solid ${colors.border}`,
          backgroundColor: colors.background.paper,
          "&:hover": {
            transform: "translateY(-2px)",
            boxShadow: shadows.card,
          },
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          backgroundImage: "none",
          borderRadius: 16,
        },
      },
    },
    MuiTextField: {
      defaultProps: {
        variant: "outlined",
        size: "medium",
      },
      styleOverrides: {
        root: {
          "& .MuiOutlinedInput-root": {
            borderRadius: 12,
            "& fieldset": {
              borderColor: colors.border,
            },
            "&:hover fieldset": {
              borderColor: "rgba(148, 163, 184, 0.3)",
            },
            "&.Mui-focused fieldset": {
              borderColor: colors.brand.primary,
            },
          },
        },
      },
    },
    MuiAppBar: {
      styleOverrides: {
        root: {
          boxShadow: "none",
          borderBottom: `1px solid ${colors.border}`,
          backgroundColor: colors.background.paper,
        },
      },
    },
    MuiTableContainer: {
      styleOverrides: {
        root: {
          borderCollapse: "separate",
          "& .MuiTableCell-root": {
            borderBottom: `1px solid ${colors.border}`,
          },
          "& .MuiTableRow-root:hover": {
            backgroundColor: "rgba(255, 255, 255, 0.03)",
          },
        },
      },
    },
    MuiSelect: {
      styleOverrides: {
        select: {
          padding: "8px 14px",
        },
      },
    },
    MuiDialog: {
      styleOverrides: {
        paper: {
          borderRadius: 16,
          backgroundColor: colors.background.paper,
          border: `1px solid ${colors.border}`,
        },
      },
    },
    MuiSnackbar: {
      styleOverrides: {
        root: {
          alignItems: "flex-start",
        },
      },
    },
  },
};

export const darkTheme = createTheme({
  ...baseOptions,
  palette: {
    mode: "dark",
    primary: {
      main: colors.brand.primary,
      light: colors.brand.secondary,
      dark: colors.brand.dark,
      contrastText: "#fff",
    },
    secondary: {
      main: "#F5A623",
      light: "#FFD980",
      dark: "#B38C00",
    },
    background: {
      default: colors.background.default,
      paper: colors.background.paper,
    },
    text: {
      primary: colors.text.primary,
      secondary: colors.text.secondary,
      disabled: colors.text.disabled,
    },
    success: {
      main: colors.status.success,
    },
    warning: {
      main: colors.status.warning,
    },
    error: {
      main: colors.status.danger,
    },
    info: {
      main: colors.brand.accent,
    },
    divider: colors.border,
  },
});

export const lightTheme = createTheme({
  ...baseOptions,
  palette: {
    mode: "light",
    primary: {
      main: BRAND,
      light: BRAND_LIGHT,
      dark: BRAND_DARK,
      contrastText: "#fff",
    },
    secondary: {
      main: "#F5A623",
      light: "#FFD980",
      dark: "#B38C00",
    },
    background: {
      default: "#F7FAFC",
      paper: "#FFFFFF",
    },
    text: {
      primary: "#1A2331",
      secondary: "#5C6B7A",
      disabled: "#94A3B8",
    },
    success: {
      main: "#2E9E5B",
    },
    error: {
      main: "#D64545",
    },
    warning: {
      main: "#E8A33D",
    },
    divider: "#E4E9EF",
  },
});

export const BRAND_COLOR = BRAND;