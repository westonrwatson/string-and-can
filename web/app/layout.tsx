import type { Metadata } from "next";
import { SiteFooter } from "@/components/SiteFooter";
import { Providers } from "./providers";
import "./brand-fonts.css";
import "./globals.css";

const themeInitScript = `
(function () {
  try {
    var t = localStorage.getItem("can-and-string-theme");
    if (t === "dark") document.documentElement.setAttribute("data-theme", "dark");
  } catch (e) {}
})();
`;

export const metadata: Metadata = {
  title: "Can & String",
  description: "Live translation and transcription from Russian to English",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        <link rel="preconnect" href="https://api.fontshare.com" crossOrigin="" />
        <link rel="preconnect" href="https://cdn.fontshare.com" crossOrigin="" />
      </head>
      <body className="antialiased site-body">
        <Providers>
          <div className="site-shell">{children}</div>
          <SiteFooter />
        </Providers>
      </body>
    </html>
  );
}
