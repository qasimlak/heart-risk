import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Assessment result",
  description:
    "Educational cardiovascular risk estimate, 100-person icon array, contributing factors, and printable summary.",
};

export default function ResultPage() {
  return (
    <section className="card stack-md">
      <h1>Assessment result</h1>
      <p>
        No active assessment result is stored in this tab. Complete the
        assessment flow once enabled to view an educational estimate here.
      </p>
      <div>
        <Link href="/assess" className="btn btn-primary">
          Go to assessment
        </Link>
      </div>
    </section>
  );
}
