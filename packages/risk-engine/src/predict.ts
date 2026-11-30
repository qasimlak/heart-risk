import type {
  AssessmentInput,
  ModelPackage,
  PreventBaseCoefficients,
  PreventCentering,
  PreventOutcome,
  TimeHorizon,
} from "@heart-risk/model-schema";
import {
  checkPreventEligibility,
  type EligibilityIssue,
  type NormalizedPreventClinicalInput,
} from "./eligibility.js";
import { roundHalfUp } from "./units.js";

export interface PreventTransformedTerms {
  age: number;
  ageSquared?: number;
  nonHdlC: number;
  hdlC: number;
  sbpLt110: number;
  sbpGte110: number;
  dm: number;
  smoking: number;
  bmiLt30: number;
  bmiGte30: number;
  egfrLt60: number;
  egfrGte60: number;
  bpTx: number;
  statin: number;
  bpTxSbpGte110: number;
  statinNonHdlC: number;
  ageNonHdlC: number;
  ageHdlC: number;
  ageSbpGte110: number;
  ageDm: number;
  ageSmoking: number;
  ageBmiGte30: number;
  ageEgfrLt60: number;
  constant: 1;
}

export type RiskFactorId =
  | "systolic_bp"
  | "non_hdl_cholesterol"
  | "hdl_cholesterol"
  | "smoking"
  | "diabetes"
  | "bmi"
  | "egfr"
  | "age";

export type RiskFactorCategory = "modifiable" | "clinical" | "non_modifiable";

export type RiskDirection = "increases_risk" | "decreases_risk" | "neutral";

export interface RankedRiskFactor {
  id: RiskFactorId;
  label: string;
  category: RiskFactorCategory;
  direction: RiskDirection;
  riskDelta: number;
  riskDeltaPercentagePoints: number;
  logOddsDelta: number;
}

export interface OutcomePrediction {
  outcome: PreventOutcome;
  horizon: TimeHorizon;
  logOdds: number;
  /** Exact probability in [0, 1]. */
  risk: number;
  /** Probability rounded half-up to 3 decimals (matching preventr::estimate_risk). */
  riskRounded: number;
  /** Whole percentage rounded half-up to 1 decimal place for UI display. */
  riskPercentRounded: number;
  /** Clinical risk factors ordered by absolute impact on estimated risk. */
  factors: RankedRiskFactor[];
}

export interface PreventModelMetadata {
  modelId: string;
  modelVersion: string;
  publishedDate: string;
  lastReviewedDate: string;
  checksumSha256: string;
}

export type PreventAssessmentResult =
  | {
      eligible: true;
      status: "computed";
      horizon: TimeHorizon;
      modelMetadata: PreventModelMetadata;
      normalizedInput: NormalizedPreventClinicalInput;
      outcomes: Record<PreventOutcome, OutcomePrediction>;
    }
  | {
      eligible: false;
      status: "not_applicable";
      horizon: TimeHorizon;
      modelMetadata: PreventModelMetadata;
      reasons: EligibilityIssue[];
    };

export function logisticProbability(logOdds: number): number {
  if (!Number.isFinite(logOdds)) {
    throw new RangeError(`logOdds must be finite; received ${String(logOdds)}`);
  }
  const prob =
    logOdds <= 0
      ? Math.exp(logOdds) / (1 + Math.exp(logOdds))
      : 1 / (1 + Math.exp(-logOdds));
  if (prob < 0) return 0;
  if (prob > 1) return 1;
  return prob;
}

