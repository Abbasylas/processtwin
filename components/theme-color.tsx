"use client";
import { useTheme } from "next-themes";
import { useEffect } from "react";

/** Matches the phone browser's own bar to the chosen theme. */
export function ThemeColor() {
  const { resolvedTheme } = useTheme();
  useEffect(() => {
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", resolvedTheme === "dark" ? "#151816" : "#ffffff");
  }, [resolvedTheme]);
  return null;
}
