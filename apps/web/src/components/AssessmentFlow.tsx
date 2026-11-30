"use client";

import { useRouter } from "next/navigation";
import { useId, useMemo, useState, useSyncExternalStore } from "react";
import {
  PREVENT_LIMITS,
  type CholesterolUnit,
  type ModelPackage,
  type Sex,
  type TimeHorizon,
  type WeightUnit,
} from "@heart-risk/model-schema";
import {
  cmToFeetInches,
  computeBmi,
  estimatePreventRisk,
  feetInchesToCm,
  kgToLb,
  lbToKg,
  mgDlToMmolL,
  mmolLToMgDl,
  roundHalfUp,
} from "@heart-risk/risk-engine";
import {
  loadBrowserPreventModel,
  saveStoredAssessment,
  type StoredAssessmentRecord,
} from "@/lib/assessment-session";
import {
  INITIAL_ASSESSMENT_DRAFT,
  buildAssessmentInputFromDraft,
  validateStep1,
  validateStep2,
  validateStep3,
  type AssessmentFormDraft,
  type BodySizeMode,
  type HeightUnitMode,
  type StepFieldErrors,
} from "@/lib/assessment-validation";

type WizardStep = 1 | 2 | 3;

export interface AssessmentFlowProps {
  modelLoader?: () => Promise<ModelPackage>;
  onComplete?: (record: StoredAssessmentRecord) => void;
}

const STEP_LABELS: Record<WizardStep, string> = {
  1: "About you",
  2: "Health numbers",
  3: "Lifestyle and history",
};

const subscribeNoop = () => () => {};

function formatConvertedNumber(value: number, digits: number): string {
  const rounded = roundHalfUp(value, digits);
  return String(rounded);
}

