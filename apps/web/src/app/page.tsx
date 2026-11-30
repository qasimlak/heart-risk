import Link from "next/link";
import { MODEL_INFO } from "@/lib/model-info";

export default function HomePage() {
  return (
    <div className="stack-lg">
      <section className="card stack-md">
        <h1>Cardiovascular risk estimate that stays on your device</h1>
        <p>
          <strong>heart-risk</strong> estimates 10-year and 30-year
          cardiovascular risk using the peer-reviewed American Heart Association
          PREVENT base equations. Every calculation runs locally in your
          browser; your health measurements are never sent to a server.
        </p>
        <p className="callout">
          This tool provides an educational statistical estimate based on group
          averages. It is <strong>not a diagnosis</strong> and does not replace
          clinical care.
        </p>
        <div className="action-row">
          <Link href="/assess" className="btn btn-primary">
            Start guided assessment
          </Link>
          <Link href="/method" className="btn btn-secondary">
            Read method and limits
          </Link>
        </div>
      </section>

      <section className="card stack-md">
        <h2>What numbers you will need</h2>
        <p>
          The guided three-step assessment uses routine check-up values rather
          than specialist hospital imaging:
        </p>
        <ul>
          <li>
            <strong>About you:</strong> age (30–79 years for 10-year estimates;
            30–59 years for 30-year estimates), sex, and whether cardiovascular
            disease is already present.
          </li>
          <li>
            <strong>Check-up numbers:</strong> systolic blood pressure (mmHg),
            total cholesterol and HDL cholesterol (mg/dL or mmol/L), height and
            weight (or BMI), and kidney function (eGFR).
          </li>
          <li>
            <strong>History:</strong> current blood pressure or statin
            medication use, diabetes history, and smoking status.
          </li>
        </ul>
      </section>

      <section className="card card--subtle stack-md">
        <h2>How privacy and integrity work</h2>
        <ul>
          <li>
            <strong>Zero server transmission:</strong> assessment entries stay
            strictly inside your browser tab.
          </li>
          <li>
            <strong>Verified equations:</strong> coefficients ship as plain JSON
            checked with a SHA-256 digest before running. Model{" "}
            <code>{MODEL_INFO.modelId}</code>{" "}
            <code>v{MODEL_INFO.modelVersion}</code>.
          </li>
          <li>
            <strong>No third-party scripts:</strong> typography is self-hosted
            with no trackers, advertising, or external font requests.
          </li>
        </ul>
        <div>
          <Link href="/privacy">Read the Privacy notice</Link>
        </div>
      </section>
    </div>
  );
}
