import type {
  BodySizeInput,
  CholesterolMeasurement,
  HeightInput,
  WeightInput,
} from "@heart-risk/model-schema";

/** Exact cholesterol mg/dL to mmol/L conversion factor used by AHA PREVENT / preventr. */
export const CHOLESTEROL_MG_DL_TO_MMOL_L = 0.02586;

/** Exact international avoirdupois pound to kilogram factor. */
export const POUNDS_TO_KG = 0.45359237;

/** Exact international inch to centimetre factor. */
export const INCHES_TO_CM = 2.54;

export function mgDlToMmolL(mgDl: number): number {
  return mgDl * CHOLESTEROL_MG_DL_TO_MMOL_L;
}

export function mmolLToMgDl(mmolL: number): number {
  return mmolL / CHOLESTEROL_MG_DL_TO_MMOL_L;
}

export function cholesterolToMmolL(
  measurement: CholesterolMeasurement,
): number {
  return measurement.unit === "mmol/L"
    ? measurement.value
    : mgDlToMmolL(measurement.value);
}

export function cholesterolToMgDl(measurement: CholesterolMeasurement): number {
  return measurement.unit === "mg/dL"
    ? measurement.value
    : mmolLToMgDl(measurement.value);
}

export function lbToKg(pounds: number): number {
  return pounds * POUNDS_TO_KG;
}

export function kgToLb(kilograms: number): number {
  return kilograms / POUNDS_TO_KG;
}

export function weightToKg(weight: WeightInput): number {
  return weight.unit === "kg" ? weight.value : lbToKg(weight.value);
}

export function feetInchesToCm(feet: number, inches: number): number {
  return (feet * 12 + inches) * INCHES_TO_CM;
}

export function cmToFeetInches(cm: number): { feet: number; inches: number } {
  const totalInches = cm / INCHES_TO_CM;
  let feet = Math.floor(totalInches / 12);
  let inches = totalInches - feet * 12;

  if (inches >= 12) {
    feet += 1;
    inches -= 12;
  } else if (inches < 0) {
    feet -= 1;
    inches += 12;
  }

  return {
    feet,
    inches: inches === 0 ? 0 : inches,
  };
}

export function heightToCm(height: HeightInput): number {
  return height.unit === "cm"
    ? height.cm
    : feetInchesToCm(height.feet, height.inches);
}

export function computeBmi(bodySize: BodySizeInput): number {
  if (bodySize.mode === "bmi") {
    return bodySize.bmi;
  }
  const weightKg = weightToKg(bodySize.weight);
  const heightMeters = heightToCm(bodySize.height) / 100;
  return weightKg / (heightMeters * heightMeters);
}

/**
 * Matches R preventr's round_half_up() behaviour (half away from zero with double-eps guard).
 */
export function roundHalfUp(value: number, digits = 3): number {
  if (!Number.isInteger(digits) || digits < 0 || digits > 12) {
    throw new RangeError(
      `digits must be an integer between 0 and 12; received ${String(digits)}`,
    );
  }
  const factor = 10 ** digits;
  const sign = value < 0 ? -1 : 1;
  const rounded =
    (sign *
      Math.trunc(Math.abs(value) * factor + 0.5 + Math.sqrt(Number.EPSILON))) /
    factor;
  return rounded === 0 ? 0 : rounded;
}
