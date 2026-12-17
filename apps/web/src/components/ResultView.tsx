"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import type { RankedRiskFactor } from "@heart-risk/risk-engine";
import {
  clearStoredAssessment,
  readStoredAssessment,
  subscribeAssessment,
  type StoredAssessmentRecord,
} from "@/lib/assessment-session";
import { EMERGENCY_NOTICE_TEXT, MODEL_INFO } from "@/lib/model-info";
import { IconArray100 } from "./IconArray100";

export interface ResultViewProps {
  initialRecord?: StoredAssessmentRecord | null;
}

function formatBoolYesNo(value: boolean): string {
  return value ? "Yes" : "No";
}

function formatBodySizeSummary(record: StoredAssessmentRecord): string {
  const { bodySize } = record.input;
  if (bodySize.mode === "bmi") {
    return `${String(bodySize.bmi)} kg/m2 (entered BMI)`;
  }
  const weightText = `${String(bodySize.weight.value)} ${bodySize.weight.unit}`;
  const heightText =
    bodySize.height.unit === "cm"
      ? `${String(bodySize.height.cm)} cm`
      : `${String(bodySize.height.feet)} ft ${String(bodySize.height.inches)} in`;
  const computedBmi = record.result.eligible
    ? ` -> ${record.result.normalizedInput.bmi.toFixed(1)} kg/m2`
    : "";
  return `${weightText}, ${heightText}${computedBmi}`;
}

function describeFactor(factor: RankedRiskFactor): string {
  const absPp = Math.abs(factor.riskDeltaPercentagePoints).toFixed(1);
  if (factor.direction === "increases_risk") {
    return `Associated with a higher statistical estimate (+${absPp} percentage points compared with the reference level).`;
  }
  if (factor.direction === "decreases_risk") {
    return `Associated with a lower statistical estimate (-${absPp} percentage points compared with the reference level).`;
  }
  return "Near the model reference level (minimal difference in this estimate).";
}

