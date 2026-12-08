import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import { createTheme, ThemeProvider, CssBaseline } from "@mui/material";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import "@fontsource/roboto/300.css";
import "@fontsource/roboto/400.css";
import "@fontsource/roboto/500.css";
import "@fontsource/roboto/700.css";

declare module "@mui/material/styles" {
  interface Palette {
    dark: Palette["primary"];
    light: Palette["primary"];
    error: Palette["primary"];
  }

  interface PaletteOptions {
    dark?: PaletteOptions["primary"];
    light?: PaletteOptions["primary"];
    error?: PaletteOptions["primary"];
  }
}

let theme = createTheme({
  palette: { mode: "dark" },
  components: {
    MuiMenu: {
      styleOverrides: {
        paper: {
          backgroundColor: "#0a0f20",
          overflowY: "auto",
          scrollbarWidth: "thin",
          scrollbarColor: "#3587a4 transparent",
        },
      },
    },
  },
});

theme = createTheme(theme, {
  palette: {
    primary: {
      main: "#CAE9FF",
    },

    text: {
      primary: "#FFFFFF",
      secondary: "#EBF5F8",
    },

    light: theme.palette.augmentColor({
      color: { main: "#3587a4" },
      name: "light",
    }),

    dark: theme.palette.augmentColor({
      color: { main: "#2e294e" },
      name: "dark",
    }),

    darkblue: theme.palette.augmentColor({
      color: { main: "#142b3a" },
      name: "darkblue",
    }),

    error: theme.palette.augmentColor({
      color: { main: "#c00b0b" },
      name: "error",
    }),

    warning: theme.palette.augmentColor({
      color: { main: "#e3a514" },
      name: "warning",
    }),

    settings_bg_1: theme.palette.augmentColor({
      color: { main: "#141d38" },
      name: "settings_bg_1",
    }),

    settings_bg_2: theme.palette.augmentColor({
      color: { main: "#0a0f20" },
      name: "settings_bg_1",
    }),
  },
});

const queryClient = new QueryClient();

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <QueryClientProvider client={queryClient}>
        <App />
      </QueryClientProvider>
    </ThemeProvider>
  </React.StrictMode>,
);
