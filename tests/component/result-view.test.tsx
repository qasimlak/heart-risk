// @vitest-environment jsdom

import "@testing-library/jest-dom/vitest";
import { readFileSync } from "node:fs";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ResultView } from "@/components/ResultView";
import {
  clearStoredAssessment,
  saveStoredAssessment,
  type StoredAssessmentRecord,
} from "@/lib/assessment-session";
import { MODEL_INFO } from "@/lib/model-info";
import type { AssessmentInput } from "../../packages/model-schema/src/index.js";
import {
  estimatePreventRisk,
  loadVerifiedModelPackage,
} from "../../packages/risk-engine/src/index.js";

const RAW_MODEL_JSON = readFileSync(
  "ml/models/prevent-base-v1.0.0.json",
  "utf8",
);

async function makeRecord(
  overrides: Partial<AssessmentInput> = {},
  horizon: "10yr" | "30yr" = "10yr",
): Promise<StoredAssessmentRecord> {
  const model = await loadVerifiedModelPackage(
    RAW_MODEL_JSON,
    MODEL_INFO.expectedFileSha256,
  );
  const input: AssessmentInput = {
    ageYears: 54,
    sex: "male",
    hasExistingCvd: false,
    systolicBpMmHg: 146,
    totalCholesterol: { value: 235, unit: "mg/dL" },
    hdlCholesterol: { value: 40, unit: "mg/dL" },
    bodySize: {
      mode: "measurements",
      weight: { value: 84, unit: "kg" },
      height: { unit: "cm", cm: 176 },
    },
    egfrMlMin: 78,
    onBpMeds: true,
    onStatin: false,
    hasDiabetes: true,
    isCurrentSmoker: true,
    ...overrides,
  };
  const result = estimatePreventRisk(model, input, { horizon });
  return {
    assessedAtIso: "2026-11-30T12:00:00.000Z",
    horizon,
    input,
    result,
  };
}

describe("ResultView component (REQ-008, REQ-009, REQ-014, REQ-015, REQ-021)", () => {
  afterEach(() => {
    cleanup();
    clearStoredAssessment();
    vi.restoreAllMocks();
  });

  it("prompts the user cleanly when no active assessment exists", () => {
    render(<ResultView />);
    expect(
      screen.getByText(/No active assessment result/i),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Start guided assessment" }),
    ).toHaveAttribute("href", "/assess");
  });

  it("displays 'not applicable' without numeric estimates for ineligible profiles", async () => {
    const record = await makeRecord({
      ageYears: 27,
      hasExistingCvd: true,
    });
    saveStoredAssessment(record);
    render(<ResultView />);

    expect(
      screen.getByRole("heading", { name: "Estimate not applicable" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/No numeric cardiovascular risk estimate is shown/i),
    ).toBeInTheDocument();
    expect(screen.getByText(/primary prevention/i)).toBeInTheDocument();
    expect(screen.getByText(/starting at age 30 years/i)).toBeInTheDocument();
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });

  it("renders single-sentence estimate, 100-person icon array, ranked factors, and print summary", async () => {
    const user = userEvent.setup();
    const printSpy = vi
      .spyOn(window, "print")
      .mockImplementation(() => undefined);

    const record = await makeRecord();
    saveStoredAssessment(record);
    render(<ResultView />);

    expect(
      screen.getByRole("heading", {
        name: "Your cardiovascular risk estimate",
      }),
    ).toBeInTheDocument();
    expect(screen.getByText(/Over the next/i)).toHaveTextContent(/in 100/);
    expect(screen.getByText(/not a diagnosis/i)).toBeInTheDocument();

    // Verify 100-person SVG icon array renders cleanly
    const arrayEl = screen.getByRole("img", {
      name: /out of 100 people estimated/i,
    });
    expect(arrayEl.querySelectorAll("[data-person-index]")).toHaveLength(100);

    // Verify ranked factors & safe educational links
    expect(
      screen.getByRole("heading", { name: "What influenced this estimate" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /American Heart Association/i }),
    ).toHaveAttribute("href", "https://www.heart.org");

    // Verify printable summary table fields & disclaimers
    expect(screen.getByText("2026-11-30")).toBeInTheDocument();
    expect(screen.getByText("146 mmHg")).toBeInTheDocument();
    expect(screen.getByText(/aha-prevent-base/)).toBeInTheDocument();
    expect(
      screen.getByText(/2026-11-30; verified SHA-256/),
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: "Print or save summary" }),
    );
    expect(printSpy).toHaveBeenCalledTimes(1);

    await user.click(
      screen.getByRole("button", { name: "Clear result from tab" }),
    );
    expect(
      screen.getByText(/No active assessment result/i),
    ).toBeInTheDocument();
  });
});
