import fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  cholesterolToMgDl,
  cholesterolToMmolL,
  cmToFeetInches,
  computeBmi,
  feetInchesToCm,
  kgToLb,
  lbToKg,
  mgDlToMmolL,
  mmolLToMgDl,
  roundHalfUp,
} from "../../packages/risk-engine/src/index.js";

describe("unit conversions property tests (REQ-006)", () => {
  it("cholesterol mg/dL <-> mmol/L round-trips without loss", () => {
    fc.assert(
      fc.property(
        fc.double({ min: 10, max: 500, noNaN: true, noDefaultInfinity: true }),
        (mgDl) => {
          const roundTrip = mmolLToMgDl(mgDlToMmolL(mgDl));
          expect(Math.abs(roundTrip - mgDl)).toBeLessThan(1e-9);
        },
      ),
      { numRuns: 200 },
    );

    fc.assert(
      fc.property(
        fc.double({ min: 0.2, max: 15, noNaN: true, noDefaultInfinity: true }),
        (mmol) => {
          const mgDl = cholesterolToMgDl({ value: mmol, unit: "mmol/L" });
          const back = cholesterolToMmolL({ value: mgDl, unit: "mg/dL" });
          expect(Math.abs(back - mmol)).toBeLessThan(1e-9);
        },
      ),
      { numRuns: 200 },
    );
  });

  it("weight kg <-> lb and height cm <-> ft/in round-trip accurately", () => {
    fc.assert(
      fc.property(
        fc.double({ min: 20, max: 350, noNaN: true, noDefaultInfinity: true }),
        (kg) => {
          const roundTrip = lbToKg(kgToLb(kg));
          expect(Math.abs(roundTrip - kg)).toBeLessThan(1e-9);
        },
      ),
      { numRuns: 200 },
    );

    fc.assert(
      fc.property(
        fc.double({ min: 50, max: 250, noNaN: true, noDefaultInfinity: true }),
        (cm) => {
          const { feet, inches } = cmToFeetInches(cm);
          expect(Number.isInteger(feet)).toBe(true);
          expect(inches).toBeGreaterThanOrEqual(0);
          expect(inches).toBeLessThan(12);
          const roundTripCm = feetInchesToCm(feet, inches);
          expect(Math.abs(roundTripCm - cm)).toBeLessThan(1e-9);
        },
      ),
      { numRuns: 200 },
    );
  });

  it("computes identical BMI whether body size is given in metric or imperial units", () => {
    fc.assert(
      fc.property(
        fc.double({ min: 35, max: 200, noNaN: true, noDefaultInfinity: true }),
        fc.double({
          min: 120,
          max: 220,
          noNaN: true,
          noDefaultInfinity: true,
        }),
        (weightKg, heightCm) => {
          const metricBmi = computeBmi({
            mode: "measurements",
            weight: { value: weightKg, unit: "kg" },
            height: { unit: "cm", cm: heightCm },
          });
          const imperialHeight = cmToFeetInches(heightCm);
          const imperialBmi = computeBmi({
            mode: "measurements",
            weight: { value: kgToLb(weightKg), unit: "lb" },
            height: {
              unit: "ft_in",
              feet: imperialHeight.feet,
              inches: imperialHeight.inches,
            },
          });
          expect(Math.abs(metricBmi - imperialBmi)).toBeLessThan(1e-9);
        },
      ),
      { numRuns: 150 },
    );
  });

  it("roundHalfUp is idempotent for fixed precision", () => {
    fc.assert(
      fc.property(
        fc.double({ min: 0, max: 1, noNaN: true, noDefaultInfinity: true }),
        (p) => {
          const once = roundHalfUp(p, 3);
          const twice = roundHalfUp(once, 3);
          expect(once).toBe(twice);
          expect(once).toBeGreaterThanOrEqual(0);
          expect(once).toBeLessThanOrEqual(1);
        },
      ),
      { numRuns: 200 },
    );
  });
});
