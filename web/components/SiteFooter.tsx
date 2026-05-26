"use client";

import { ThemeToggle } from "@/components/ThemeToggle";

export function SiteFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className="site-footer">
      <div className="site-footer__wrap mx-auto max-w-6xl px-6">
        <div className="site-footer__squiggle" aria-hidden="true" />
        <div className="site-footer__inner">
        <p className="site-footer__copy">
          © {year} Can &amp; String
        </p>
        <ThemeToggle />
        </div>
      </div>
    </footer>
  );
}