export function computePreventTerms(
  input: NormalizedPreventClinicalInput,
  centering: PreventCentering,
  horizon: TimeHorizon,
): PreventTransformedTerms {
  const age = (input.ageYears - centering.ageCenter) / centering.ageScale;
  const nonHdlC =
    input.totalCholesterolMmolL -
    input.hdlCholesterolMmolL -
    centering.nonHdlMmolCenter;
  const hdlC =
    (input.hdlCholesterolMmolL - centering.hdlMmolCenter) /
    centering.hdlMmolScale;
  const sbpLt110 =
    (Math.min(input.systolicBpMmHg, centering.sbpKnot) - centering.sbpKnot) /
    centering.sbpScale;
  const sbpGte110 =
    (Math.max(input.systolicBpMmHg, centering.sbpKnot) - centering.sbpCenter) /
    centering.sbpScale;
  const dm = input.hasDiabetes ? 1 : 0;
  const smoking = input.isCurrentSmoker ? 1 : 0;
  const bmiLt30 =
    (Math.min(input.bmi, centering.bmiKnot) - centering.bmiCenter) /
    centering.bmiScale;
  const bmiGte30 =
    (Math.max(input.bmi, centering.bmiKnot) - centering.bmiKnot) /
    centering.bmiScale;
  const egfrLt60 =
    (Math.min(input.egfrMlMin, centering.egfrKnot) - centering.egfrKnot) /
    centering.egfrScale;
  const egfrGte60 =
    (Math.max(input.egfrMlMin, centering.egfrKnot) - centering.egfrCenter) /
    centering.egfrScale;
  const bpTx = input.onBpMeds ? 1 : 0;
  const statin = input.onStatin ? 1 : 0;

  const baseTerms: PreventTransformedTerms = {
    age,
    nonHdlC,
    hdlC,
    sbpLt110,
    sbpGte110,
    dm,
    smoking,
    bmiLt30,
    bmiGte30,
    egfrLt60,
    egfrGte60,
    bpTx,
    statin,
    bpTxSbpGte110: bpTx * sbpGte110,
    statinNonHdlC: statin * nonHdlC,
    ageNonHdlC: age * nonHdlC,
    ageHdlC: age * hdlC,
    ageSbpGte110: age * sbpGte110,
    ageDm: age * dm,
    ageSmoking: age * smoking,
    ageBmiGte30: age * bmiGte30,
    ageEgfrLt60: age * egfrLt60,
    constant: 1,
  };

  if (horizon === "30yr") {
    baseTerms.ageSquared = age * age;
  }

  return baseTerms;
}

const BASE_TERM_KEYS: ReadonlyArray<keyof PreventBaseCoefficients> = [
  "age",
  "nonHdlC",
  "hdlC",
  "sbpLt110",
  "sbpGte110",
  "dm",
  "smoking",
  "bmiLt30",
  "bmiGte30",
  "egfrLt60",
  "egfrGte60",
  "bpTx",
  "statin",
  "bpTxSbpGte110",
  "statinNonHdlC",
  "ageNonHdlC",
  "ageHdlC",
  "ageSbpGte110",
  "ageDm",
  "ageSmoking",
  "ageBmiGte30",
  "ageEgfrLt60",
  "constant",
];

function evaluateRawLogOdds(
  terms: PreventTransformedTerms,
  model: ModelPackage,
  sex: NormalizedPreventClinicalInput["sex"],
  horizon: TimeHorizon,
  outcome: PreventOutcome,
): number {
  if (horizon === "10yr") {
    const coeffs = model.equations["10yr"][sex][outcome];
    let sum = 0;
    for (const key of BASE_TERM_KEYS) {
      sum += terms[key] * coeffs[key];
    }
    return sum;
  }

  const coeffs = model.equations["30yr"][sex][outcome];
  let sum = 0;
  for (const key of BASE_TERM_KEYS) {
    sum += terms[key] * coeffs[key];
  }
  sum += (terms.ageSquared ?? 0) * coeffs.ageSquared;
  return sum;
}

interface FactorSpec {
  id: RiskFactorId;
  label: string;
  category: RiskFactorCategory;
  toReference: (
    input: NormalizedPreventClinicalInput,
    centering: PreventCentering,
  ) => NormalizedPreventClinicalInput;
}

const FACTOR_SPECS: ReadonlyArray<FactorSpec> = [
  {
    id: "systolic_bp",
    label: "Systolic blood pressure",
    category: "modifiable",
    toReference: (input, c) => ({
      ...input,
      systolicBpMmHg: c.sbpKnot,
    }),
  },
  {
    id: "non_hdl_cholesterol",
    label: "Non-HDL cholesterol",
    category: "modifiable",
    toReference: (input, c) => ({
      ...input,
      totalCholesterolMmolL: input.hdlCholesterolMmolL + c.nonHdlMmolCenter,
      totalCholesterolMgDl:
        (input.hdlCholesterolMmolL + c.nonHdlMmolCenter) / c.cholMgDlToMmol,
    }),
  },
  {
    id: "hdl_cholesterol",
    label: "HDL cholesterol",
    category: "modifiable",
    toReference: (input, c) => {
      // Shift total cholesterol by the same offset so pure HDL impact isolates without changing non-HDL.
      const currentNonHdlMmol =
        input.totalCholesterolMmolL - input.hdlCholesterolMmolL;
      const refHdlMmol = c.hdlMmolCenter;
      const refTotalMmol = currentNonHdlMmol + refHdlMmol;
      return {
        ...input,
        hdlCholesterolMmolL: refHdlMmol,
        totalCholesterolMmolL: refTotalMmol,
        hdlCholesterolMgDl: refHdlMmol / c.cholMgDlToMmol,
        totalCholesterolMgDl: refTotalMmol / c.cholMgDlToMmol,
      };
    },
  },
  {
    id: "smoking",
    label: "Smoking status",
    category: "modifiable",
    toReference: (input) => ({
      ...input,
      isCurrentSmoker: false,
    }),
  },
  {
    id: "bmi",
    label: "Body mass index (BMI)",
    category: "modifiable",
    toReference: (input, c) => ({
      ...input,
      bmi: c.bmiCenter,
    }),
  },
  {
    id: "diabetes",
    label: "Diabetes history",
    category: "clinical",
    toReference: (input) => ({
      ...input,
      hasDiabetes: false,
    }),
  },
  {
    id: "egfr",
    label: "Kidney function (eGFR)",
    category: "clinical",
    toReference: (input, c) => ({
      ...input,
      egfrMlMin: c.egfrCenter,
    }),
  },
  {
    id: "age",
    label: "Age",
    category: "non_modifiable",
    toReference: (input, c) => ({
      ...input,
      ageYears: c.ageCenter,
    }),
  },
];

