import type { Metadata } from "next";
import Script from "next/script";
import { SiteFooter } from "@/components/SiteFooter";
import { BRAND_NAME, THEME_STORAGE_KEY } from "@/lib/brand";
import { Providers } from "./providers";
import "./brand-fonts.css";
import "./globals.css";

const themeInitScript = `(function(){try{var t=localStorage.getItem("${THEME_STORAGE_KEY}");if(t==="dark")document.documentElement.setAttribute("data-theme","dark");}catch(e){}})();`;

export const metadata: Metadata = {
  title: BRAND_NAME,
  description: "Live translation and transcription from Russian to English",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="antialiased site-body" suppressHydrationWarning>
        <Script
          id="theme-init"
          strategy="beforeInteractive"
          dangerouslySetInnerHTML={{ __html: themeInitScript }}
        />
        <Providers>
          <div className="site-shell">{children}</div>
          <SiteFooter />
        </Providers>
      </body>
    </html>
  );
}
