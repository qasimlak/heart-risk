import {
  AssessmentInputSchema,
  PREVENT_LIMITS,
  type AssessmentInput,
  type ModelPackage,
  type Sex,
  type TimeHorizon,
} from "@heart-risk/model-schema";
import { cholesterolToMgDl, cholesterolToMmolL, computeBmi } from "./units.js";

export type EligibilityIssueCode =
  | "EXISTING_CVD"
  | "AGE_TOO_LOW"
  | "AGE_TOO_HIGH"
  | "SBP_OUT_OF_RANGE"
  | "TOTAL_CHOL_OUT_OF_RANGE"
  | "HDL_CHOL_OUT_OF_RANGE"
  | "HDL_NOT_LOWER_THAN_TOTAL"
  | "BMI_OUT_OF_RANGE"
  | "EGFR_OUT_OF_RANGE";

export type EligibilityField =
  | "hasExistingCvd"
  | "ageYears"
  | "systolicBpMmHg"
  | "totalCholesterol"
  | "hdlCholesterol"
  | "bodySize"
  | "egfrMlMin";

export interface EligibilityIssue {
  code: EligibilityIssueCode;
  field: EligibilityField;
  message: string;
}

export interface NormalizedPreventClinicalInput {
  ageYears: number;
  sex: Sex;
  hasExistingCvd: false;
  systolicBpMmHg: number;
  totalCholesterolMgDl: number;
  hdlCholesterolMgDl: number;
  totalCholesterolMmolL: number;
  hdlCholesterolMmolL: number;
  bmi: number;
  egfrMlMin: number;
  onBpMeds: boolean;
  onStatin: boolean;
  hasDiabetes: boolean;
  isCurrentSmoker: boolean;
}

export type EligibilityResult =
  | {
      eligible: true;
      horizon: TimeHorizon;
      input: NormalizedPreventClinicalInput;
    }
  | {
      eligible: false;
      horizon: TimeHorizon;
      status: "not_applicable";
      reasons: EligibilityIssue[];
    };

function inRange(value: number, min: number, max: number): boolean {
  return value >= min && value <= max;
}

/**
 * Checks whether a raw assessment input meets AHA PREVENT eligibility and clinical bounds.
 * Out-of-range inputs return `{ eligible: false, status: "not_applicable", reasons }`.
 */
