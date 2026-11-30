import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type {
  AssessmentInput,
  CholesterolUnit,
  PreventOutcome,
  Sex,
  TimeHorizon,
} from "../../packages/model-schema/src/index.js";
import { sha256Hex } from "../../packages/model-schema/src/index.js";
import {
  estimatePreventRisk,
  loadVerifiedModelPackage,
} from "../../packages/risk-engine/src/index.js";

interface ParityCase {
  id: string;
  horizon: TimeHorizon;
  units: CholesterolUnit;
  input: {
    ageYears: number;
    sex: Sex;
    systolicBpMmHg: number;
    totalCholesterol: number;
    hdlCholesterol: number;
    bmi: number;
    egfrMlMin: number;
    hasDiabetes: boolean;
    isCurrentSmoker: boolean;
    onBpMeds: boolean;
    onStatin: boolean;
  };
  expectedRounded: Record<PreventOutcome, number>;
  expectedUnrounded: Record<PreventOutcome, number>;
}

interface ParityFixtureFile {
  generatedAt: string;
  preventrVersion: string;
  model: string;
  caseCount: number;
  cases: ParityCase[];
}

const RAW_MODEL_JSON = readFileSync(
  "ml/models/prevent-base-v1.0.0.json",
  "utf8",
);
const MODEL_FILE_SHA = readFileSync(
  "ml/models/prevent-base-v1.0.0.sha256",
  "utf8",
)
  .trim()
  .split(/\s+/)[0];

const RAW_FIXTURES = readFileSync(
  "tests/parity/fixtures/preventr-reference.json",
  "utf8",
);
const EXPECTED_FIXTURE_SHA = readFileSync(
  "tests/parity/fixtures/preventr-reference.sha256",
  "utf8",
)
  .trim()
  .split(/\s+/)[0];

const OUTCOMES: ReadonlyArray<PreventOutcome> = ["total_cvd", "ascvd", "hf"];
const PARITY_TOLERANCE = 0.0001;

describe("differential parity against R preventr (REQ-004)", async () => {
  const actualFixtureSha = await sha256Hex(RAW_FIXTURES);
  const fixtures = JSON.parse(RAW_FIXTURES) as ParityFixtureFile;
  const model = await loadVerifiedModelPackage(RAW_MODEL_JSON, MODEL_FILE_SHA);

  it("verifies parity fixture file checksum and minimum test vector count (>= 200)", () => {
    expect(actualFixtureSha).toBe(EXPECTED_FIXTURE_SHA);
    expect(fixtures.preventrVersion).toBe("0.12.2");
    expect(fixtures.caseCount).toBe(fixtures.cases.length);
    expect(fixtures.cases.length).toBeGreaterThanOrEqual(200);
  });

  it("matches preventr base equations within 0.0001 absolute probability across all vectors", () => {
    let maxUnroundedDiff = 0;

    for (const c of fixtures.cases) {
      const input: AssessmentInput = {
        ageYears: c.input.ageYears,
        sex: c.input.sex,
        hasExistingCvd: false,
        systolicBpMmHg: c.input.systolicBpMmHg,
        totalCholesterol: {
          value: c.input.totalCholesterol,
          unit: c.units,
        },
        hdlCholesterol: {
          value: c.input.hdlCholesterol,
          unit: c.units,
        },
        bodySize: { mode: "bmi", bmi: c.input.bmi },
        egfrMlMin: c.input.egfrMlMin,
        onBpMeds: c.input.onBpMeds,
        onStatin: c.input.onStatin,
        hasDiabetes: c.input.hasDiabetes,
        isCurrentSmoker: c.input.isCurrentSmoker,
      };

      const res = estimatePreventRisk(model, input, { horizon: c.horizon });
      expect(res.eligible, `Case ${c.id} expected eligible`).toBe(true);
      if (!res.eligible) continue;

      for (const outcome of OUTCOMES) {
        const pred = res.outcomes[outcome];
        const expectedUnrounded = c.expectedUnrounded[outcome];
        const diff = Math.abs(pred.risk - expectedUnrounded);
        if (diff > maxUnroundedDiff) {
          maxUnroundedDiff = diff;
        }
        expect(
          diff,
          `Case ${c.id} (${c.horizon} ${c.input.sex} ${outcome}) unrounded diff ${String(diff)} exceeded ${String(PARITY_TOLERANCE)}`,
        ).toBeLessThanOrEqual(PARITY_TOLERANCE);

        expect(
          pred.riskRounded,
          `Case ${c.id} (${c.horizon} ${c.input.sex} ${outcome}) rounded mismatch`,
        ).toBe(c.expectedRounded[outcome]);
      }
    }

    expect(maxUnroundedDiff).toBeLessThanOrEqual(1e-9);
  });
});
