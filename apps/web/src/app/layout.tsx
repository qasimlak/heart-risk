import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "heart-risk",
  description:
    "Privacy-first cardiovascular risk estimator running entirely in your browser.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <aside
          className="emergency-notice"
          role="note"
          aria-label="Emergency notice"
        >
          For chest pain, pressure or sudden breathlessness, call your local
          emergency number now. Do not use this tool.
        </aside>
        <main className="page-shell">{children}</main>
        <footer className="site-footer">
          <p>
            Educational risk estimate only — not a medical diagnosis. Model
            version: pending Phase 1.
          </p>
        </footer>
      </body>
    </html>
  );
}
