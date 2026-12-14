"use client";
import { createTheme } from "@mui/material/styles";

export const theme = createTheme({
  cssVariables: { colorSchemeSelector: "media" },
  colorSchemes: {
    light: {
      palette: {
        primary: { main: "#0B5FFF" },
        background: { default: "#F6F7F9", paper: "#FFFFFF" },
      },
    },
    dark: {
      palette: {
        primary: { main: "#6EA0FF" },
        background: { default: "#0E1116", paper: "#161B22" },
      },
    },
  },
  shape: { borderRadius: 12 },
  typography: {
    fontFamily:
      'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
    h1: { fontSize: "1.75rem", fontWeight: 700 },
    h2: { fontSize: "1.125rem", fontWeight: 600 },
  },
  components: {
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: { root: { textTransform: "none", fontWeight: 600 } },
    },
    MuiPaper: { defaultProps: { variant: "outlined" } },
  },
});