export function ResultView({ initialRecord }: ResultViewProps) {
  const storeRecord = useSyncExternalStore(
    subscribeAssessment,
    readStoredAssessment,
    () => null,
  );
  const record = initialRecord !== undefined ? initialRecord : storeRecord;

  if (!record) {
    return (
      <section className="card stack-md">
        <h1>Assessment result</h1>
        <p>
          No active assessment result is currently stored in this tab&apos;s
          memory. Complete the three-step guided assessment to view a local
          statistical risk estimate.
        </p>
        <div>
          <Link href="/assess" className="btn btn-primary">
            Start guided assessment
          </Link>
        </div>
      </section>
    );
  }

  const horizonYears = record.horizon === "10yr" ? 10 : 30;
  const assessedDateDisplay = record.assessedAtIso.slice(0, 10);

  if (!record.result.eligible) {
    return (
      <article className="stack-lg">
        <section className="card stack-md" aria-labelledby="result-heading">
          <h1 id="result-heading">Estimate not applicable</h1>
          <p className="callout">
            Based on the entered details, the AHA PREVENT base equations are{" "}
            <strong>not applicable</strong>. No numeric cardiovascular risk
            estimate is shown.
          </p>
          <p>
            This outcome occurs when an individual sits outside the validated{" "}
            {horizonYears}-year age range or already reports cardiovascular
            disease. Consult a healthcare clinician for individual clinical
            guidance.
          </p>

          <h2>Reasons identified</h2>
          <ul>
            {record.result.reasons.map((reason) => (
              <li key={reason.code}>{reason.message}</li>
            ))}
          </ul>

          <div className="action-row no-print">
            <Link href="/assess" className="btn btn-primary">
              Start a new assessment
            </Link>
            <Link href="/method" className="btn btn-secondary">
              Review Method and limits
            </Link>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => clearStoredAssessment()}
            >
              Clear result from tab
            </button>
          </div>
        </section>

        <section className="card card--subtle stack-sm">
          <h2>Model information &amp; disclaimer</h2>
          <p className="tabular-nums">
            Date: {assessedDateDisplay} | Model:{" "}
            <code>
              {record.result.modelMetadata.modelId} v
              {record.result.modelMetadata.modelVersion}
            </code>{" "}
            | Last reviewed: {record.result.modelMetadata.lastReviewedDate}
          </p>
          <p>
            Educational tool only — not a medical diagnosis.{" "}
            {EMERGENCY_NOTICE_TEXT}
          </p>
        </section>
      </article>
    );
  }

  const { outcomes, modelMetadata } = record.result;
  const primary = outcomes.total_cvd;
  const in100Count = Math.round(primary.risk * 100);
  const topFactors = primary.factors.filter((f) => f.direction !== "neutral");
  const displayedFactors = (
    topFactors.length > 0 ? topFactors : primary.factors
  ).slice(0, 5);

  return (
    <article className="stack-lg">
      {/* 1. Single-sentence risk estimate with time horizon */}
      <section className="card stack-md" aria-labelledby="estimate-heading">
        <h1 id="estimate-heading">Your cardiovascular risk estimate</h1>
        <p className="estimate-lead tabular-nums">
          Over the next <strong>{horizonYears} years</strong>, about{" "}
          <strong>{in100Count} in 100</strong> people with similar check-up
          numbers are estimated to experience a cardiovascular event (
          <strong>{primary.riskPercentRounded.toFixed(1)}%</strong>).
        </p>
        <p className="callout">
          This is an educational statistical <strong>estimate</strong> derived
          from group averages — it is <strong>not a diagnosis</strong> and
          cannot predict what happens to one individual.
        </p>

        {/* 2. 100-person icon array */}
        <IconArray100
          highlightedCount={in100Count}
          horizonYears={horizonYears}
        />

        <div
          className="table-wrap"
          tabIndex={0}
          role="region"
          aria-label="PREVENT base outcomes"
        >
          <table className="data-table">
            <thead>
              <tr>
                <th scope="col">PREVENT Base Outcome ({horizonYears}-year)</th>
                <th scope="col">Estimated risk</th>
                <th scope="col">Rounded rate</th>
              </tr>
            </thead>
            <tbody className="tabular-nums">
              <tr>
                <td>Total cardiovascular disease (Total CVD)</td>
                <td>{outcomes.total_cvd.riskPercentRounded.toFixed(1)}%</td>
                <td>{Math.round(outcomes.total_cvd.risk * 100)} in 100</td>
              </tr>
              <tr>
                <td>Atherosclerotic CVD (ASCVD)</td>
                <td>{outcomes.ascvd.riskPercentRounded.toFixed(1)}%</td>
                <td>{Math.round(outcomes.ascvd.risk * 100)} in 100</td>
              </tr>
              <tr>
                <td>Heart failure (HF)</td>
                <td>{outcomes.hf.riskPercentRounded.toFixed(1)}%</td>
                <td>{Math.round(outcomes.hf.risk * 100)} in 100</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* 3. Short ranked list of influencing factors */}
      <section className="card stack-md" aria-labelledby="factors-heading">
        <h2 id="factors-heading">What influenced this estimate</h2>
        <p className="text-muted">
          Factors below are ranked by how much shifting each measurement toward
          the equation reference point changes the statistical Total CVD
          estimate. Rankings reflect statistical associations, not guaranteed
          individual changes.
        </p>
        <ol className="factor-list">
          {displayedFactors.map((factor) => (
            <li key={factor.id} className="factor-item">
              <div className="factor-item__header">
                <strong>{factor.label}</strong>
                <span className="factor-badge">
                  {factor.category.replace("_", " ")}
                </span>
              </div>
              <p className="tabular-nums">{describeFactor(factor)}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* 4. What this means & what to discuss */}
      <section className="card stack-md" aria-labelledby="next-heading">
        <h2 id="next-heading">What this means and what to do next</h2>
        <p>
          An estimated figure of {in100Count} in 100 means that across 100
          adults with comparable routine measurements, roughly {in100Count}{" "}
          might experience cardiovascular disease over {horizonYears} years,
          while roughly {100 - in100Count} would not. Population equations do
          not capture family genetics, imaging results, or changes over time.
        </p>
        <h3>General questions for a clinician visit</h3>
        <ul>
          <li>
            Are repeated blood pressure, cholesterol, and kidney measurements in
            range for my broader medical history?
          </li>
          <li>
            Which evidence-based preventive habits or monitoring checks make the
            most sense at this stage?
          </li>
          <li>
            How should non-equation context (such as family history or symptoms)
            be weighed alongside this population estimate?
          </li>
        </ul>
        <h3>Reputable public health information</h3>
        <ul>
          <li>
            <a
              href="https://www.heart.org"
              target="_blank"
              rel="noopener noreferrer"
            >
              American Heart Association (heart.org)
            </a>
          </li>
          <li>
            <a
              href="https://www.cdc.gov/heart-disease/"
              target="_blank"
              rel="noopener noreferrer"
            >
              CDC — Heart Disease Information
            </a>
          </li>
          <li>
            <a
              href="https://www.nhs.uk/conditions/cardiovascular-disease/"
              target="_blank"
              rel="noopener noreferrer"
            >
              NHS — Cardiovascular Disease Overview
            </a>
          </li>
        </ul>
      </section>

      {/* 5. Print summary, entered inputs, model metadata, and limits */}
      <section
        className="card stack-md print-summary"
        aria-labelledby="summary-heading"
      >
        <h2 id="summary-heading">Printable summary &amp; model limits</h2>
        <div className="action-row no-print">
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => window.print()}
          >
            Print or save summary
          </button>
          <Link href="/assess" className="btn btn-secondary">
            Start new assessment
          </Link>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => clearStoredAssessment()}
          >
            Clear result from tab
          </button>
        </div>

        <div
          className="table-wrap"
          tabIndex={0}
          role="region"
          aria-label="PREVENT base outcomes"
        >
          <table className="data-table tabular-nums">
            <tbody>
              <tr>
                <th scope="row">Assessment date</th>
                <td>{assessedDateDisplay}</td>
              </tr>
              <tr>
                <th scope="row">Time horizon &amp; sex</th>
                <td>
                  {horizonYears}-year ({record.input.sex})
                </td>
              </tr>
              <tr>
                <th scope="row">Age &amp; existing CVD</th>
                <td>
                  {record.input.ageYears} years; existing CVD:{" "}
                  {formatBoolYesNo(record.input.hasExistingCvd)}
                </td>
              </tr>
              <tr>
                <th scope="row">Systolic blood pressure</th>
                <td>{record.input.systolicBpMmHg} mmHg</td>
              </tr>
              <tr>
                <th scope="row">Total &amp; HDL cholesterol</th>
                <td>
                  Total {record.input.totalCholesterol.value}{" "}
                  {record.input.totalCholesterol.unit}; HDL{" "}
                  {record.input.hdlCholesterol.value}{" "}
                  {record.input.hdlCholesterol.unit}
                </td>
              </tr>
              <tr>
                <th scope="row">Body size</th>
                <td>{formatBodySizeSummary(record)}</td>
              </tr>
              <tr>
                <th scope="row">Kidney function (eGFR)</th>
                <td>{record.input.egfrMlMin} mL/min/1.73m2</td>
              </tr>
              <tr>
                <th scope="row">Treatments &amp; history</th>
                <td>
                  BP meds: {formatBoolYesNo(record.input.onBpMeds)}; Statin:{" "}
                  {formatBoolYesNo(record.input.onStatin)}; Diabetes:{" "}
                  {formatBoolYesNo(record.input.hasDiabetes)}; Current smoking:{" "}
                  {formatBoolYesNo(record.input.isCurrentSmoker)}
                </td>
              </tr>
              <tr>
                <th scope="row">Model version &amp; review</th>
                <td>
                  <code>{modelMetadata.modelId}</code>{" "}
                  <code>v{modelMetadata.modelVersion}</code> (last reviewed{" "}
                  {modelMetadata.lastReviewedDate}; verified SHA-256{" "}
                  <code>{MODEL_INFO.expectedFileSha256.slice(0, 12)}...</code>)
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <p className="text-muted">
          <strong>Disclaimers &amp; limits:</strong> Educational statistical
          estimate only — not a medical diagnosis or treatment plan. V1 uses AHA
          PREVENT base equations without HbA1c, UACR, or SDI.{" "}
          {EMERGENCY_NOTICE_TEXT} Read full validation and limitations on the{" "}
          <Link href="/method">Method page</Link>.
        </p>
      </section>
    </article>
  );
}
