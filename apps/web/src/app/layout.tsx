import "@fontsource-variable/inter";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { ServiceWorkerRegistrar } from "@/components/ServiceWorkerRegistrar";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { EMERGENCY_NOTICE_TEXT } from "@/lib/model-info";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "heart-risk — Browser Cardiovascular Risk Estimator",
    template: "%s — heart-risk",
  },
  description:
    "Privacy-first educational cardiovascular risk estimator running entirely in your browser using AHA PREVENT base equations.",
  manifest: "/manifest.webmanifest",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>
        <aside
          className="emergency-notice"
          role="note"
          aria-label="Emergency notice"
        >
          <div className="emergency-notice__inner">{EMERGENCY_NOTICE_TEXT}</div>
        </aside>
        <SiteHeader />
        <main id="main-content" className="page-shell">
          {children}
        </main>
        <SiteFooter />
        <ServiceWorkerRegistrar />
      </body>
    </html>
  );
}
