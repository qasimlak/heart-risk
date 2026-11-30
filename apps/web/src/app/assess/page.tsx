import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Guided assessment",
  description:
    "Three-step cardiovascular risk assessment calculated entirely inside your browser.",
};

export default function AssessPage() {
  return (
    <section className="card stack-md">
      <h1>Guided assessment</h1>
      <p>
        The interactive three-step assessment form is scheduled for the next
        build step (Issue #25).
      </p>
      <div className="action-row">
        <Link href="/method" className="btn btn-secondary">
          Review Method and limits
        </Link>
        <Link href="/" className="btn btn-secondary">
          Return Home
        </Link>
      </div>
    </section>
  );
}