function classifyDirection(delta: number): RiskDirection {
  if (Math.abs(delta) < 1e-9) return "neutral";
  return delta > 0 ? "increases_risk" : "decreases_risk";
}

export function explainPreventFactors(
  model: ModelPackage,
  input: NormalizedPreventClinicalInput,
  horizon: TimeHorizon,
  outcome: PreventOutcome,
): RankedRiskFactor[] {
  const actualTerms = computePreventTerms(input, model.centering, horizon);
  const actualLogOdds = evaluateRawLogOdds(
    actualTerms,
    model,
    input.sex,
    horizon,
    outcome,
  );
  const actualRisk = logisticProbability(actualLogOdds);

  const ranked = FACTOR_SPECS.map((spec): RankedRiskFactor => {
    const refInput = spec.toReference(input, model.centering);
    const refTerms = computePreventTerms(refInput, model.centering, horizon);
    const refLogOdds = evaluateRawLogOdds(
      refTerms,
      model,
      refInput.sex,
      horizon,
      outcome,
    );
    const refRisk = logisticProbability(refLogOdds);

    const logOddsDelta = actualLogOdds - refLogOdds;
    const riskDelta = actualRisk - refRisk;

    return {
      id: spec.id,
      label: spec.label,
      category: spec.category,
      direction: classifyDirection(riskDelta),
      riskDelta,
      riskDeltaPercentagePoints: roundHalfUp(riskDelta * 100, 1),
      logOddsDelta,
    };
  });

  return ranked.sort((a, b) => {
    const diff = Math.abs(b.riskDelta) - Math.abs(a.riskDelta);
    if (Math.abs(diff) > 1e-12) {
      return diff;
    }
    return a.id.localeCompare(b.id);
  });
}

export function predictPreventOutcome(
  model: ModelPackage,
  input: NormalizedPreventClinicalInput,
  horizon: TimeHorizon,
  outcome: PreventOutcome,
): OutcomePrediction {
  const terms = computePreventTerms(input, model.centering, horizon);
  const logOdds = evaluateRawLogOdds(terms, model, input.sex, horizon, outcome);
  const risk = logisticProbability(logOdds);
  const riskRounded = roundHalfUp(risk, 3);
  const riskPercentRounded = roundHalfUp(risk * 100, 1);
  const factors = explainPreventFactors(model, input, horizon, outcome);

  return {
    outcome,
    horizon,
    logOdds,
    risk,
    riskRounded,
    riskPercentRounded,
    factors,
  };
}

function getModelMetadata(model: ModelPackage): PreventModelMetadata {
  return {
    modelId: model.modelId,
    modelVersion: model.modelVersion,
    publishedDate: model.publishedDate,
    lastReviewedDate: model.lastReviewedDate,
    checksumSha256: model.checksum.digest,
  };
}

/**
 * End-to-end PREVENT risk assessment: runs eligibility gate, normalizes units,
 * evaluates Total CVD, ASCVD, and Heart Failure risk locally, and ranks contributing factors.
 */
export function estimatePreventRisk(
  model: ModelPackage,
  rawInput: AssessmentInput,
  options?: { horizon?: TimeHorizon },
): PreventAssessmentResult {
  const horizon = options?.horizon ?? "10yr";
  const modelMetadata = getModelMetadata(model);
  const eligibility = checkPreventEligibility(rawInput, horizon, model);

  if (!eligibility.eligible) {
    return {
      eligible: false,
      status: "not_applicable",
      horizon,
      modelMetadata,
      reasons: eligibility.reasons,
    };
  }

  return {
    eligible: true,
    status: "computed",
    horizon,
    modelMetadata,
    normalizedInput: eligibility.input,
    outcomes: {
      total_cvd: predictPreventOutcome(
        model,
        eligibility.input,
        horizon,
        "total_cvd",
      ),
      ascvd: predictPreventOutcome(model, eligibility.input, horizon, "ascvd"),
      hf: predictPreventOutcome(model, eligibility.input, horizon, "hf"),
    },
  };
}
