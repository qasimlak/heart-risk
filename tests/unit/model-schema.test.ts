import { describe, expect, it } from "vitest";
import {
  AssessmentInputSchema,
  ModelIntegrityError,
  PreventNormalizedInputSchema,
  canonicalizeJson,
  computeModelPayloadDigest,
  parseAndVerifyModelPackage,
  sha256Hex,
  verifySha256Hex,
  type ModelPackage,
} from "../../packages/model-schema/src/index.js";

function makeBaseCoefficients() {
  return {
    age: 0.7,
    nonHdlC: 0.1,
    hdlC: -0.15,
    sbpLt110: -0.2,
    sbpGte110: 0.3,
    dm: 0.5,
    smoking: 0.4,
    bmiLt30: 0.02,
    bmiGte30: 0.05,
    egfrLt60: 0.25,
    egfrGte60: 0.03,
    bpTx: 0.2,
    statin: -0.1,
    bpTxSbpGte110: -0.05,
    statinNonHdlC: 0.04,
    ageNonHdlC: -0.02,
    ageHdlC: 0.01,
    ageSbpGte110: -0.04,
    ageDm: -0.1,
    ageSmoking: -0.08,
    ageBmiGte30: 0.01,
    ageEgfrLt60: -0.05,
    constant: -3.5,
  };
}

function make30YrCoefficients() {
  return {
    ...makeBaseCoefficients(),
    ageSquared: -0.05,
  };
}

async function makeSignedModelPackage(): Promise<{
  pkg: ModelPackage;
  rawJson: string;
  fileSha256: string;
}> {
  const payload: Omit<ModelPackage, "checksum"> = {
    schemaVersion: "1.0.0",
    modelId: "aha-prevent-base",
    modelVersion: "1.0.0",
    publishedDate: "2024-02-06",
    lastReviewedDate: "2026-11-30",
    source: {
      citation: "Khan SS et al. Circulation. 2024;149:430-449.",
      doi: "10.1161/CIRCULATIONAHA.123.067626",
      referenceImplementation: "preventr 0.12.2",
      licence: "MIT",
    },
    eligibility: {
      minAge: 30,
      maxAge10Yr: 79,
      maxAge30Yr: 59,
      excludesExistingCvd: true,
      bounds: {
        systolicBpMmHg: { min: 90, max: 180 },
        totalCholesterolMgDl: { min: 130, max: 320 },
        hdlCholesterolMgDl: { min: 20, max: 100 },
        bmi: { min: 18.5, max: 39.9 },
        egfrMlMin: { min: 15, max: 140 },
      },
    },
    centering: {
      ageCenter: 55,
      ageScale: 10,
      nonHdlMmolCenter: 3.5,
      hdlMmolCenter: 1.3,
      hdlMmolScale: 0.3,
      sbpKnot: 110,
      sbpCenter: 130,
      sbpScale: 20,
      bmiKnot: 30,
      bmiCenter: 25,
      bmiScale: 5,
      egfrKnot: 60,
      egfrCenter: 90,
      egfrScale: -15,
      cholMgDlToMmol: 0.02586,
    },
    equations: {
      "10yr": {
        female: {
          total_cvd: makeBaseCoefficients(),
          ascvd: makeBaseCoefficients(),
          hf: makeBaseCoefficients(),
        },
        male: {
          total_cvd: makeBaseCoefficients(),
          ascvd: makeBaseCoefficients(),
          hf: makeBaseCoefficients(),
        },
      },
      "30yr": {
        female: {
          total_cvd: make30YrCoefficients(),
          ascvd: make30YrCoefficients(),
          hf: make30YrCoefficients(),
        },
        male: {
          total_cvd: make30YrCoefficients(),
          ascvd: make30YrCoefficients(),
          hf: make30YrCoefficients(),
        },
      },
    },
  };

  const digest = await computeModelPayloadDigest(payload);
  const pkg: ModelPackage = {
    ...payload,
    checksum: { algorithm: "sha256", digest },
  };
  const rawJson = JSON.stringify(pkg, null, 2);
  const fileSha256 = await sha256Hex(rawJson);
  return { pkg, rawJson, fileSha256 };
}

