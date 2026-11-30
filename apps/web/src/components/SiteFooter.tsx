import Link from "next/link";
import { MODEL_INFO } from "@/lib/model-info";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <nav className="footer-links no-print" aria-label="Footer navigation">
        <Link href="/">Home</Link>
        <Link href="/assess">Assessment</Link>
        <Link href="/method">Method</Link>
        <Link href="/privacy">Privacy</Link>
        <Link href="/accessibility">Accessibility</Link>
        <Link href="/terms">Terms and disclaimer</Link>
      </nav>
      <p className="tabular-nums">
        Educational risk estimate only — not a medical diagnosis. Model:{" "}
        <code>{MODEL_INFO.modelId}</code>{" "}
        <code>v{MODEL_INFO.modelVersion}</code> (last reviewed{" "}
        {MODEL_INFO.lastReviewedDate}).
      </p>
    </footer>
  );
}
