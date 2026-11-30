import Link from "next/link";

export default function NotFoundPage() {
  return (
    <section className="card stack-md">
      <h1>Page not found</h1>
      <p>
        The page you requested could not be found. Check the address or continue
        using one of the sections below.
      </p>
      <div className="action-row">
        <Link href="/" className="btn btn-primary">
          Go to Home
        </Link>
        <Link href="/assess" className="btn btn-secondary">
          Start assessment
        </Link>
      </div>
    </section>
  );
}
