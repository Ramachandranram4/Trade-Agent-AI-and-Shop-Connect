import { createTheme, type ThemeOptions } from "@mui/material/styles";

// ─────────────────────────────────────────────────────────────────────────────
// TASHOPS - PREMIUM INVENTORY MANAGEMENT THEME
// Clean white/soft-gray surfaces, teal and emerald accents
// ─────────────────────────────────────────────────────────────────────────────

export const colors = {
  // Brand colors
  brand: {
    primary: "#0F766E",   // Deep teal
    secondary: "#14B8A6", // Emerald
    accent: "#0EA5A4",    // Teal accent
    dark: "#0C4A6E",      // Dark teal
    light: "#5EEAD4",     // Light teal
  },
  // Background colors
  background: {
    default: "#F5F7FA",   // Soft gray background
    paper: "#FFFFFF",     // White card surface
    gradient: "linear-gradient(135deg, #F5F7FA 0%, #FFFFFF 100%)",
  },
  // Text colors
  text: {
    primary: "#172033",   // Deep dark text
    secondary: "#64748B", // Muted secondary text
    disabled: "#94A3B8",  // Disabled text
  },
  // Status colors
  status: {
    success: "#16A34A",
    warning: "#D97706",
    danger: "#DC2626",
    info: "#0F766E",
  },
  // Borders
  border: "#E5EAF0",
  divider: "#E5EAF0",
};

// Shadow system
export const shadows = {
  card: "0 2px 8px -4px rgba(0, 0, 0, 0.06), 0 4px 16px -4px rgba(0, 0, 0, 0.04)",
  elevated: "0 4px 20px -4px rgba(0, 0, 0, 0.08), 0 8px 24px -4px rgba(0, 0, 0, 0.05)",
  modal: "0 16px 32px -8px rgba(0, 0, 0, 0.15)",
  button: "0 2px 6px -2px rgba(15, 118, 110, 0.20)",
};

// Border radius
export const borderRadii = {
  small: 6,
  medium: 8,
  large: 12,
  round: 20,
};

// Spacing scale
export const spacing = {
  xs: 0.5,
  sm: 1,
  md: 1.5,
  lg: 2,
  xl: 3,
  xxl: 4,
};

// Status badge colors
export const statusColors = {
  inStock: "#16A34A",      // Emerald green
  lowStock: "#F5A623",     // Amber warning
  outOfStock: "#DC2626",   // Red danger
  fresh: "#22C58B",        // Fresh/Recent
  stale: "#64748B",        // Stale/old
};

// Typography
export const typography = {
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
  h1: { fontWeight: 700, lineHeight: 1.2 },
  h2: { fontWeight: 700, lineHeight: 1.3 },
  h3: { fontWeight: 600, lineHeight: 1.4 },
  h4: { fontWeight: 600, lineHeight: 1.4 },
  h5: { fontWeight: 600, lineHeight: 1.5 },
  h6: { fontWeight: 600, lineHeight: 1.5 },
  button: { fontWeight: 600, textTransform: "none", letterSpacing: "0.5px" },
};

// Component states
export const states = {
  hover: {
    background: "rgba(0, 0, 0, 0.04)",
  },
  active: {
    background: "rgba(0, 0, 0, 0.06)",
  },
  focus: {
    outline: "2px solid rgba(15, 118, 110, 0.4)",
    offset: "2px",
  },
};

const baseOptions: ThemeOptions = {
  typography,
  shape: {
    borderRadius: borderRadii.medium,
  },
  components: {
    MuiButton: {
      defaultProps: {
        disableElevation: false,
      },
      styleOverrides: {
        root: {
          borderRadius: borderRadii.medium,
          padding: "8px 16px",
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
          background: colors.brand.primary,
          boxShadow: `0 2px 8px rgba(15, 118, 110, 0.20)`,
          "&:hover": {
            background: colors.brand.secondary,
            boxShadow: shadows.button,
          },
        },
        outlined: {
          borderColor: colors.divider,
          "&:hover": {
            backgroundColor: "rgba(0, 0, 0, 0.04)",
          },
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          borderRadius: borderRadii.large,
          transition: "transform 150ms ease, box-shadow 150ms ease",
          border: `1px solid ${colors.divider}`,
          backgroundColor: colors.background.paper,
          boxShadow: shadows.card,
          "&:hover": {
            transform: "translateY(-2px)",
            boxShadow: shadows.elevated,
          },
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          backgroundImage: "none",
          borderRadius: borderRadii.large,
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
            borderRadius: borderRadii.medium,
            "& fieldset": {
              borderColor: colors.divider,
            },
            "&:hover fieldset": {
              borderColor: "rgba(0, 0, 0, 0.1)",
            },
            "&.Mui-focused fieldset": {
              borderColor: colors.brand.primary,
            },
          },
        },
      },
    },
    MuiTableContainer: {
      styleOverrides: {
        root: {
          borderCollapse: "separate",
          "& .MuiTableCell-root": {
            borderBottom: `1px solid ${colors.divider}`,
          },
          "& .MuiTableRow-root:hover": {
            backgroundColor: "rgba(0, 0, 0, 0.02)",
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
          borderRadius: borderRadii.large,
          backgroundColor: colors.background.paper,
          border: `1px solid ${colors.divider}`,
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: {
          borderRadius: borderRadii.medium,
          fontSize: "0.75rem",
          fontWeight: 500,
        },
      },
    },
  },
};

export const lightTheme = createTheme({
  ...baseOptions,
  palette: {
    mode: "light",
    primary: {
      main: colors.brand.primary,
      light: colors.brand.secondary,
      dark: colors.brand.dark,
      contrastText: "#fff",
    },
    secondary: {
      main: colors.status.warning,
      light: "#FFD980",
      dark: "#B38C00",
      contrastText: "#FFFFFF",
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
      contrastText: "#FFFFFF",
    },
    warning: {
      main: colors.status.warning,
      contrastText: "#FFFFFF",
    },
    error: {
      main: colors.status.danger,
      contrastText: "#FFFFFF",
    },
    info: {
      main: colors.status.info,
      contrastText: "#FFFFFF",
    },
    divider: colors.divider,
  },
});

export default lightTheme;