describe("model-schema inputs", () => {
  it("accepts valid raw assessment inputs including out-of-range age for eligibility checks", () => {
    const parsed = AssessmentInputSchema.parse({
      ageYears: 24,
      sex: "female",
      hasExistingCvd: true,
      systolicBpMmHg: 120,
      totalCholesterol: { value: 190, unit: "mg/dL" },
      hdlCholesterol: { value: 55, unit: "mg/dL" },
      bodySize: {
        mode: "measurements",
        weight: { value: 68, unit: "kg" },
        height: { unit: "cm", cm: 170 },
      },
      egfrMlMin: 95,
      onBpMeds: false,
      onStatin: false,
      hasDiabetes: false,
      isCurrentSmoker: false,
    });
    expect(parsed.ageYears).toBe(24);
    expect(parsed.hasExistingCvd).toBe(true);
  });

  it("rejects out-of-range normalized PREVENT inputs and invalid HDL >= Total", () => {
    expect(() =>
      PreventNormalizedInputSchema.parse({
        ageYears: 55,
        sex: "male",
        hasExistingCvd: false,
        systolicBpMmHg: 210,
        totalCholesterolMgDl: 200,
        hdlCholesterolMgDl: 50,
        bmi: 25,
        egfrMlMin: 90,
        onBpMeds: false,
        onStatin: false,
        hasDiabetes: false,
        isCurrentSmoker: false,
      }),
    ).toThrow();

    expect(() =>
      PreventNormalizedInputSchema.parse({
        ageYears: 55,
        sex: "male",
        hasExistingCvd: false,
        systolicBpMmHg: 120,
        totalCholesterolMgDl: 130,
        hdlCholesterolMgDl: 135,
        bmi: 25,
        egfrMlMin: 90,
        onBpMeds: false,
        onStatin: false,
        hasDiabetes: false,
        isCurrentSmoker: false,
      }),
    ).toThrow();
  });
});

describe("model-schema SHA-256 and package verification", () => {
  it("canonicalizes JSON deterministically regardless of key order", () => {
    const a = canonicalizeJson({ b: 1, a: { d: 2, c: 3 } });
    const b = canonicalizeJson({ a: { c: 3, d: 2 }, b: 1 });
    expect(a).toBe(b);
  });

  it("verifies a valid signed model package and raw file checksum", async () => {
    const { pkg, rawJson, fileSha256 } = await makeSignedModelPackage();
    const verified = await parseAndVerifyModelPackage(rawJson, fileSha256);
    expect(verified).toEqual(pkg);
    expect(await verifySha256Hex(rawJson, fileSha256.toUpperCase())).toBe(true);
  });

  it("rejects tampered model payload or mismatched file checksum", async () => {
    const { pkg, rawJson } = await makeSignedModelPackage();

    await expect(
      parseAndVerifyModelPackage(rawJson, "0".repeat(64)),
    ).rejects.toThrow(ModelIntegrityError);

    const tamperedPkg: ModelPackage = {
      ...pkg,
      equations: {
        ...pkg.equations,
        "10yr": {
          ...pkg.equations["10yr"],
          female: {
            ...pkg.equations["10yr"].female,
            total_cvd: {
              ...pkg.equations["10yr"].female.total_cvd,
              constant: 9.99,
            },
          },
        },
      },
    };
    const tamperedRaw = JSON.stringify(tamperedPkg);
    const tamperedFileHash = await sha256Hex(tamperedRaw);

    await expect(
      parseAndVerifyModelPackage(tamperedRaw, tamperedFileHash),
    ).rejects.toThrow(/checksum mismatch/i);
  });

  it("rejects invalid SHA-256 formats and non-JSON payloads", async () => {
    expect(await verifySha256Hex("abc", "not-hex")).toBe(false);
    await expect(parseAndVerifyModelPackage("{bad json")).rejects.toThrow(
      ModelIntegrityError,
    );
  });
});
