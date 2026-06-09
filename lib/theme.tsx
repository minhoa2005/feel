import React, { createContext, useContext, useEffect, useState } from "react";
import { useColorScheme } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";

const THEME_KEY = "feel_theme";
export type ThemeMode = "light" | "dark" | "system";

// ── Color tokens ───────────────────────────────────────────────────────

export const lightColors = {
  // backgrounds
  background: "#f9fafb",
  surface: "#ffffff",
  surfaceSecondary: "#f3f4f6",

  // text
  text: "#1f2937",
  textSecondary: "#6b7280",
  textMuted: "#9ca3af",
  textInverse: "#ffffff",

  // borders
  border: "#e5e7eb",
  borderLight: "#f3f4f6",

  // brand
  primary: "#6C5CE7",
  primaryLight: "#A29BFE",

  // danger
  danger: "#ef4444",
  dangerBg: "#fef2f2",
  dangerBorder: "#fecaca",

  // inputs
  inputBg: "#ffffff",
  inputPlaceholder: "#999999",

  // overlays
  overlay: "rgba(0,0,0,0.4)",

  // misc
  shadow: "#000000",
  cardOnColor: "rgba(255,255,255,0.15)",
  cardOnColorText: "rgba(255,255,255,0.4)",
  cardOnColorTimestamp: "rgba(255,255,255,0.45)",
  cardOnColorIcon: "rgba(255,255,255,0.7)",
};

export const darkColors: typeof lightColors = {
  // backgrounds
  background: "#0f0f17",
  surface: "#1a1a2e",
  surfaceSecondary: "#252540",

  // text
  text: "#e5e7eb",
  textSecondary: "#9ca3af",
  textMuted: "#6b7280",
  textInverse: "#ffffff",

  // borders
  border: "#2d2d4a",
  borderLight: "#1f1f3a",

  // brand
  primary: "#6C5CE7",
  primaryLight: "#A29BFE",

  // danger
  danger: "#ef4444",
  dangerBg: "#2a1515",
  dangerBorder: "#4a2020",

  // inputs
  inputBg: "#1a1a2e",
  inputPlaceholder: "#6b7280",

  // overlays
  overlay: "rgba(0,0,0,0.6)",

  // misc
  shadow: "#000000",
  cardOnColor: "rgba(255,255,255,0.15)",
  cardOnColorText: "rgba(255,255,255,0.4)",
  cardOnColorTimestamp: "rgba(255,255,255,0.45)",
  cardOnColorIcon: "rgba(255,255,255,0.7)",
};

export type ThemeColors = typeof lightColors;

// ── Context ────────────────────────────────────────────────────────────

interface ThemeContextValue {
  colors: ThemeColors;
  isDark: boolean;
  themeMode: ThemeMode;
  setThemeMode: (mode: ThemeMode) => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  colors: lightColors,
  isDark: false,
  themeMode: "system",
  setThemeMode: () => {},
});

export function useTheme() {
  return useContext(ThemeContext);
}

// ── Provider ───────────────────────────────────────────────────────────

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const systemScheme = useColorScheme();
  const [themeMode, setThemeMode] = useState<ThemeMode>("system");
  const [loaded, setLoaded] = useState(false);

  // Load saved preference
  useEffect(() => {
    AsyncStorage.getItem(THEME_KEY).then((value) => {
      if (value === "light" || value === "dark" || value === "system") {
        setThemeMode(value);
      }
      setLoaded(true);
    });
  }, []);

  const handleSetThemeMode = (mode: ThemeMode) => {
    setThemeMode(mode);
    AsyncStorage.setItem(THEME_KEY, mode);
  };

  // Derive isDark from mode + system scheme
  const isDark = themeMode === "system"
    ? systemScheme === "dark"
    : themeMode === "dark";

  const colors = isDark ? darkColors : lightColors;

  // Don't render children until we've checked stored preference
  if (!loaded) return null;

  return (
    <ThemeContext.Provider value={{ colors, isDark, themeMode, setThemeMode: handleSetThemeMode }}>
      {children}
    </ThemeContext.Provider>
  );
}