export function AssessmentFlow({
  modelLoader = loadBrowserPreventModel,
  onComplete,
}: AssessmentFlowProps) {
  const router = useRouter();
  const baseId = useId();
  const isHydrated = useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false,
  );
  const [step, setStep] = useState<WizardStep>(1);
  const [draft, setDraft] = useState<AssessmentFormDraft>(
    INITIAL_ASSESSMENT_DRAFT,
  );
  const [errors, setErrors] = useState<StepFieldErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isCalculating, setIsCalculating] = useState(false);

  function updateField<K extends keyof AssessmentFormDraft>(
    key: K,
    value: AssessmentFormDraft[K],
  ) {
    setDraft((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => {
      if (!(key in prev)) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
    setSubmitError(null);
  }

  function handleCholesterolUnitChange(
    field: "total" | "hdl",
    targetUnit: CholesterolUnit,
  ) {
    const valueKey = field === "total" ? "totalCholValue" : "hdlCholValue";
    const unitKey = field === "total" ? "totalCholUnit" : "hdlCholUnit";
    if (draft[unitKey] === targetUnit) return;

    const rawNum = Number(draft[valueKey].trim());
    let nextValue = draft[valueKey];
    if (
      draft[valueKey].trim() !== "" &&
      Number.isFinite(rawNum) &&
      rawNum > 0
    ) {
      const converted =
        targetUnit === "mmol/L" ? mgDlToMmolL(rawNum) : mmolLToMgDl(rawNum);
      nextValue = formatConvertedNumber(
        converted,
        targetUnit === "mmol/L" ? 2 : 0,
      );
    }

    setDraft((prev) => ({
      ...prev,
      [unitKey]: targetUnit,
      [valueKey]: nextValue,
    }));
    setErrors((prev) => {
      if (!(valueKey in prev)) return prev;
      const next = { ...prev };
      delete next[valueKey];
      return next;
    });
  }

  function handleWeightUnitChange(targetUnit: WeightUnit) {
    if (draft.weightUnit === targetUnit) return;
    const rawNum = Number(draft.weightValue.trim());
    let nextValue = draft.weightValue;
    if (
      draft.weightValue.trim() !== "" &&
      Number.isFinite(rawNum) &&
      rawNum > 0
    ) {
      const converted = targetUnit === "lb" ? kgToLb(rawNum) : lbToKg(rawNum);
      nextValue = formatConvertedNumber(converted, 1);
    }
    setDraft((prev) => ({
      ...prev,
      weightUnit: targetUnit,
      weightValue: nextValue,
    }));
  }

  function handleHeightUnitChange(targetUnit: HeightUnitMode) {
    if (draft.heightUnit === targetUnit) return;
    if (targetUnit === "ft_in") {
      const cm = Number(draft.heightCm.trim());
      if (draft.heightCm.trim() !== "" && Number.isFinite(cm) && cm >= 50) {
        const { feet, inches } = cmToFeetInches(cm);
        let roundedInches = roundHalfUp(inches, 1);
        let adjustedFeet = feet;
        if (roundedInches >= 12) {
          adjustedFeet += 1;
          roundedInches -= 12;
        }
        setDraft((prev) => ({
          ...prev,
          heightUnit: "ft_in",
          heightFeet: String(adjustedFeet),
          heightInches: String(roundedInches),
        }));
        return;
      }
    } else {
      const feet = Number(draft.heightFeet.trim());
      const inches = Number(draft.heightInches.trim() || "0");
      if (
        draft.heightFeet.trim() !== "" &&
        Number.isFinite(feet) &&
        Number.isFinite(inches)
      ) {
        const cm = feetInchesToCm(feet, inches);
        setDraft((prev) => ({
          ...prev,
          heightUnit: "cm",
          heightCm: formatConvertedNumber(cm, 1),
        }));
        return;
      }
    }
    updateField("heightUnit", targetUnit);
  }

  const liveBmiPreview = useMemo(() => {
    if (draft.bodySizeMode !== "measurements") return null;
    const weight = Number(draft.weightValue.trim());
    if (!Number.isFinite(weight) || weight < 20 || weight > 700) return null;
    if (draft.heightUnit === "cm") {
      const cm = Number(draft.heightCm.trim());
      if (!Number.isFinite(cm) || cm < 50 || cm > 260) return null;
      return roundHalfUp(
        computeBmi({
          mode: "measurements",
          weight: { value: weight, unit: draft.weightUnit },
          height: { unit: "cm", cm },
        }),
        1,
      );
    }
    const feet = Number(draft.heightFeet.trim());
    const inches = Number(draft.heightInches.trim() || "0");
    if (
      !Number.isInteger(feet) ||
      feet < 1 ||
      feet > 8 ||
      !Number.isFinite(inches) ||
      inches < 0 ||
      inches >= 12
    ) {
      return null;
    }
    return roundHalfUp(
      computeBmi({
        mode: "measurements",
        weight: { value: weight, unit: draft.weightUnit },
        height: { unit: "ft_in", feet, inches },
      }),
      1,
    );
  }, [draft]);

  const step1EligibilityNotice = useMemo(() => {
    const messages: string[] = [];
    const parsedAge = Number(draft.ageYears.trim());
    const maxAge =
      draft.horizon === "10yr"
        ? PREVENT_LIMITS.age.max10Yr
        : PREVENT_LIMITS.age.max30Yr;
    if (draft.ageYears.trim() !== "" && Number.isFinite(parsedAge)) {
      if (parsedAge < PREVENT_LIMITS.age.min || parsedAge > maxAge) {
        messages.push(
          `PREVENT ${draft.horizon === "10yr" ? "10-year" : "30-year"} estimates apply to ages ${String(PREVENT_LIMITS.age.min)}–${String(maxAge)}. Continuing will display a "not applicable" outcome on the Result page.`,
        );
      }
    }
    if (draft.hasExistingCvd === "yes") {
      messages.push(
        'PREVENT applies to primary prevention only. Continuing with existing cardiovascular disease will display a "not applicable" outcome on the Result page.',
      );
    }
    return messages;
  }, [draft.ageYears, draft.horizon, draft.hasExistingCvd]);

  function handleNext() {
    const nextErrors = step === 1 ? validateStep1(draft) : validateStep2(draft);
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }
    setErrors({});
    setStep((prev) => (prev === 1 ? 2 : 3));
  }

  function handleBack() {
    setErrors({});
    setSubmitError(null);
    setStep((prev) => (prev === 3 ? 2 : 1));
  }

  async function handleCalculate() {
    const step3Errors = validateStep3(draft);
    if (Object.keys(step3Errors).length > 0) {
      setErrors(step3Errors);
      return;
    }
    setErrors({});
    setSubmitError(null);
    setIsCalculating(true);

    try {
      const input = buildAssessmentInputFromDraft(draft);
      const model = await modelLoader();
      const result = estimatePreventRisk(model, input, {
        horizon: draft.horizon,
      });
      const record: StoredAssessmentRecord = {
        assessedAtIso: new Date().toISOString(),
        horizon: draft.horizon,
        input,
        result,
      };
      saveStoredAssessment(record);
      if (onComplete) {
        onComplete(record);
      } else {
        router.push("/result");
      }
    } catch (err: unknown) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : "Unable to verify model package locally. Please try again.",
      );
    } finally {
      setIsCalculating(false);
    }
  }

  const totalRangeHint =
    draft.totalCholUnit === "mg/dL"
      ? `${String(PREVENT_LIMITS.totalCholesterolMgDl.min)}–${String(PREVENT_LIMITS.totalCholesterolMgDl.max)} mg/dL`
      : `${String(PREVENT_LIMITS.totalCholesterolMmolL.min)}–${String(PREVENT_LIMITS.totalCholesterolMmolL.max)} mmol/L`;
  const hdlRangeHint =
    draft.hdlCholUnit === "mg/dL"
      ? `${String(PREVENT_LIMITS.hdlCholesterolMgDl.min)}–${String(PREVENT_LIMITS.hdlCholesterolMgDl.max)} mg/dL`
      : `${String(PREVENT_LIMITS.hdlCholesterolMmolL.min)}–${String(PREVENT_LIMITS.hdlCholesterolMmolL.max)} mmol/L`;

  return (
    <div className="stack-md">
      <div
        className="step-progress"
        role="region"
        aria-label="Assessment progress"
      >
        <div className="step-progress__header">
          <span className="tabular-nums step-progress__count">
            Step {step} of 3
          </span>
          <span className="step-progress__title">{STEP_LABELS[step]}</span>
        </div>
        <ol className="step-progress__track" aria-label="Steps">
          {([1, 2, 3] as const).map((s) => (
            <li
              key={s}
              className={
                s === step
                  ? "step-pill step-pill--active"
                  : s < step
                    ? "step-pill step-pill--done"
                    : "step-pill"
              }
              aria-current={s === step ? "step" : undefined}
            >
              <span className="tabular-nums">{s}.</span> {STEP_LABELS[s]}
            </li>
          ))}
        </ol>
      </div>

      <form
        className="card stack-lg"
        data-hydrated={isHydrated ? "true" : "false"}
        onSubmit={(e) => {
          e.preventDefault();
          if (!isHydrated) return;
          if (step < 3) {
            handleNext();
          } else {
            void handleCalculate();
          }
        }}
        noValidate
      >
        {step === 1 && (
          <section className="stack-md" aria-labelledby={`${baseId}-step1`}>
            <h1 id={`${baseId}-step1`}>About you</h1>
            <p className="text-muted">
              All answers stay on this device. This assessment computes a
              statistical risk estimate using published AHA PREVENT base
              equations.
            </p>

            <fieldset className="field-group">
              <legend className="field-label">Time horizon</legend>
              <p className="field-help" id={`${baseId}-horizon-help`}>
                10-year estimates apply to ages 30–79; 30-year estimates apply
                to ages 30–59.
              </p>
              <div className="segmented-row">
                {(
                  [
                    ["10yr", "10-year estimate (ages 30–79)"],
                    ["30yr", "30-year estimate (ages 30–59)"],
                  ] as ReadonlyArray<[TimeHorizon, string]>
                ).map(([value, label]) => (
                  <label key={value} className="choice-card">
                    <input
                      type="radio"
                      name="horizon"
                      value={value}
                      checked={draft.horizon === value}
                      aria-describedby={`${baseId}-horizon-help`}
                      onChange={() => updateField("horizon", value)}
                    />
                    <span>{label}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            <div className="field-group">
              <label htmlFor={`${baseId}-age`} className="field-label">
                Age (years)
              </label>
              <p className="field-help" id={`${baseId}-age-help`}>
                Enter age in whole years. Validated PREVENT bounds:{" "}
                {draft.horizon === "10yr" ? "30–79" : "30–59"} years.
              </p>
              <div className="input-with-unit">
                <input
                  id={`${baseId}-age`}
                  name="ageYears"
                  type="text"
                  inputMode="numeric"
                  className="text-input tabular-nums"
                  value={draft.ageYears}
                  onChange={(e) => updateField("ageYears", e.target.value)}
                  aria-invalid={errors.ageYears ? "true" : undefined}
                  aria-describedby={
                    errors.ageYears
                      ? `${baseId}-age-help ${baseId}-age-err`
                      : `${baseId}-age-help`
                  }
                  placeholder="e.g. 52"
                />
                <span className="unit-badge">years</span>
              </div>
              {errors.ageYears && (
                <p
                  id={`${baseId}-age-err`}
                  className="field-error"
                  role="alert"
                >
                  {errors.ageYears}
                </p>
              )}
            </div>

            <fieldset className="field-group">
              <legend className="field-label">Sex</legend>
              <p className="field-help" id={`${baseId}-sex-help`}>
                Select the biological sex category matching published PREVENT
                equation coefficients.
              </p>
              <div className="segmented-row">
                {(
                  [
                    ["female", "Female"],
                    ["male", "Male"],
                  ] as ReadonlyArray<[Sex, string]>
                ).map(([value, label]) => (
                  <label key={value} className="choice-card">
                    <input
                      type="radio"
                      name="sex"
                      value={value}
                      checked={draft.sex === value}
                      aria-describedby={
                        errors.sex
                          ? `${baseId}-sex-help ${baseId}-sex-err`
                          : `${baseId}-sex-help`
                      }
                      onChange={() => updateField("sex", value)}
                    />
                    <span>{label}</span>
                  </label>
                ))}
              </div>
              {errors.sex && (
                <p
                  id={`${baseId}-sex-err`}
                  className="field-error"
                  role="alert"
                >
                  {errors.sex}
                </p>
              )}
            </fieldset>

            <fieldset className="field-group">
              <legend className="field-label">
                Existing cardiovascular disease
              </legend>
              <p className="field-help" id={`${baseId}-cvd-help`}>
                Includes prior heart attack, stroke, coronary procedure, or
                clinician-diagnosed heart failure.
              </p>
              <div className="segmented-row">
                <label className="choice-card">
                  <input
                    type="radio"
                    name="hasExistingCvd"
                    value="no"
                    checked={draft.hasExistingCvd === "no"}
                    aria-describedby={
                      errors.hasExistingCvd
                        ? `${baseId}-cvd-help ${baseId}-cvd-err`
                        : `${baseId}-cvd-help`
                    }
                    onChange={() => updateField("hasExistingCvd", "no")}
                  />
                  <span>No known history</span>
                </label>
                <label className="choice-card">
                  <input
                    type="radio"
                    name="hasExistingCvd"
                    value="yes"
                    checked={draft.hasExistingCvd === "yes"}
                    aria-describedby={
                      errors.hasExistingCvd
                        ? `${baseId}-cvd-help ${baseId}-cvd-err`
                        : `${baseId}-cvd-help`
                    }
                    onChange={() => updateField("hasExistingCvd", "yes")}
                  />
                  <span>Yes, existing cardiovascular disease</span>
                </label>
              </div>
              {errors.hasExistingCvd && (
                <p
                  id={`${baseId}-cvd-err`}
                  className="field-error"
                  role="alert"
                >
                  {errors.hasExistingCvd}
                </p>
              )}
            </fieldset>

            {step1EligibilityNotice.length > 0 && (
              <div className="callout stack-sm" role="status">
                {step1EligibilityNotice.map((msg) => (
                  <p key={msg}>{msg}</p>
                ))}
              </div>
            )}
          </section>
        )}

        {step === 2 && (
          <section className="stack-md" aria-labelledby={`${baseId}-step2`}>
            <h1 id={`${baseId}-step2`}>Health numbers</h1>
            <p className="text-muted">
              Enter your recent routine check-up measurements. Switch units at
              any time; entered values convert automatically.
            </p>

            <div className="field-group">
              <label htmlFor={`${baseId}-sbp`} className="field-label">
                Systolic blood pressure
              </label>
              <p className="field-help" id={`${baseId}-sbp-help`}>
                Top number of a blood pressure reading (validated PREVENT range{" "}
                {PREVENT_LIMITS.systolicBpMmHg.min}–
                {PREVENT_LIMITS.systolicBpMmHg.max} mmHg).
              </p>
              <div className="input-with-unit">
                <input
                  id={`${baseId}-sbp`}
                  name="systolicBpMmHg"
                  type="text"
                  inputMode="numeric"
                  className="text-input tabular-nums"
                  value={draft.systolicBpMmHg}
                  onChange={(e) =>
                    updateField("systolicBpMmHg", e.target.value)
                  }
                  aria-invalid={errors.systolicBpMmHg ? "true" : undefined}
                  aria-describedby={
                    errors.systolicBpMmHg
                      ? `${baseId}-sbp-help ${baseId}-sbp-err`
                      : `${baseId}-sbp-help`
                  }
                  placeholder="e.g. 128"
                />
                <span className="unit-badge">mmHg</span>
              </div>
              {errors.systolicBpMmHg && (
                <p
                  id={`${baseId}-sbp-err`}
                  className="field-error"
                  role="alert"
                >
                  {errors.systolicBpMmHg}
                </p>
              )}
            </div>

            <div className="field-group">
              <div className="field-header-row">
                <label htmlFor={`${baseId}-tc`} className="field-label">
                  Total cholesterol
                </label>
                <div
                  className="unit-toggle-group"
                  role="group"
                  aria-label="Total cholesterol unit"
                >
                  {(["mg/dL", "mmol/L"] as const).map((unit) => (
                    <button
                      key={unit}
                      type="button"
                      className={
                        draft.totalCholUnit === unit
                          ? "unit-toggle unit-toggle--active"
                          : "unit-toggle"
                      }
                      aria-pressed={draft.totalCholUnit === unit}
                      onClick={() => handleCholesterolUnitChange("total", unit)}
                    >
                      {unit}
                    </button>
                  ))}
                </div>
              </div>
              <p className="field-help" id={`${baseId}-tc-help`}>
                Total cholesterol from a lipid panel. Validated range:{" "}
                <span className="tabular-nums">{totalRangeHint}</span>.
              </p>
              <div className="input-with-unit">
                <input
                  id={`${baseId}-tc`}
                  name="totalCholValue"
                  type="text"
                  inputMode="decimal"
                  className="text-input tabular-nums"
                  value={draft.totalCholValue}
                  onChange={(e) =>
                    updateField("totalCholValue", e.target.value)
                  }
                  aria-invalid={errors.totalCholValue ? "true" : undefined}
                  aria-describedby={
                    errors.totalCholValue
                      ? `${baseId}-tc-help ${baseId}-tc-err`
                      : `${baseId}-tc-help`
                  }
                  placeholder={
                    draft.totalCholUnit === "mg/dL" ? "e.g. 200" : "e.g. 5.17"
                  }
                />
                <span className="unit-badge">{draft.totalCholUnit}</span>
              </div>
              {errors.totalCholValue && (
                <p id={`${baseId}-tc-err`} className="field-error" role="alert">
                  {errors.totalCholValue}
                </p>
              )}
            </div>

            <div className="field-group">
              <div className="field-header-row">
                <label htmlFor={`${baseId}-hdl`} className="field-label">
                  HDL cholesterol
                </label>
                <div
                  className="unit-toggle-group"
                  role="group"
                  aria-label="HDL cholesterol unit"
                >
                  {(["mg/dL", "mmol/L"] as const).map((unit) => (
                    <button
                      key={unit}
                      type="button"
                      className={
                        draft.hdlCholUnit === unit
                          ? "unit-toggle unit-toggle--active"
                          : "unit-toggle"
                      }
                      aria-pressed={draft.hdlCholUnit === unit}
                      onClick={() => handleCholesterolUnitChange("hdl", unit)}
                    >
                      {unit}
                    </button>
                  ))}
                </div>
              </div>
              <p className="field-help" id={`${baseId}-hdl-help`}>
                High-density lipoprotein (&ldquo;good&rdquo;) cholesterol.
                Validated range:{" "}
                <span className="tabular-nums">{hdlRangeHint}</span>.
              </p>
              <div className="input-with-unit">
                <input
                  id={`${baseId}-hdl`}
                  name="hdlCholValue"
                  type="text"
                  inputMode="decimal"
                  className="text-input tabular-nums"
                  value={draft.hdlCholValue}
                  onChange={(e) => updateField("hdlCholValue", e.target.value)}
                  aria-invalid={errors.hdlCholValue ? "true" : undefined}
                  aria-describedby={
                    errors.hdlCholValue
                      ? `${baseId}-hdl-help ${baseId}-hdl-err`
                      : `${baseId}-hdl-help`
                  }
                  placeholder={
                    draft.hdlCholUnit === "mg/dL" ? "e.g. 52" : "e.g. 1.34"
                  }
                />
                <span className="unit-badge">{draft.hdlCholUnit}</span>
              </div>
              {errors.hdlCholValue && (
                <p
                  id={`${baseId}-hdl-err`}
                  className="field-error"
                  role="alert"
                >
                  {errors.hdlCholValue}
                </p>
              )}
            </div>

            <fieldset className="field-group">
              <div className="field-header-row">
                <legend className="field-label">Body mass index (BMI)</legend>
                <div
                  className="unit-toggle-group"
                  role="group"
                  aria-label="Body size input mode"
                >
                  {(
                    [
                      ["bmi", "Enter BMI"],
                      ["measurements", "Weight & height"],
                    ] as ReadonlyArray<[BodySizeMode, string]>
                  ).map(([mode, label]) => (
                    <button
                      key={mode}
                      type="button"
                      className={
                        draft.bodySizeMode === mode
                          ? "unit-toggle unit-toggle--active"
                          : "unit-toggle"
                      }
                      aria-pressed={draft.bodySizeMode === mode}
                      onClick={() => updateField("bodySizeMode", mode)}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
              <p className="field-help" id={`${baseId}-bmi-help`}>
                Enter BMI directly or calculate it from weight and height.
                Validated PREVENT range: {PREVENT_LIMITS.bmi.min}–
                {PREVENT_LIMITS.bmi.max} kg/m2.
              </p>

              {draft.bodySizeMode === "bmi" ? (
                <>
                  <div className="input-with-unit">
                    <input
                      id={`${baseId}-bmi`}
                      name="bmiValue"
                      type="text"
                      inputMode="decimal"
                      aria-label="Body mass index (kg/m2)"
                      className="text-input tabular-nums"
                      value={draft.bmiValue}
                      onChange={(e) => updateField("bmiValue", e.target.value)}
                      aria-invalid={errors.bmiValue ? "true" : undefined}
                      aria-describedby={
                        errors.bmiValue
                          ? `${baseId}-bmi-help ${baseId}-bmi-err`
                          : `${baseId}-bmi-help`
                      }
                      placeholder="e.g. 26.4"
                    />
                    <span className="unit-badge">kg/m2</span>
                  </div>
                  {errors.bmiValue && (
                    <p
                      id={`${baseId}-bmi-err`}
                      className="field-error"
                      role="alert"
                    >
                      {errors.bmiValue}
                    </p>
                  )}
                </>
              ) : (
                <div className="stack-md">
                  <div>
                    <div className="field-header-row">
                      <label
                        htmlFor={`${baseId}-weight`}
                        className="field-label"
                      >
                        Weight
                      </label>
                      <div
                        className="unit-toggle-group"
                        role="group"
                        aria-label="Weight unit"
                      >
                        {(["kg", "lb"] as const).map((unit) => (
                          <button
                            key={unit}
                            type="button"
                            className={
                              draft.weightUnit === unit
                                ? "unit-toggle unit-toggle--active"
                                : "unit-toggle"
                            }
                            aria-pressed={draft.weightUnit === unit}
                            onClick={() => handleWeightUnitChange(unit)}
                          >
                            {unit}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="input-with-unit">
                      <input
                        id={`${baseId}-weight`}
                        name="weightValue"
                        type="text"
                        inputMode="decimal"
                        className="text-input tabular-nums"
                        value={draft.weightValue}
                        onChange={(e) =>
                          updateField("weightValue", e.target.value)
                        }
                        aria-invalid={errors.weightValue ? "true" : undefined}
                        aria-describedby={
                          errors.weightValue
                            ? `${baseId}-weight-err`
                            : undefined
                        }
                        placeholder={
                          draft.weightUnit === "kg" ? "e.g. 74" : "e.g. 163"
                        }
                      />
                      <span className="unit-badge">{draft.weightUnit}</span>
                    </div>
                    {errors.weightValue && (
                      <p
                        id={`${baseId}-weight-err`}
                        className="field-error"
                        role="alert"
                      >
                        {errors.weightValue}
                      </p>
                    )}
                  </div>

                  <div>
                    <div className="field-header-row">
                      <span className="field-label">Height</span>
                      <div
                        className="unit-toggle-group"
                        role="group"
                        aria-label="Height unit"
                      >
                        {(
                          [
                            ["cm", "cm"],
                            ["ft_in", "ft / in"],
                          ] as ReadonlyArray<[HeightUnitMode, string]>
                        ).map(([unit, label]) => (
                          <button
                            key={unit}
                            type="button"
                            className={
                              draft.heightUnit === unit
                                ? "unit-toggle unit-toggle--active"
                                : "unit-toggle"
                            }
                            aria-pressed={draft.heightUnit === unit}
                            onClick={() => handleHeightUnitChange(unit)}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {draft.heightUnit === "cm" ? (
                      <>
                        <div className="input-with-unit">
                          <input
                            id={`${baseId}-height-cm`}
                            name="heightCm"
                            type="text"
                            inputMode="decimal"
                            aria-label="Height in centimetres"
                            className="text-input tabular-nums"
                            value={draft.heightCm}
                            onChange={(e) =>
                              updateField("heightCm", e.target.value)
                            }
                            aria-invalid={errors.heightCm ? "true" : undefined}
                            aria-describedby={
                              errors.heightCm ? `${baseId}-hcm-err` : undefined
                            }
                            placeholder="e.g. 172"
                          />
                          <span className="unit-badge">cm</span>
                        </div>
                        {errors.heightCm && (
                          <p
                            id={`${baseId}-hcm-err`}
                            className="field-error"
                            role="alert"
                          >
                            {errors.heightCm}
                          </p>
                        )}
                      </>
                    ) : (
                      <div className="split-inputs">
                        <div>
                          <div className="input-with-unit">
                            <input
                              id={`${baseId}-feet`}
                              name="heightFeet"
                              type="text"
                              inputMode="numeric"
                              aria-label="Height feet"
                              className="text-input tabular-nums"
                              value={draft.heightFeet}
                              onChange={(e) =>
                                updateField("heightFeet", e.target.value)
                              }
                              aria-invalid={
                                errors.heightFeet ? "true" : undefined
                              }
                              placeholder="5"
                            />
                            <span className="unit-badge">ft</span>
                          </div>
                          {errors.heightFeet && (
                            <p className="field-error" role="alert">
                              {errors.heightFeet}
                            </p>
                          )}
                        </div>
                        <div>
                          <div className="input-with-unit">
                            <input
                              id={`${baseId}-inches`}
                              name="heightInches"
                              type="text"
                              inputMode="decimal"
                              aria-label="Height inches"
                              className="text-input tabular-nums"
                              value={draft.heightInches}
                              onChange={(e) =>
                                updateField("heightInches", e.target.value)
                              }
                              aria-invalid={
                                errors.heightInches ? "true" : undefined
                              }
                              placeholder="8"
                            />
                            <span className="unit-badge">in</span>
                          </div>
                          {errors.heightInches && (
                            <p className="field-error" role="alert">
                              {errors.heightInches}
                            </p>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  {liveBmiPreview !== null && (
                    <p className="callout tabular-nums" role="status">
                      Computed BMI: <strong>{liveBmiPreview} kg/m2</strong>
                    </p>
                  )}
                </div>
              )}
            </fieldset>

            <div className="field-group">
              <label htmlFor={`${baseId}-egfr`} className="field-label">
                Kidney function (eGFR)
              </label>
              <p className="field-help" id={`${baseId}-egfr-help`}>
                Estimated glomerular filtration rate from a metabolic/kidney
                blood panel (validated range {PREVENT_LIMITS.egfr.min}–
                {PREVENT_LIMITS.egfr.max} mL/min/1.73m2).
              </p>
              <div className="input-with-unit">
                <input
                  id={`${baseId}-egfr`}
                  name="egfrMlMin"
                  type="text"
                  inputMode="numeric"
                  className="text-input tabular-nums"
                  value={draft.egfrMlMin}
                  onChange={(e) => updateField("egfrMlMin", e.target.value)}
                  aria-invalid={errors.egfrMlMin ? "true" : undefined}
                  aria-describedby={
                    errors.egfrMlMin
                      ? `${baseId}-egfr-help ${baseId}-egfr-err`
                      : `${baseId}-egfr-help`
                  }
                  placeholder="e.g. 90"
                />
                <span className="unit-badge">mL/min/1.73m2</span>
              </div>
              {errors.egfrMlMin && (
                <p
                  id={`${baseId}-egfr-err`}
                  className="field-error"
                  role="alert"
                >
                  {errors.egfrMlMin}
                </p>
              )}
            </div>
          </section>
        )}

        {step === 3 && (
          <section className="stack-md" aria-labelledby={`${baseId}-step3`}>
            <h1 id={`${baseId}-step3`}>Lifestyle and history</h1>
            <p className="text-muted">
              Final step. Calculating runs solely in this browser after
              verifying the JSON model SHA-256 checksum.
            </p>

            {(
              [
                {
                  key: "onBpMeds",
                  legend: "Blood pressure medication",
                  help: "Currently taking prescribed medication to lower blood pressure.",
                  error: errors.onBpMeds,
                },
                {
                  key: "onStatin",
                  legend: "Statin medication",
                  help: "Currently taking a prescribed cholesterol-lowering statin.",
                  error: errors.onStatin,
                },
                {
                  key: "hasDiabetes",
                  legend: "Diabetes",
                  help: "Clinician-diagnosed diabetes mellitus (type 1 or type 2).",
                  error: errors.hasDiabetes,
                },
                {
                  key: "isCurrentSmoker",
                  legend: "Current cigarette smoking",
                  help: "Currently smoking cigarettes regularly.",
                  error: errors.isCurrentSmoker,
                },
              ] as const
            ).map((q) => (
              <fieldset key={q.key} className="field-group">
                <legend className="field-label">{q.legend}</legend>
                <p className="field-help" id={`${baseId}-${q.key}-help`}>
                  {q.help}
                </p>
                <div className="segmented-row">
                  <label className="choice-card">
                    <input
                      type="radio"
                      name={q.key}
                      value="no"
                      checked={draft[q.key] === "no"}
                      aria-describedby={
                        q.error
                          ? `${baseId}-${q.key}-help ${baseId}-${q.key}-err`
                          : `${baseId}-${q.key}-help`
                      }
                      onChange={() => updateField(q.key, "no")}
                    />
                    <span>No</span>
                  </label>
                  <label className="choice-card">
                    <input
                      type="radio"
                      name={q.key}
                      value="yes"
                      checked={draft[q.key] === "yes"}
                      aria-describedby={
                        q.error
                          ? `${baseId}-${q.key}-help ${baseId}-${q.key}-err`
                          : `${baseId}-${q.key}-help`
                      }
                      onChange={() => updateField(q.key, "yes")}
                    />
                    <span>Yes</span>
                  </label>
                </div>
                {q.error && (
                  <p
                    id={`${baseId}-${q.key}-err`}
                    className="field-error"
                    role="alert"
                  >
                    {q.error}
                  </p>
                )}
              </fieldset>
            ))}

            {submitError && (
              <p className="field-error" role="alert">
                {submitError}
              </p>
            )}
          </section>
        )}

        <div className="sticky-actions">
          {step > 1 && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleBack}
              disabled={!isHydrated || isCalculating}
            >
              Back
            </button>
          )}
          <button
            type="submit"
            className="btn btn-primary"
            disabled={!isHydrated || isCalculating}
          >
            {step < 3
              ? "Continue"
              : isCalculating
                ? "Verifying model and calculating..."
                : "Calculate risk estimate"}
          </button>
        </div>
      </form>
    </div>
  );
}
