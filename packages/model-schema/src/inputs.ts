import { z } from "zod";

/**
 * Valid clinical and eligibility limits for the AHA PREVENT base equations
 * (Khan et al., Circulation 2024;149:430-449; reference implementation: preventr).
 */
export const PREVENT_LIMITS = {
  age: {
    min: 30,
    max10Yr: 79,
    max30Yr: 59,
  },
  systolicBpMmHg: {
    min: 90,
    max: 180,
  },
  totalCholesterolMgDl: {
    min: 130,
    max: 320,
  },
  totalCholesterolMmolL: {
    min: 3.36,
    max: 8.28,
  },
  hdlCholesterolMgDl: {
    min: 20,
    max: 100,
  },
  hdlCholesterolMmolL: {
    min: 0.52,
    max: 2.59,
  },
  bmi: {
    min: 18.5,
    max: 39.9,
  },
  egfr: {
    min: 15,
    max: 140,
  },
} as const;

export const SexSchema = z.enum(["female", "male"]);
export type Sex = z.infer<typeof SexSchema>;

export const CholesterolUnitSchema = z.enum(["mg/dL", "mmol/L"]);
export type CholesterolUnit = z.infer<typeof CholesterolUnitSchema>;

export const WeightUnitSchema = z.enum(["kg", "lb"]);
export type WeightUnit = z.infer<typeof WeightUnitSchema>;

export const TimeHorizonSchema = z.enum(["10yr", "30yr"]);
export type TimeHorizon = z.infer<typeof TimeHorizonSchema>;

export const PreventOutcomeSchema = z.enum(["total_cvd", "ascvd", "hf"]);
export type PreventOutcome = z.infer<typeof PreventOutcomeSchema>;

export const HeightInputSchema = z.discriminatedUnion("unit", [
  z.object({
    unit: z.literal("cm"),
    cm: z.number().finite().min(50).max(260),
  }),
  z.object({
    unit: z.literal("ft_in"),
    feet: z.number().int().min(1).max(8),
    inches: z.number().finite().min(0).lt(12),
  }),
]);
export type HeightInput = z.infer<typeof HeightInputSchema>;

export const WeightInputSchema = z.object({
  value: z.number().finite().min(20).max(700),
  unit: WeightUnitSchema,
});
export type WeightInput = z.infer<typeof WeightInputSchema>;

export const BodySizeInputSchema = z.union([
  z.object({
    mode: z.literal("bmi"),
    bmi: z.number().finite().min(10).max(90),
  }),
  z.object({
    mode: z.literal("measurements"),
    weight: WeightInputSchema,
    height: HeightInputSchema,
  }),
]);
export type BodySizeInput = z.infer<typeof BodySizeInputSchema>;

export const CholesterolMeasurementSchema = z.object({
  value: z.number().finite().positive().max(1000),
  unit: CholesterolUnitSchema,
});
export type CholesterolMeasurement = z.infer<
  typeof CholesterolMeasurementSchema
>;

/**
 * Raw assessment input collected from the guided three-step form.
 * Allows ages outside 30-79 and existing CVD = true so the eligibility gate
 * can return a clear "not applicable" outcome instead of a form crash.
 */
export const AssessmentInputSchema = z
  .object({
    ageYears: z.number().finite().min(1).max(120),
    sex: SexSchema,
    hasExistingCvd: z.boolean(),
    systolicBpMmHg: z.number().finite().min(50).max(300),
    totalCholesterol: CholesterolMeasurementSchema,
    hdlCholesterol: CholesterolMeasurementSchema,
    bodySize: BodySizeInputSchema,
    egfrMlMin: z.number().finite().min(1).max(250),
    onBpMeds: z.boolean(),
    onStatin: z.boolean(),
    hasDiabetes: z.boolean(),
    isCurrentSmoker: z.boolean(),
  })
  .strict();

export type AssessmentInput = z.infer<typeof AssessmentInputSchema>;

/**
 * Canonical normalized predictor input strictly within AHA PREVENT base bounds.
 * Cholesterol values are represented in mg/dL or mmol/L alongside explicit units.
 */
export const PreventNormalizedInputSchema = z
  .object({
    ageYears: z
      .number()
      .finite()
      .min(PREVENT_LIMITS.age.min)
      .max(PREVENT_LIMITS.age.max10Yr),
    sex: SexSchema,
    hasExistingCvd: z.literal(false),
    systolicBpMmHg: z
      .number()
      .finite()
      .min(PREVENT_LIMITS.systolicBpMmHg.min)
      .max(PREVENT_LIMITS.systolicBpMmHg.max),
    totalCholesterolMgDl: z
      .number()
      .finite()
      .min(PREVENT_LIMITS.totalCholesterolMgDl.min)
      .max(PREVENT_LIMITS.totalCholesterolMgDl.max),
    hdlCholesterolMgDl: z
      .number()
      .finite()
      .min(PREVENT_LIMITS.hdlCholesterolMgDl.min)
      .max(PREVENT_LIMITS.hdlCholesterolMgDl.max),
    bmi: z
      .number()
      .finite()
      .min(PREVENT_LIMITS.bmi.min)
      .max(PREVENT_LIMITS.bmi.max),
    egfrMlMin: z
      .number()
      .finite()
      .min(PREVENT_LIMITS.egfr.min)
      .max(PREVENT_LIMITS.egfr.max),
    onBpMeds: z.boolean(),
    onStatin: z.boolean(),
    hasDiabetes: z.boolean(),
    isCurrentSmoker: z.boolean(),
  })
  .strict()
  .superRefine((val, ctx) => {
    if (val.hdlCholesterolMgDl >= val.totalCholesterolMgDl) {
      ctx.addIssue({
        code: "custom",
        path: ["hdlCholesterolMgDl"],
        message: "HDL cholesterol must be lower than total cholesterol.",
      });
    }
  });

export type PreventNormalizedInput = z.infer<
  typeof PreventNormalizedInputSchema
>;
