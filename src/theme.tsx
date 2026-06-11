import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

// 원본 theme.config.js 팔레트 그대로 사용
export const ThemeColors = {
  primary: { light: "#4F8EF7", dark: "#6BA3FF" },
  accent: { light: "#A259FF", dark: "#B87AFF" },
  background: { light: "#F8F9FF", dark: "#12131A" },
  surface: { light: "#FFFFFF", dark: "#1C1D2A" },
  canvas: { light: "#FAFBFF", dark: "#181924" },
  foreground: { light: "#1A1B2E", dark: "#E8EAFF" },
  muted: { light: "#7B7F9E", dark: "#8B8FAE" },
  border: { light: "#E2E4F0", dark: "#2E3050" },
  success: { light: "#22C55E", dark: "#4ADE80" },
  warning: { light: "#F59E0B", dark: "#FBBF24" },
  error: { light: "#EF4444", dark: "#F87171" },
  orbitalS: { light: "#4F8EF7", dark: "#6BA3FF" },
  orbitalP: { light: "#F76F4F", dark: "#FF8A6B" },
  orbitalD: { light: "#4FD1A5", dark: "#6EDBB8" },
  bond: { light: "#2D2F45", dark: "#C8CADF" },
} as const;

export type ColorScheme = "light" | "dark";
export type ThemeMode = "light" | "dark" | "system";
export type ColorName = keyof typeof ThemeColors;
export type Colors = Record<ColorName, string>;

function buildScheme(scheme: ColorScheme): Colors {
  return Object.fromEntries(
    Object.entries(ThemeColors).map(([name, swatch]) => [name, swatch[scheme]])
  ) as Colors;
}

export const SchemeColors: Record<ColorScheme, Colors> = {
  light: buildScheme("light"),
  dark: buildScheme("dark"),
};

const MODE_KEY = "chemsketch_theme_mode";

interface ThemeContextValue {
  mode: ThemeMode;
  scheme: ColorScheme;
  colors: Colors;
  setMode: (mode: ThemeMode) => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  mode: "system",
  scheme: "light",
  colors: SchemeColors.light,
  setMode: () => {},
});

function systemScheme(): ColorScheme {
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [mode, setModeState] = useState<ThemeMode>(() => {
    const saved = localStorage.getItem(MODE_KEY);
    return saved === "light" || saved === "dark" || saved === "system"
      ? saved
      : "system";
  });
  const [sysScheme, setSysScheme] = useState<ColorScheme>(systemScheme);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const handler = () => setSysScheme(systemScheme());
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  const scheme: ColorScheme = mode === "system" ? sysScheme : mode;

  useEffect(() => {
    document.documentElement.classList.toggle("dark", scheme === "dark");
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", SchemeColors[scheme].background);
  }, [scheme]);

  const value = useMemo<ThemeContextValue>(
    () => ({
      mode,
      scheme,
      colors: SchemeColors[scheme],
      setMode: (m: ThemeMode) => {
        localStorage.setItem(MODE_KEY, m);
        setModeState(m);
      },
    }),
    [mode, scheme]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  return useContext(ThemeContext);
}
