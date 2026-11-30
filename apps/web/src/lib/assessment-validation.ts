import {
  AssessmentInputSchema,
  type AssessmentInput,
  type CholesterolUnit,
  type Sex,
  type TimeHorizon,
  type WeightUnit,
} from "@heart-risk/model-schema";
import { cholesterolToMmolL } from "@heart-risk/risk-engine";

export type BodySizeMode = "bmi" | "measurements";
export type HeightUnitMode = "cm" | "ft_in";

export interface AssessmentFormDraft {
  horizon: TimeHorizon;
  ageYears: string;
  sex: Sex | "";
  hasExistingCvd: "no" | "yes" | "";
  systolicBpMmHg: string;
  totalCholValue: string;
  totalCholUnit: CholesterolUnit;
  hdlCholValue: string;
  hdlCholUnit: CholesterolUnit;
  bodySizeMode: BodySizeMode;
  bmiValue: string;
  weightValue: string;
  weightUnit: WeightUnit;
  heightUnit: HeightUnitMode;
  heightCm: string;
  heightFeet: string;
  heightInches: string;
  egfrMlMin: string;
  onBpMeds: "no" | "yes" | "";
  onStatin: "no" | "yes" | "";
  hasDiabetes: "no" | "yes" | "";
  isCurrentSmoker: "no" | "yes" | "";
}

export const INITIAL_ASSESSMENT_DRAFT: AssessmentFormDraft = {
  horizon: "10yr",
  ageYears: "",
  sex: "",
  hasExistingCvd: "",
  systolicBpMmHg: "",
  totalCholValue: "",
  totalCholUnit: "mg/dL",
  hdlCholValue: "",
  hdlCholUnit: "mg/dL",
  bodySizeMode: "bmi",
  bmiValue: "",
  weightValue: "",
  weightUnit: "kg",
  heightUnit: "cm",
  heightCm: "",
  heightFeet: "",
  heightInches: "",
  egfrMlMin: "",
  onBpMeds: "",
  onStatin: "",
  hasDiabetes: "",
  isCurrentSmoker: "",
};

export type StepFieldErrors = Partial<
  Record<keyof AssessmentFormDraft, string>
>;

function parseFiniteNumber(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) {
    return null;
  }
  const num = Number(trimmed);
  return Number.isFinite(num) ? num : null;
}

export function validateStep1(draft: AssessmentFormDraft): StepFieldErrors {
  const errors: StepFieldErrors = {};
  const age = parseFiniteNumber(draft.ageYears);
  if (age === null || age < 1 || age > 120) {
    errors.ageYears = "Enter a valid age in years (between 1 and 120).";
  }
  if (draft.sex === "") {
    errors.sex = "Select sex for the equation reference coefficients.";
  }
  if (draft.hasExistingCvd === "") {
    errors.hasExistingCvd =
      "Indicate whether cardiovascular disease is already present.";
  }
  return errors;
}

