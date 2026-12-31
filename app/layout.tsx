import type { Metadata, Viewport } from "next";
import { ThemeProvider } from "next-themes";
import { Toaster } from "sonner";
import "@fontsource-variable/inter";
import "@fontsource-variable/source-serif-4";
import "@xyflow/react/dist/style.css";
import { ThemeColor } from "@/components/theme-color";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "ProcessTwin", template: "%s · ProcessTwin" },
  description:
    "Draw how your work flows, then test staffing, stock and demand before changing anything.",
};
export const viewport: Viewport = { themeColor: "#ffffff" };
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <a className="skip-link" href="#main-content">
          Skip to content
        </a>
        <ThemeProvider attribute="class" defaultTheme="light">
          <ThemeColor />
          {children}
          <Toaster position="bottom-right" />
        </ThemeProvider>
      </body>
    </html>
  );
}