export function checkPreventEligibility(
  rawInput: AssessmentInput,
  horizon: TimeHorizon = "10yr",
  model?: ModelPackage,
): EligibilityResult {
  const parsed = AssessmentInputSchema.parse(rawInput);
  const reasons: EligibilityIssue[] = [];

  const minAge = model?.eligibility.minAge ?? PREVENT_LIMITS.age.min;
  const maxAge =
    horizon === "10yr"
      ? (model?.eligibility.maxAge10Yr ?? PREVENT_LIMITS.age.max10Yr)
      : (model?.eligibility.maxAge30Yr ?? PREVENT_LIMITS.age.max30Yr);

  if (parsed.hasExistingCvd) {
    reasons.push({
      code: "EXISTING_CVD",
      field: "hasExistingCvd",
      message:
        "AHA PREVENT applies to primary prevention and is not applicable when cardiovascular disease is already present.",
    });
  }

  if (parsed.ageYears < minAge) {
    reasons.push({
      code: "AGE_TOO_LOW",
      field: "ageYears",
      message: `PREVENT is validated starting at age ${String(minAge)} years; this estimate is not applicable below ${String(minAge)}.`,
    });
  } else if (parsed.ageYears > maxAge) {
    reasons.push({
      code: "AGE_TOO_HIGH",
      field: "ageYears",
      message: `PREVENT ${horizon === "10yr" ? "10-year" : "30-year"} estimates apply through age ${String(maxAge)} years.`,
    });
  }

  const sbpRange =
    model?.eligibility.bounds.systolicBpMmHg ?? PREVENT_LIMITS.systolicBpMmHg;
  if (!inRange(parsed.systolicBpMmHg, sbpRange.min, sbpRange.max)) {
    reasons.push({
      code: "SBP_OUT_OF_RANGE",
      field: "systolicBpMmHg",
      message: `Systolic blood pressure must be between ${String(sbpRange.min)} and ${String(sbpRange.max)} mmHg.`,
    });
  }

  const totalRange =
    parsed.totalCholesterol.unit === "mmol/L"
      ? PREVENT_LIMITS.totalCholesterolMmolL
      : (model?.eligibility.bounds.totalCholesterolMgDl ??
        PREVENT_LIMITS.totalCholesterolMgDl);
  if (!inRange(parsed.totalCholesterol.value, totalRange.min, totalRange.max)) {
    reasons.push({
      code: "TOTAL_CHOL_OUT_OF_RANGE",
      field: "totalCholesterol",
      message: `Total cholesterol must be between ${String(totalRange.min)} and ${String(totalRange.max)} ${parsed.totalCholesterol.unit}.`,
    });
  }

  const hdlRange =
    parsed.hdlCholesterol.unit === "mmol/L"
      ? PREVENT_LIMITS.hdlCholesterolMmolL
      : (model?.eligibility.bounds.hdlCholesterolMgDl ??
        PREVENT_LIMITS.hdlCholesterolMgDl);
  if (!inRange(parsed.hdlCholesterol.value, hdlRange.min, hdlRange.max)) {
    reasons.push({
      code: "HDL_CHOL_OUT_OF_RANGE",
      field: "hdlCholesterol",
      message: `HDL cholesterol must be between ${String(hdlRange.min)} and ${String(hdlRange.max)} ${parsed.hdlCholesterol.unit}.`,
    });
  }

  const totalCholesterolMmolL = cholesterolToMmolL(parsed.totalCholesterol);
  const hdlCholesterolMmolL = cholesterolToMmolL(parsed.hdlCholesterol);
  if (hdlCholesterolMmolL >= totalCholesterolMmolL) {
    reasons.push({
      code: "HDL_NOT_LOWER_THAN_TOTAL",
      field: "hdlCholesterol",
      message: "HDL cholesterol must be lower than total cholesterol.",
    });
  }

  const bmi = computeBmi(parsed.bodySize);
  const bmiRange = model?.eligibility.bounds.bmi ?? PREVENT_LIMITS.bmi;
  if (!inRange(bmi, bmiRange.min, bmiRange.max)) {
    reasons.push({
      code: "BMI_OUT_OF_RANGE",
      field: "bodySize",
      message: `Body mass index must be between ${String(bmiRange.min)} and ${String(bmiRange.max)} kg/m2.`,
    });
  }

  const egfrRange = model?.eligibility.bounds.egfrMlMin ?? PREVENT_LIMITS.egfr;
  if (!inRange(parsed.egfrMlMin, egfrRange.min, egfrRange.max)) {
    reasons.push({
      code: "EGFR_OUT_OF_RANGE",
      field: "egfrMlMin",
      message: `eGFR must be between ${String(egfrRange.min)} and ${String(egfrRange.max)} mL/min/1.73m2.`,
    });
  }

  if (reasons.length > 0 || parsed.hasExistingCvd) {
    return {
      eligible: false,
      horizon,
      status: "not_applicable",
      reasons,
    };
  }

  return {
    eligible: true,
    horizon,
    input: {
      ageYears: parsed.ageYears,
      sex: parsed.sex,
      hasExistingCvd: false,
      systolicBpMmHg: parsed.systolicBpMmHg,
      totalCholesterolMgDl: cholesterolToMgDl(parsed.totalCholesterol),
      hdlCholesterolMgDl: cholesterolToMgDl(parsed.hdlCholesterol),
      totalCholesterolMmolL,
      hdlCholesterolMmolL,
      bmi,
      egfrMlMin: parsed.egfrMlMin,
      onBpMeds: parsed.onBpMeds,
      onStatin: parsed.onStatin,
      hasDiabetes: parsed.hasDiabetes,
      isCurrentSmoker: parsed.isCurrentSmoker,
    },
  };
}
