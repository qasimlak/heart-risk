// @vitest-environment jsdom

import "@testing-library/jest-dom/vitest";
import { readFileSync } from "node:fs";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AssessmentFlow } from "@/components/AssessmentFlow";
import {
  clearStoredAssessment,
  readStoredAssessment,
} from "@/lib/assessment-session";
import { MODEL_INFO } from "@/lib/model-info";
import { loadVerifiedModelPackage } from "../../packages/risk-engine/src/index.js";

const mockPush = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mockPush,
  }),
}));

const RAW_MODEL_JSON = readFileSync(
  "ml/models/prevent-base-v1.0.0.json",
  "utf8",
);

async function loadTestModel() {
  return loadVerifiedModelPackage(
    RAW_MODEL_JSON,
    MODEL_INFO.expectedFileSha256,
  );
}

describe("AssessmentFlow component (REQ-020, REQ-022)", () => {
  afterEach(() => {
    cleanup();
    clearStoredAssessment();
    mockPush.mockReset();
  });

  it("validates empty step 1 fields inline and sets numeric inputMode", async () => {
    const user = userEvent.setup();
    render(<AssessmentFlow modelLoader={loadTestModel} />);

    expect(screen.getByText("Step 1 of 3")).toBeInTheDocument();
    const ageInput = screen.getByLabelText("Age (years)");
    expect(ageInput).toHaveAttribute("inputmode", "numeric");

    await user.click(screen.getByRole("button", { name: "Continue" }));
    expect(
      screen.getByText("Enter a valid age in years (between 1 and 120)."),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Select sex for the equation reference coefficients."),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Indicate whether cardiovascular disease is already present.",
      ),
    ).toBeInTheDocument();
  });

  it("converts units interactively and checks HDL < total cholesterol before calculating", async () => {
    const user = userEvent.setup();
    const fetchSpy = vi.spyOn(globalThis, "fetch");

    render(<AssessmentFlow modelLoader={loadTestModel} />);

    // Step 1
    await user.type(screen.getByLabelText("Age (years)"), "52");
    await user.click(screen.getByRole("radio", { name: "Female" }));
    await user.click(screen.getByRole("radio", { name: "No known history" }));
    await user.click(screen.getByRole("button", { name: "Continue" }));

    // Step 2
    expect(screen.getByText("Step 2 of 3")).toBeInTheDocument();
    const sbp = screen.getByLabelText("Systolic blood pressure");
    const tc = screen.getByLabelText("Total cholesterol");
    const hdl = screen.getByLabelText("HDL cholesterol");
    expect(sbp).toHaveAttribute("inputmode", "numeric");
    expect(tc).toHaveAttribute("inputmode", "decimal");

    await user.type(sbp, "128");
    await user.type(tc, "200");

    // Toggle Total cholesterol mg/dL -> mmol/L and back
    const tcUnitGroup = screen.getByRole("group", {
      name: "Total cholesterol unit",
    });
    const tcMmolBtn = tcUnitGroup.querySelectorAll("button")[1];
    const tcMgBtn = tcUnitGroup.querySelectorAll("button")[0];
    if (!tcMmolBtn || !tcMgBtn)
      throw new Error("Missing cholesterol unit toggle");
    await user.click(tcMmolBtn);
    expect(tc).toHaveValue("5.17");
    await user.click(tcMgBtn);
    expect(tc).toHaveValue("200");

    // Check HDL >= total inline error
    await user.type(hdl, "210");
    await user.click(screen.getByRole("button", { name: "Weight & height" }));
    await user.type(screen.getByLabelText("Weight"), "70");
    await user.type(screen.getByLabelText("Height in centimetres"), "175");
    expect(screen.getByText(/Computed BMI:/)).toHaveTextContent("22.9 kg/m2");

    // Toggle ft/in and lb conversions
    await user.click(screen.getByRole("button", { name: "ft / in" }));
    expect(screen.getByLabelText("Height feet")).toHaveValue("5");
    await user.click(screen.getByRole("button", { name: "lb" }));
    expect(
      Number((screen.getByLabelText("Weight") as HTMLInputElement).value),
    ).toBeGreaterThan(150);

    await user.type(screen.getByLabelText("Kidney function (eGFR)"), "90");
    await user.click(screen.getByRole("button", { name: "Continue" }));
    expect(
      screen.getByText("HDL cholesterol must be lower than total cholesterol."),
    ).toBeInTheDocument();

    // Fix HDL -> proceed to Step 3
    await user.clear(hdl);
    await user.type(hdl, "55");
    await user.click(screen.getByRole("button", { name: "Continue" }));

    // Step 3
    expect(screen.getByText("Step 3 of 3")).toBeInTheDocument();
    await user.click(
      screen.getByRole("button", { name: "Calculate risk estimate" }),
    );
    expect(
      screen.getByText("Select Yes or No for blood pressure medication."),
    ).toBeInTheDocument();

    const groups = [
      "Blood pressure medication",
      "Statin medication",
      "Diabetes",
      "Current cigarette smoking",
    ];
    for (const legend of groups) {
      const fieldset = screen.getByRole("group", { name: legend });
      const noRadio = fieldset.querySelector('input[value="no"]');
      if (!noRadio) throw new Error(`Missing No radio in ${legend}`);
      await user.click(noRadio);
    }

    await user.click(
      screen.getByRole("button", { name: "Calculate risk estimate" }),
    );

    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith("/result");
    });

    const stored = readStoredAssessment();
    expect(stored).not.toBeNull();
    expect(stored?.result.eligible).toBe(true);
    expect(fetchSpy).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
  });

  it("guides an ineligible adult through to a stored not_applicable assessment", async () => {
    const user = userEvent.setup();
    render(<AssessmentFlow modelLoader={loadTestModel} />);

    await user.type(screen.getByLabelText("Age (years)"), "24");
    await user.click(screen.getByRole("radio", { name: "Male" }));
    await user.click(
      screen.getByRole("radio", {
        name: "Yes, existing cardiovascular disease",
      }),
    );
    expect(screen.getByRole("status")).toHaveTextContent("not applicable");
    await user.click(screen.getByRole("button", { name: "Continue" }));

    await user.type(screen.getByLabelText("Systolic blood pressure"), "120");
    await user.type(screen.getByLabelText("Total cholesterol"), "180");
    await user.type(screen.getByLabelText("HDL cholesterol"), "50");
    await user.type(screen.getByLabelText("Body mass index (kg/m2)"), "24");
    await user.type(screen.getByLabelText("Kidney function (eGFR)"), "95");
    await user.click(screen.getByRole("button", { name: "Continue" }));

    for (const legend of [
      "Blood pressure medication",
      "Statin medication",
      "Diabetes",
      "Current cigarette smoking",
    ]) {
      const fieldset = screen.getByRole("group", { name: legend });
      const noRadio = fieldset.querySelector('input[value="no"]');
      if (!noRadio) throw new Error(`Missing No radio in ${legend}`);
      await user.click(noRadio);
    }

    await user.click(
      screen.getByRole("button", { name: "Calculate risk estimate" }),
    );

    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith("/result");
    });

    const stored = readStoredAssessment();
    expect(stored?.result.eligible).toBe(false);
    if (stored && !stored.result.eligible) {
      expect(stored.result.status).toBe("not_applicable");
    }
  });
});