export function validateStep2(draft: AssessmentFormDraft): StepFieldErrors {
  const errors: StepFieldErrors = {};

  const sbp = parseFiniteNumber(draft.systolicBpMmHg);
  if (sbp === null || sbp < 50 || sbp > 300) {
    errors.systolicBpMmHg =
      "Enter a valid systolic blood pressure reading (50–300 mmHg).";
  }

  const totalChol = parseFiniteNumber(draft.totalCholValue);
  if (totalChol === null || totalChol <= 0 || totalChol > 1000) {
    errors.totalCholValue = `Enter a valid total cholesterol value in ${draft.totalCholUnit}.`;
  }

  const hdlChol = parseFiniteNumber(draft.hdlCholValue);
  if (hdlChol === null || hdlChol <= 0 || hdlChol > 1000) {
    errors.hdlCholValue = `Enter a valid HDL cholesterol value in ${draft.hdlCholUnit}.`;
  }

  if (totalChol !== null && hdlChol !== null && totalChol > 0 && hdlChol > 0) {
    const totalMmol = cholesterolToMmolL({
      value: totalChol,
      unit: draft.totalCholUnit,
    });
    const hdlMmol = cholesterolToMmolL({
      value: hdlChol,
      unit: draft.hdlCholUnit,
    });
    if (hdlMmol >= totalMmol) {
      errors.hdlCholValue =
        "HDL cholesterol must be lower than total cholesterol.";
    }
  }

  if (draft.bodySizeMode === "bmi") {
    const bmi = parseFiniteNumber(draft.bmiValue);
    if (bmi === null || bmi < 10 || bmi > 90) {
      errors.bmiValue = "Enter a valid BMI value (10–90 kg/m2).";
    }
  } else {
    const weight = parseFiniteNumber(draft.weightValue);
    if (weight === null || weight < 20 || weight > 700) {
      errors.weightValue = `Enter a valid weight in ${draft.weightUnit} (20–700).`;
    }
    if (draft.heightUnit === "cm") {
      const cm = parseFiniteNumber(draft.heightCm);
      if (cm === null || cm < 50 || cm > 260) {
        errors.heightCm = "Enter a valid height in cm (50–260).";
      }
    } else {
      const feet = parseFiniteNumber(draft.heightFeet);
      const inches = parseFiniteNumber(draft.heightInches);
      if (feet === null || !Number.isInteger(feet) || feet < 1 || feet > 8) {
        errors.heightFeet = "Enter feet as a whole number from 1 to 8.";
      }
      if (inches === null || inches < 0 || inches >= 12) {
        errors.heightInches = "Enter inches from 0 up to 11.9.";
      }
    }
  }

  const egfr = parseFiniteNumber(draft.egfrMlMin);
  if (egfr === null || egfr < 1 || egfr > 250) {
    errors.egfrMlMin = "Enter a valid eGFR value (1–250 mL/min/1.73m2).";
  }

  return errors;
}

export function validateStep3(draft: AssessmentFormDraft): StepFieldErrors {
  const errors: StepFieldErrors = {};
  if (draft.onBpMeds === "") {
    errors.onBpMeds = "Select Yes or No for blood pressure medication.";
  }
  if (draft.onStatin === "") {
    errors.onStatin = "Select Yes or No for statin medication.";
  }
  if (draft.hasDiabetes === "") {
    errors.hasDiabetes = "Select Yes or No for diabetes history.";
  }
  if (draft.isCurrentSmoker === "") {
    errors.isCurrentSmoker = "Select Yes or No for current smoking status.";
  }
  return errors;
}

export function buildAssessmentInputFromDraft(
  draft: AssessmentFormDraft,
): AssessmentInput {
  const bodySize =
    draft.bodySizeMode === "bmi"
      ? {
          mode: "bmi" as const,
          bmi: Number(draft.bmiValue.trim()),
        }
      : {
          mode: "measurements" as const,
          weight: {
            value: Number(draft.weightValue.trim()),
            unit: draft.weightUnit,
          },
          height:
            draft.heightUnit === "cm"
              ? {
                  unit: "cm" as const,
                  cm: Number(draft.heightCm.trim()),
                }
              : {
                  unit: "ft_in" as const,
                  feet: Number(draft.heightFeet.trim()),
                  inches: Number(draft.heightInches.trim()),
                },
        };

  return AssessmentInputSchema.parse({
    ageYears: Number(draft.ageYears.trim()),
    sex: draft.sex,
    hasExistingCvd: draft.hasExistingCvd === "yes",
    systolicBpMmHg: Number(draft.systolicBpMmHg.trim()),
    totalCholesterol: {
      value: Number(draft.totalCholValue.trim()),
      unit: draft.totalCholUnit,
    },
    hdlCholesterol: {
      value: Number(draft.hdlCholValue.trim()),
      unit: draft.hdlCholUnit,
    },
    bodySize,
    egfrMlMin: Number(draft.egfrMlMin.trim()),
    onBpMeds: draft.onBpMeds === "yes",
    onStatin: draft.onStatin === "yes",
    hasDiabetes: draft.hasDiabetes === "yes",
    isCurrentSmoker: draft.isCurrentSmoker === "yes",
  });
}
