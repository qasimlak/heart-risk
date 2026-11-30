import { readFileSync } from "node:fs";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import type {
  AssessmentInput,
  PreventOutcome,
  TimeHorizon,
} from "../../packages/model-schema/src/index.js";
import {
  estimatePreventRisk,
  loadVerifiedModelPackage,
  mgDlToMmolL,
} from "../../packages/risk-engine/src/index.js";

const RAW_MODEL_JSON = readFileSync(
  "ml/models/prevent-base-v1.0.0.json",
  "utf8",
);
const EXPECTED_FILE_SHA256 = readFileSync(
  "ml/models/prevent-base-v1.0.0.sha256",
  "utf8",
)
  .trim()
  .split(/\s+/)[0];

const OUTCOMES: ReadonlyArray<PreventOutcome> = ["total_cvd", "ascvd", "hf"];

function validAssessmentArb(
  horizon: TimeHorizon,
): fc.Arbitrary<AssessmentInput> {
  const maxAge = horizon === "10yr" ? 79 : 59;
  return fc
    .record({
      ageYears: fc.integer({ min: 30, max: maxAge }),
      sex: fc.constantFrom<"female" | "male">("female", "male"),
      systolicBpMmHg: fc.integer({ min: 90, max: 180 }),
      totalCholMgDl: fc.integer({ min: 130, max: 320 }),
      hdlCholMgDl: fc.integer({ min: 20, max: 100 }),
      bmi: fc.double({
        min: 18.5,
        max: 39.9,
        noNaN: true,
        noDefaultInfinity: true,
      }),
      egfrMlMin: fc.integer({ min: 15, max: 140 }),
      onBpMeds: fc.boolean(),
      onStatin: fc.boolean(),
      hasDiabetes: fc.boolean(),
      isCurrentSmoker: fc.boolean(),
    })
    .filter((r) => r.hdlCholMgDl < r.totalCholMgDl)
    .map((r) => ({
      ageYears: r.ageYears,
      sex: r.sex,
      hasExistingCvd: false,
      systolicBpMmHg: r.systolicBpMmHg,
      totalCholesterol: { value: r.totalCholMgDl, unit: "mg/dL" },
      hdlCholesterol: { value: r.hdlCholMgDl, unit: "mg/dL" },
      bodySize: { mode: "bmi", bmi: r.bmi },
      egfrMlMin: r.egfrMlMin,
      onBpMeds: r.onBpMeds,
      onStatin: r.onStatin,
      hasDiabetes: r.hasDiabetes,
      isCurrentSmoker: r.isCurrentSmoker,
    }));
}

describe("PREVENT engine invariants (REQ-005, REQ-007)", async () => {
  const model = await loadVerifiedModelPackage(
    RAW_MODEL_JSON,
    EXPECTED_FILE_SHA256,
  );

  it("produces probabilities strictly in [0, 1] across both 10yr and 30yr horizons", () => {
    for (const horizon of ["10yr", "30yr"] as const) {
      fc.assert(
        fc.property(validAssessmentArb(horizon), (input) => {
          const result = estimatePreventRisk(model, input, { horizon });
          expect(result.eligible).toBe(true);
          if (result.eligible) {
            for (const outcome of OUTCOMES) {
              const pred = result.outcomes[outcome];
              expect(Number.isFinite(pred.risk)).toBe(true);
              expect(pred.risk).toBeGreaterThanOrEqual(0);
              expect(pred.risk).toBeLessThanOrEqual(1);
              expect(pred.riskRounded).toBeGreaterThanOrEqual(0);
              expect(pred.riskRounded).toBeLessThanOrEqual(1);
              expect(pred.factors).toHaveLength(8);
            }
          }
        }),
        { numRuns: 150 },
      );
    }
  });

  it("is strictly deterministic for identical inputs (REQ-007)", () => {
    fc.assert(
      fc.property(validAssessmentArb("10yr"), (input) => {
        const a = estimatePreventRisk(model, input, { horizon: "10yr" });
        const b = estimatePreventRisk(model, structuredClone(input), {
          horizon: "10yr",
        });
        expect(a).toEqual(b);
      }),
      { numRuns: 100 },
    );
  });

  it("remains invariant when equivalent cholesterol values are provided in mg/dL or mmol/L", () => {
    fc.assert(
      fc.property(
        validAssessmentArb("10yr").filter(
          (i) =>
            mgDlToMmolL(i.totalCholesterol.value) >= 3.36 &&
            mgDlToMmolL(i.totalCholesterol.value) <= 8.28 &&
            mgDlToMmolL(i.hdlCholesterol.value) >= 0.52 &&
            mgDlToMmolL(i.hdlCholesterol.value) <= 2.59,
        ),
        (mgInput) => {
          const mmolInput: AssessmentInput = {
            ...mgInput,
            totalCholesterol: {
              value: mgDlToMmolL(mgInput.totalCholesterol.value),
              unit: "mmol/L",
            },
            hdlCholesterol: {
              value: mgDlToMmolL(mgInput.hdlCholesterol.value),
              unit: "mmol/L",
            },
          };

          const mgRes = estimatePreventRisk(model, mgInput, {
            horizon: "10yr",
          });
          const mmolRes = estimatePreventRisk(model, mmolInput, {
            horizon: "10yr",
          });
          expect(mgRes.eligible).toBe(true);
          expect(mmolRes.eligible).toBe(true);
          if (mgRes.eligible && mmolRes.eligible) {
            for (const outcome of OUTCOMES) {
              expect(
                Math.abs(
                  mgRes.outcomes[outcome].risk - mmolRes.outcomes[outcome].risk,
                ),
              ).toBeLessThan(1e-12);
            }
          }
        },
      ),
      { numRuns: 100 },
    );
  });
});
