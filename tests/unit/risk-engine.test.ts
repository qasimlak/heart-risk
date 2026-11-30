import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { AssessmentInput } from "../../packages/model-schema/src/index.js";
import {
  ModelIntegrityError,
  assertModelPackageStructure,
  checkPreventEligibility,
  cholesterolToMgDl,
  cholesterolToMmolL,
  cmToFeetInches,
  computeBmi,
  estimatePreventRisk,
  feetInchesToCm,
  heightToCm,
  kgToLb,
  lbToKg,
  loadVerifiedModelPackage,
  logisticProbability,
  mgDlToMmolL,
  mmolLToMgDl,
  predictPreventOutcome,
  roundHalfUp,
  weightToKg,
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

function makeValidInput(
  overrides: Partial<AssessmentInput> = {},
): AssessmentInput {
  return {
    ageYears: 52,
    sex: "female",
    hasExistingCvd: false,
    systolicBpMmHg: 132,
    totalCholesterol: { value: 210, unit: "mg/dL" },
    hdlCholesterol: { value: 52, unit: "mg/dL" },
    bodySize: { mode: "bmi", bmi: 27.5 },
    egfrMlMin: 88,
    onBpMeds: false,
    onStatin: false,
    hasDiabetes: false,
    isCurrentSmoker: false,
    ...overrides,
  };
}

describe("units and conversions", () => {
  it("converts cholesterol units cleanly", () => {
    expect(mgDlToMmolL(200)).toBeCloseTo(5.172, 6);
    expect(mmolLToMgDl(5.172)).toBeCloseTo(200, 6);
    expect(cholesterolToMmolL({ value: 5.2, unit: "mmol/L" })).toBe(5.2);
    expect(cholesterolToMmolL({ value: 200, unit: "mg/dL" })).toBeCloseTo(
      5.172,
      6,
    );
    expect(cholesterolToMgDl({ value: 200, unit: "mg/dL" })).toBe(200);
    expect(cholesterolToMgDl({ value: 5.172, unit: "mmol/L" })).toBeCloseTo(
      200,
      6,
    );
  });

  it("converts weight, height, and computes BMI across modes", () => {
    expect(lbToKg(154)).toBeCloseTo(69.85322498, 6);
    expect(kgToLb(lbToKg(154))).toBeCloseTo(154, 10);
    expect(weightToKg({ value: 70, unit: "kg" })).toBe(70);
    expect(weightToKg({ value: 154, unit: "lb" })).toBeCloseTo(69.85322498, 6);

    const cm = feetInchesToCm(5, 9);
    expect(cm).toBeCloseTo(175.26, 6);
    const roundTrip = cmToFeetInches(cm);
    expect(roundTrip.feet).toBe(5);
    expect(roundTrip.inches).toBeCloseTo(9, 6);
    expect(cmToFeetInches(152.4)).toEqual({ feet: 5, inches: 0 });
    expect(heightToCm({ unit: "cm", cm: 170 })).toBe(170);
    expect(heightToCm({ unit: "ft_in", feet: 5, inches: 9 })).toBeCloseTo(
      175.26,
      6,
    );

    expect(computeBmi({ mode: "bmi", bmi: 24.3 })).toBe(24.3);
    expect(
      computeBmi({
        mode: "measurements",
        weight: { value: 75, unit: "kg" },
        height: { unit: "cm", cm: 175 },
      }),
    ).toBeCloseTo(75 / (1.75 * 1.75), 8);
    expect(
      computeBmi({
        mode: "measurements",
        weight: { value: 165, unit: "lb" },
        height: { unit: "ft_in", feet: 5, inches: 10 },
      }),
    ).toBeCloseTo(23.67, 2);
  });

  it("rounds half-up matching preventr and guards invalid precision", () => {
    expect(roundHalfUp(0.1235, 3)).toBe(0.124);
    expect(roundHalfUp(0.1234, 3)).toBe(0.123);
    expect(roundHalfUp(1.5, 0)).toBe(2);
    expect(roundHalfUp(0.1234567890124, 12)).toBe(0.123456789012);
    expect(roundHalfUp(-1.235, 3)).toBe(-1.235);
    expect(roundHalfUp(-1.2355, 3)).toBe(-1.236);
    expect(roundHalfUp(-0.0001, 3)).toBe(0);
    expect(Object.is(roundHalfUp(-0, 3), 0)).toBe(true);
    expect(Object.is(roundHalfUp(0, 0), 0)).toBe(true);
    expect(() => roundHalfUp(0.5, -1)).toThrow(/integer between 0 and 12/);
    expect(() => roundHalfUp(0.5, 13)).toThrow(RangeError);
    expect(() => roundHalfUp(0.5, 1.5)).toThrow(RangeError);
  });
});

describe("verified model loader", () => {
  it("loads and verifies the PREVENT package JSON with and without expected file SHA-256", async () => {
    const pkgWithSha = await loadVerifiedModelPackage(
      RAW_MODEL_JSON,
      EXPECTED_FILE_SHA256,
    );
    const pkgWithoutSha = await loadVerifiedModelPackage(RAW_MODEL_JSON);

    expect(pkgWithSha.modelId).toBe("aha-prevent-base");
    expect(pkgWithoutSha.checksum.digest).toBe(pkgWithSha.checksum.digest);
    expect(assertModelPackageStructure(pkgWithSha).modelVersion).toBe("1.0.0");
  });

  it("rejects tampered JSON or mismatched file digest", async () => {
    await expect(
      loadVerifiedModelPackage(RAW_MODEL_JSON, "0".repeat(64)),
    ).rejects.toThrow(ModelIntegrityError);

    const parsed = JSON.parse(RAW_MODEL_JSON) as Record<string, unknown>;
    parsed["modelVersion"] = "9.9.9";
    await expect(
      loadVerifiedModelPackage(JSON.stringify(parsed)),
    ).rejects.toThrow(ModelIntegrityError);
  });
});

describe("eligibility gate (REQ-008)", () => {
  it("accepts valid 10yr and 30yr inputs including mmol/L boundary values", async () => {
    const model = await loadVerifiedModelPackage(
      RAW_MODEL_JSON,
      EXPECTED_FILE_SHA256,
    );

    const ok10 = checkPreventEligibility(makeValidInput({ ageYears: 79 }));
    expect(ok10.eligible).toBe(true);
    if (ok10.eligible) {
      expect(ok10.horizon).toBe("10yr");
      expect(ok10.input.hasExistingCvd).toBe(false);
    }

    const ok30WithoutModel = checkPreventEligibility(
      makeValidInput({ ageYears: 59 }),
      "30yr",
    );
    expect(ok30WithoutModel.eligible).toBe(true);

    const okMmol = checkPreventEligibility(
      makeValidInput({
        ageYears: 30,
        totalCholesterol: { value: 3.36, unit: "mmol/L" },
        hdlCholesterol: { value: 0.52, unit: "mmol/L" },
        systolicBpMmHg: 90,
        bodySize: { mode: "bmi", bmi: 18.5 },
        egfrMlMin: 15,
      }),
      "30yr",
      model,
    );
    expect(okMmol.eligible).toBe(true);
    if (okMmol.eligible) {
      expect(okMmol.input.totalCholesterolMmolL).toBe(3.36);
      expect(okMmol.input.hdlCholesterolMmolL).toBe(0.52);
    }
  });

  it("returns not_applicable with clear codes and messages for every ineligible condition", async () => {
    const model = await loadVerifiedModelPackage(RAW_MODEL_JSON);

    const cvd = checkPreventEligibility(
      makeValidInput({ hasExistingCvd: true }),
      "10yr",
      model,
    );
    expect(cvd.eligible).toBe(false);
    if (!cvd.eligible) {
      expect(cvd.status).toBe("not_applicable");
      expect(cvd.reasons[0]?.code).toBe("EXISTING_CVD");
      expect(cvd.reasons[0]?.field).toBe("hasExistingCvd");
      expect(cvd.reasons[0]?.message).toContain("primary prevention");
    }

    const tooYoung = checkPreventEligibility(
      makeValidInput({ ageYears: 29 }),
      "10yr",
    );
    expect(tooYoung.eligible).toBe(false);
    if (!tooYoung.eligible) {
      expect(tooYoung.reasons[0]?.code).toBe("AGE_TOO_LOW");
      expect(tooYoung.reasons[0]?.field).toBe("ageYears");
      expect(tooYoung.reasons[0]?.message).toContain("30");
    }

    const tooOld10 = checkPreventEligibility(
      makeValidInput({ ageYears: 80 }),
      "10yr",
    );
    expect(tooOld10.eligible).toBe(false);
    if (!tooOld10.eligible) {
      expect(tooOld10.reasons[0]?.code).toBe("AGE_TOO_HIGH");
      expect(tooOld10.reasons[0]?.message).toContain("10-year");
      expect(tooOld10.reasons[0]?.message).toContain("79");
    }

    const tooOld30 = checkPreventEligibility(
      makeValidInput({ ageYears: 60 }),
      "30yr",
      model,
    );
    expect(tooOld30.eligible).toBe(false);
    if (!tooOld30.eligible) {
      expect(tooOld30.reasons[0]?.code).toBe("AGE_TOO_HIGH");
      expect(tooOld30.reasons[0]?.message).toContain("30-year");
      expect(tooOld30.reasons[0]?.message).toContain("59");
    }

    const badBiomarkers = checkPreventEligibility(
      makeValidInput({
        systolicBpMmHg: 210,
        totalCholesterol: { value: 9.5, unit: "mmol/L" },
        hdlCholesterol: { value: 120, unit: "mg/dL" },
        bodySize: { mode: "bmi", bmi: 44 },
        egfrMlMin: 10,
      }),
      "10yr",
      model,
    );
    expect(badBiomarkers.eligible).toBe(false);
    if (!badBiomarkers.eligible) {
      const byCode = new Map(badBiomarkers.reasons.map((r) => [r.code, r]));
      expect(byCode.get("SBP_OUT_OF_RANGE")?.message).toContain("mmHg");
      expect(byCode.get("TOTAL_CHOL_OUT_OF_RANGE")?.message).toContain(
        "Total cholesterol",
      );
      expect(byCode.get("HDL_CHOL_OUT_OF_RANGE")?.message).toContain(
        "HDL cholesterol",
      );
      expect(byCode.get("BMI_OUT_OF_RANGE")?.message).toContain("Body mass");
      expect(byCode.get("EGFR_OUT_OF_RANGE")?.message).toContain("eGFR");
    }

    const equalChol = checkPreventEligibility(
      makeValidInput({
        totalCholesterol: { value: 50, unit: "mmol/L" },
        hdlCholesterol: { value: 50, unit: "mmol/L" },
      }),
    );
    expect(equalChol.eligible).toBe(false);
    if (!equalChol.eligible) {
      const hdlIssue = equalChol.reasons.find(
        (r) => r.code === "HDL_NOT_LOWER_THAN_TOTAL",
      );
      expect(hdlIssue?.field).toBe("hdlCholesterol");
      expect(hdlIssue?.message).toContain("lower than total cholesterol");
    }
  });
});

describe("PREVENT prediction and factor ranking", () => {
  it("computes 10yr and 30yr risks for female and male adults cleanly", async () => {
    const model = await loadVerifiedModelPackage(
      RAW_MODEL_JSON,
      EXPECTED_FILE_SHA256,
    );

    const lowRiskInput = makeValidInput({
      ageYears: 45,
      sex: "female",
      systolicBpMmHg: 110,
      totalCholesterol: { value: 170, unit: "mg/dL" },
      hdlCholesterol: { value: 60, unit: "mg/dL" },
      bodySize: { mode: "bmi", bmi: 22.5 },
      egfrMlMin: 95,
    });

    const highRiskInput = makeValidInput({
      ageYears: 58,
      sex: "male",
      systolicBpMmHg: 162,
      totalCholesterol: { value: 260, unit: "mg/dL" },
      hdlCholesterol: { value: 36, unit: "mg/dL" },
      bodySize: { mode: "bmi", bmi: 34.5 },
      egfrMlMin: 52,
      onBpMeds: true,
      onStatin: true,
      hasDiabetes: true,
      isCurrentSmoker: true,
    });

    const res10Low = estimatePreventRisk(model, lowRiskInput, {
      horizon: "10yr",
    });
    const res30Low = estimatePreventRisk(model, lowRiskInput, {
      horizon: "30yr",
    });
    const res10High = estimatePreventRisk(model, highRiskInput);

    expect(res10Low.eligible).toBe(true);
    expect(res30Low.eligible).toBe(true);
    expect(res10High.eligible).toBe(true);

    if (res10Low.eligible && res30Low.eligible && res10High.eligible) {
      expect(res30Low.outcomes.total_cvd.risk).toBeGreaterThan(
        res10Low.outcomes.total_cvd.risk,
      );
      expect(res10High.outcomes.total_cvd.risk).toBeGreaterThan(
        res10Low.outcomes.total_cvd.risk,
      );
      expect(res10Low.modelMetadata.checksumSha256).toBe(model.checksum.digest);

      const factors = res10High.outcomes.total_cvd.factors;
      expect(factors).toHaveLength(8);
      for (let i = 1; i < factors.length; i += 1) {
        const prev = factors[i - 1];
        const curr = factors[i];
        if (prev !== undefined && curr !== undefined) {
          expect(Math.abs(prev.riskDelta)).toBeGreaterThanOrEqual(
            Math.abs(curr.riskDelta) - 1e-12,
          );
        }
      }

      const byId = new Map(factors.map((f) => [f.id, f]));
      expect(byId.get("systolic_bp")?.label).toBe("Systolic blood pressure");
      expect(byId.get("systolic_bp")?.category).toBe("modifiable");
      expect(byId.get("non_hdl_cholesterol")?.label).toBe(
        "Non-HDL cholesterol",
      );
      expect(byId.get("non_hdl_cholesterol")?.category).toBe("modifiable");
      expect(byId.get("hdl_cholesterol")?.label).toBe("HDL cholesterol");
      expect(byId.get("bmi")?.label).toBe("Body mass index (BMI)");
      expect(byId.get("diabetes")?.label).toBe("Diabetes history");
      expect(byId.get("diabetes")?.category).toBe("clinical");
      expect(byId.get("egfr")?.label).toBe("Kidney function (eGFR)");
      expect(byId.get("egfr")?.category).toBe("clinical");
      expect(byId.get("age")?.label).toBe("Age");
      expect(byId.get("age")?.category).toBe("non_modifiable");

      const smokingFactor = byId.get("smoking");
      expect(smokingFactor?.label).toBe("Smoking status");
      expect(smokingFactor?.category).toBe("modifiable");
      expect(smokingFactor?.direction).toBe("increases_risk");
      expect(smokingFactor?.logOddsDelta).toBeGreaterThan(0);
      expect(smokingFactor?.riskDeltaPercentagePoints).toBe(
        roundHalfUp((smokingFactor?.riskDelta ?? 0) * 100, 1),
      );

      expect(res10Low.outcomes.total_cvd.riskPercentRounded).toBe(
        roundHalfUp(res10Low.outcomes.total_cvd.risk * 100, 1),
      );
      const protectiveHdl = res10Low.outcomes.total_cvd.factors.find(
        (f) => f.id === "age",
      );
      expect(protectiveHdl?.direction).toBe("decreases_risk");
      expect(protectiveHdl?.riskDelta).toBeLessThan(0);
      expect(protectiveHdl?.logOddsDelta).toBeLessThan(0);

      const hdlDirect = predictPreventOutcome(
        model,
        res10High.normalizedInput,
        "10yr",
        "ascvd",
      );
      expect(hdlDirect.riskRounded).toBe(roundHalfUp(hdlDirect.risk, 3));
    }
  });

  it("handles neutral reference factors, ineligible risk requests, and logistic extreme values", async () => {
    const model = await loadVerifiedModelPackage(RAW_MODEL_JSON);

    const ineligible = estimatePreventRisk(
      model,
      makeValidInput({ ageYears: 20 }),
    );
    expect(ineligible.eligible).toBe(false);
    if (!ineligible.eligible) {
      expect(ineligible.status).toBe("not_applicable");
    }

    const baselineFemale = makeValidInput({
      ageYears: 55,
      sex: "female",
      systolicBpMmHg: 110,
      totalCholesterol: {
        value: 3.5 + 1.3,
        unit: "mmol/L",
      },
      hdlCholesterol: { value: 1.3, unit: "mmol/L" },
      bodySize: { mode: "bmi", bmi: 25 },
      egfrMlMin: 90,
      hasDiabetes: false,
      isCurrentSmoker: false,
    });
    const res = estimatePreventRisk(model, baselineFemale);
    expect(res.eligible).toBe(true);
    if (res.eligible) {
      const ids = res.outcomes.total_cvd.factors.map((f) => f.id);
      expect(ids).toEqual([
        "age",
        "bmi",
        "diabetes",
        "egfr",
        "hdl_cholesterol",
        "non_hdl_cholesterol",
        "smoking",
        "systolic_bp",
      ]);
      expect(
        res.outcomes.total_cvd.factors.every((f) => f.direction === "neutral"),
      ).toBe(true);
    }

    expect(logisticProbability(0)).toBe(0.5);
    expect(logisticProbability(-2)).toBeCloseTo(
      Math.exp(-2) / (1 + Math.exp(-2)),
      12,
    );
    expect(logisticProbability(2)).toBeCloseTo(
      Math.exp(2) / (1 + Math.exp(2)),
      12,
    );
    expect(logisticProbability(-5000)).toBe(0);
    expect(logisticProbability(5000)).toBe(1);
    expect(() => logisticProbability(Number.NaN)).toThrow(/must be finite/);
  });
});
