import type { Metadata, Viewport } from "next";
import { ThemeProvider } from "@/components/theme-provider";
import { brand } from "@/config/brand";
import "./globals.css";
export const metadata: Metadata = {
  title: brand.name,
  description: brand.description,
  robots: { index: false, follow: false },
  // Default name when added to an iOS Home Screen (instead of the page title).
  appleWebApp: { title: brand.name },
};
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};
export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
