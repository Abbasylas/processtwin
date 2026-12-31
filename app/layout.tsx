import type { Metadata } from "next";
import { ThemeProvider } from "next-themes";
import "@fontsource-variable/inter";
import "@fontsource-variable/manrope";
import "@xyflow/react/dist/style.css";
import "./globals.css";
export const metadata: Metadata = {
  title: "ProcessTwin — Operations Workspace",
  description: "Model, simulate, and improve your operations.",
};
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
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
