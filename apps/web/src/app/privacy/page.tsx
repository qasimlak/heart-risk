import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy notice",
  description:
    "Architecture and guarantees: all cardiovascular risk estimates run inside your browser with zero network transmission of health inputs.",
};

export default function PrivacyPage() {
  return (
    <article className="card stack-md">
      <h1>Privacy notice</h1>
      <p>
        <strong>heart-risk</strong> is engineered so that{" "}
        <strong>no health measurement ever reaches a server</strong>. All
        validation and calculations run locally on your device.
      </p>

      <h2>What stays on your device</h2>
      <ul>
        <li>
          Age, sex, blood pressure, cholesterol, height, weight, BMI, eGFR,
          medication answers, diabetes history, and smoking status stay strictly
          in browser memory and your active browser tab&apos;s temporary{" "}
          <code>sessionStorage</code> so you can view or print the Result page.
        </li>
        <li>
          A button on the Result page clears temporary assessment data from{" "}
          <code>sessionStorage</code> immediately. Closing your tab also clears{" "}
          <code>sessionStorage</code>.
        </li>
        <li>
          If you choose a light or dark theme toggle, your theme preference is
          saved locally in browser <code>localStorage</code>.
        </li>
      </ul>

      <h2>What is never collected or loaded</h2>
      <ul>
        <li>No user accounts, logins, forms sent to an API, or databases.</li>
        <li>
          No advertising networks, analytics trackers, or third-party cookies.
        </li>
        <li>
          No third-party scripts or external font CDNs (typography is
          self-hosted directly from this application).
        </li>
      </ul>

      <h2>Same-origin model integrity</h2>
      <p>
        To compute estimates, the browser fetches only the static, public model
        coefficients file over the same origin and verifies its SHA-256 checksum
        locally via the Web Crypto API before any evaluation runs. That request
        contains zero user inputs.
      </p>
    </article>
  );
}
