import { useEffect, useState } from "react";

type Theme = "light" | "dark";
const KEY = "clube:theme";
const initial = (): Theme =>
  (localStorage.getItem(KEY) as Theme | null) ?? (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");

export function useTheme() {
  const [theme, setTheme] = useState<Theme>(initial);
  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    localStorage.setItem(KEY, theme);
  }, [theme]);
  return { theme, setTheme };
}
