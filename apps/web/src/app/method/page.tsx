import type { Metadata } from "next";
import { MODEL_INFO } from "@/lib/model-info";

export const metadata: Metadata = {
  title: "Method and validation",
  description:
    "Sources, AHA PREVENT equations, valid clinical ranges, differential parity verification, and limitations.",
};

export default function MethodPage() {
  return (
    <article className="stack-lg">
      <section className="card stack-md">
        <h1>Method, formulas, and limits</h1>
        <p>
          Version 1 uses the published{" "}
          <strong>AHA PREVENT base logistic equations</strong> to estimate
          10-year and 30-year probability of total cardiovascular disease (Total
          CVD), atherosclerotic cardiovascular disease (ASCVD), and heart
          failure (HF) for adults without known existing cardiovascular disease.
        </p>
        <p>
          Outputs are statistical estimates derived from pooled cohorts,{" "}
          <strong>not a diagnosis</strong>. Individual outcomes depend on many
          clinical factors beyond the base predictors.
        </p>
      </section>

      <section className="card stack-md">
        <h2>Source and verification</h2>
        <ul>
          <li>
            <strong>Primary publication:</strong> {MODEL_INFO.citation} DOI:{" "}
            <code>{MODEL_INFO.doi}</code>
          </li>
          <li>
            <strong>Reference oracle:</strong> R package{" "}
            <code>{MODEL_INFO.referenceImplementation}</code>
          </li>
          <li>
            <strong>Differential parity:</strong> verified across 240 test
            vectors (720 outcome predictions covering both horizons, female and
            male equations, spline knots, and mg/dL &amp; mmol/L inputs) with
            maximum unrounded probability difference &le; <code>1e-9</code>{" "}
            (tolerance <code>0.0001</code>).
          </li>
          <li>
            <strong>Integrity format:</strong> plain JSON verified in the
            browser via Web Crypto SHA-256 (<code>.pkl</code> files are banned
            from the repository and build).
          </li>
        </ul>
      </section>

      <section className="card stack-md">
        <h2>Eligibility and validated bounds</h2>
        <div
          className="table-wrap"
          tabIndex={0}
          role="region"
          aria-label="Eligibility and validated bounds"
        >
          <table className="data-table">
            <thead>
              <tr>
                <th scope="col">Input</th>
                <th scope="col">Valid range</th>
                <th scope="col">Notes</th>
              </tr>
            </thead>
            <tbody className="tabular-nums">
              <tr>
                <td>Age (10-year horizon)</td>
                <td>30–79 years</td>
                <td>Estimates outside range return not applicable</td>
              </tr>
              <tr>
                <td>Age (30-year horizon)</td>
                <td>30–59 years</td>
                <td>30-year equation applies through age 59</td>
              </tr>
              <tr>
                <td>Existing CVD</td>
                <td>None</td>
                <td>
                  Primary prevention only; prior CVD returns not applicable
                </td>
              </tr>
              <tr>
                <td>Systolic blood pressure</td>
                <td>90–180 mmHg</td>
                <td>Piecewise spline knot at 110 mmHg</td>
              </tr>
              <tr>
                <td>Total cholesterol</td>
                <td>130–320 mg/dL (3.36–8.28 mmol/L)</td>
                <td>Converted via factor 0.02586 when entered in mg/dL</td>
              </tr>
              <tr>
                <td>HDL cholesterol</td>
                <td>20–100 mg/dL (0.52–2.59 mmol/L)</td>
                <td>Must be strictly lower than total cholesterol</td>
              </tr>
              <tr>
                <td>Body mass index (BMI)</td>
                <td>18.5–39.9 kg/m2</td>
                <td>Computed directly from weight and height if preferred</td>
              </tr>
              <tr>
                <td>Kidney function (eGFR)</td>
                <td>15–140 mL/min/1.73m2</td>
                <td>Piecewise spline knot at 60 mL/min/1.73m2</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section className="card stack-md">
        <h2>Limitations and scope</h2>
        <ul>
          <li>
            Version 1 implements the base equations only; optional biomarkers
            (HbA1c, urine albumin-to-creatinine ratio) and Social Deprivation
            Index (SDI) are not included.
          </li>
          <li>
            Factor rankings reflect single-factor comparisons against centered
            reference points and do not imply causal treatment effects.
          </li>
          <li>
            Clinician review is required before using wording or presentation in
            live public healthcare workflows.
          </li>
        </ul>
      </section>

      <section className="card card--subtle stack-md">
        <h2>Model package metadata &amp; changelog</h2>
        <ul className="tabular-nums">
          <li>
            <strong>Model ID:</strong> <code>{MODEL_INFO.modelId}</code>
          </li>
          <li>
            <strong>Model version:</strong>{" "}
            <code>{MODEL_INFO.modelVersion}</code> (published{" "}
            {MODEL_INFO.publishedDate}; last reviewed{" "}
            {MODEL_INFO.lastReviewedDate})
          </li>
          <li>
            <strong>Package SHA-256:</strong>{" "}
            <code>{MODEL_INFO.expectedFileSha256}</code>
          </li>
          <li>
            <strong>v1.0.0:</strong> Initial Phase 1 export of AHA PREVENT
            10-year and 30-year base equations verified against{" "}
            <code>preventr 0.12.2</code>.
          </li>
        </ul>
      </section>
    </article>
  );
}
