import { z } from "zod";

const finiteNumber = z.number().finite();

export const PreventBaseCoefficientsSchema = z
  .object({
    age: finiteNumber,
    nonHdlC: finiteNumber,
    hdlC: finiteNumber,
    sbpLt110: finiteNumber,
    sbpGte110: finiteNumber,
    dm: finiteNumber,
    smoking: finiteNumber,
    bmiLt30: finiteNumber,
    bmiGte30: finiteNumber,
    egfrLt60: finiteNumber,
    egfrGte60: finiteNumber,
    bpTx: finiteNumber,
    statin: finiteNumber,
    bpTxSbpGte110: finiteNumber,
    statinNonHdlC: finiteNumber,
    ageNonHdlC: finiteNumber,
    ageHdlC: finiteNumber,
    ageSbpGte110: finiteNumber,
    ageDm: finiteNumber,
    ageSmoking: finiteNumber,
    ageBmiGte30: finiteNumber,
    ageEgfrLt60: finiteNumber,
    constant: finiteNumber,
  })
  .strict();

export type PreventBaseCoefficients = z.infer<
  typeof PreventBaseCoefficientsSchema
>;

const Prevent30YrCoefficientsSchema = PreventBaseCoefficientsSchema.extend({
  ageSquared: finiteNumber,
});

const OutcomeCoefficients10YrSchema = z
  .object({
    total_cvd: PreventBaseCoefficientsSchema,
    ascvd: PreventBaseCoefficientsSchema,
    hf: PreventBaseCoefficientsSchema,
  })
  .strict();

const OutcomeCoefficients30YrSchema = z
  .object({
    total_cvd: Prevent30YrCoefficientsSchema,
    ascvd: Prevent30YrCoefficientsSchema,
    hf: Prevent30YrCoefficientsSchema,
  })
  .strict();

export const PreventCenteringSchema = z
  .object({
    ageCenter: finiteNumber,
    ageScale: finiteNumber.positive(),
    nonHdlMmolCenter: finiteNumber,
    hdlMmolCenter: finiteNumber,
    hdlMmolScale: finiteNumber.positive(),
    sbpKnot: finiteNumber,
    sbpCenter: finiteNumber,
    sbpScale: finiteNumber.positive(),
    bmiKnot: finiteNumber,
    bmiCenter: finiteNumber,
    bmiScale: finiteNumber.positive(),
    egfrKnot: finiteNumber,
    egfrCenter: finiteNumber,
    egfrScale: finiteNumber,
    cholMgDlToMmol: finiteNumber.positive(),
  })
  .strict();

export type PreventCentering = z.infer<typeof PreventCenteringSchema>;

const RangeSchema = z
  .object({
    min: finiteNumber,
    max: finiteNumber,
  })
  .strict()
  .refine((r) => r.min <= r.max, {
    message: "Range min must be <= max.",
  });

export const ModelChecksumSchema = z
  .object({
    algorithm: z.literal("sha256"),
    digest: z.string().regex(/^[a-f0-9]{64}$/),
  })
  .strict();

export type ModelChecksum = z.infer<typeof ModelChecksumSchema>;

export const ModelPackageSchema = z
  .object({
    schemaVersion: z.literal("1.0.0"),
    modelId: z.string().min(1),
    modelVersion: z.string().regex(/^\d+\.\d+\.\d+$/),
    publishedDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    lastReviewedDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    source: z
      .object({
        citation: z.string().min(1),
        doi: z.string().min(1),
        referenceImplementation: z.string().min(1),
        licence: z.string().min(1),
      })
      .strict(),
    eligibility: z
      .object({
        minAge: finiteNumber,
        maxAge10Yr: finiteNumber,
        maxAge30Yr: finiteNumber,
        excludesExistingCvd: z.literal(true),
        bounds: z
          .object({
            systolicBpMmHg: RangeSchema,
            totalCholesterolMgDl: RangeSchema,
            hdlCholesterolMgDl: RangeSchema,
            bmi: RangeSchema,
            egfrMlMin: RangeSchema,
          })
          .strict(),
      })
      .strict(),
    centering: PreventCenteringSchema,
    equations: z
      .object({
        "10yr": z
          .object({
            female: OutcomeCoefficients10YrSchema,
            male: OutcomeCoefficients10YrSchema,
          })
          .strict(),
        "30yr": z
          .object({
            female: OutcomeCoefficients30YrSchema,
            male: OutcomeCoefficients30YrSchema,
          })
          .strict(),
      })
      .strict(),
    checksum: ModelChecksumSchema,
  })
  .strict();

export type ModelPackage = z.infer<typeof ModelPackageSchema>;
