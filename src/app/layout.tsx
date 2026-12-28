import type { Metadata, Viewport } from "next";
import { ThemeProvider } from "@/components/theme-provider";
import { brand } from "@/config/brand";
import {
  COLOR_PALETTES,
  DEFAULT_PALETTE,
  PALETTE_STORAGE_KEY,
} from "@/config/palettes";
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
const NON_DEFAULT_PALETTES = COLOR_PALETTES.filter(
  (p) => p.id !== DEFAULT_PALETTE,
).map((p) => p.id);
const PALETTE_INIT_SCRIPT = `(function(){try{var p=localStorage.getItem(${JSON.stringify(PALETTE_STORAGE_KEY)});if(p&&${JSON.stringify(NON_DEFAULT_PALETTES)}.indexOf(p)>=0){document.documentElement.dataset.palette=p;}}catch(e){}})();`;
export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: PALETTE_INIT_SCRIPT }} />
      </head>
      <body>
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
