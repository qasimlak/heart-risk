import type { Metadata } from "next";
import Link from "next/link";
import { EMERGENCY_NOTICE_TEXT } from "@/lib/model-info";

export const metadata: Metadata = {
  title: "Terms and disclaimer",
  description:
    "Educational scope, clinical disclaimer, emergency guidance, and software/model licencing.",
};

export default function TermsPage() {
  return (
    <article className="card stack-md">
      <h1>Terms and disclaimer</h1>
      <p className="callout">
        <strong>Medical disclaimer:</strong> {EMERGENCY_NOTICE_TEXT}
      </p>

      <h2>Educational estimate only</h2>
      <p>
        This software calculates statistical population estimates from published
        cardiovascular risk equations for educational exploration. It is{" "}
        <strong>not a medical device, medical advice, or a diagnosis</strong>,
        and using it does not create a clinician-patient relationship.
      </p>
      <p>
        Always consult a qualified healthcare professional before starting,
        changing, or stopping any medication or clinical plan.
      </p>

      <h2>Limits of equation scope</h2>
      <p>
        Outputs return &ldquo;not applicable&rdquo; outside published age bands
        or when existing cardiovascular disease is reported. Additional bounds
        and assumptions are documented on the{" "}
        <Link href="/method">Method page</Link>.
      </p>

      <h2>Licencing</h2>
      <p>
        Application source code is provided &ldquo;as is&rdquo; without warranty
        under the MIT Licence. Equation definitions follow the published AHA
        PREVENT base model, independently cross-checked against{" "}
        <code>preventr</code> (MIT licence).
      </p>
    </article>
  );
}
