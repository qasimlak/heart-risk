import Link from "next/link";
import { ThemeToggle } from "./ThemeToggle";

export function SiteHeader() {
  return (
    <header className="site-header no-print">
      <div className="site-header__inner">
        <Link href="/" className="site-brand">
          heart-risk
        </Link>
        <nav className="site-nav" aria-label="Primary navigation">
          <Link href="/assess" className="nav-link">
            Assessment
          </Link>
          <Link href="/method" className="nav-link">
            Method
          </Link>
          <Link href="/privacy" className="nav-link">
            Privacy
          </Link>
          <ThemeToggle />
        </nav>
      </div>
    </header>
  );
}
