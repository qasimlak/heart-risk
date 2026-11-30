import { expect, type Page } from "@playwright/test";

export interface E2EAssessmentInputs {
  horizon?: "10yr" | "30yr";
  age?: string;
  sex?: "Female" | "Male";
  existingCvd?: "no" | "yes";
  sbp?: string;
  totalChol?: string;
  hdlChol?: string;
  bmi?: string;
  egfr?: string;
  bpMeds?: "no" | "yes";
  statin?: "no" | "yes";
  diabetes?: "no" | "yes";
  smoking?: "no" | "yes";
}

export async function completeAssessmentFlow(
  page: Page,
  overrides: E2EAssessmentInputs = {},
): Promise<void> {
  const vals = {
    horizon: "10yr",
    age: "56",
    sex: "Female",
    existingCvd: "no",
    sbp: "138",
    totalChol: "215",
    hdlChol: "48",
    bmi: "27.4",
    egfr: "84",
    bpMeds: "no",
    statin: "no",
    diabetes: "no",
    smoking: "no",
    ...overrides,
  };

  await page.goto("/assess");
  await expect(page.locator('form[data-hydrated="true"]')).toBeVisible();
  await expect(page.getByText("Step 1 of 3")).toBeVisible();

  await page.locator(`input[name="horizon"][value="${vals.horizon}"]`).check();
  await page.getByRole("textbox", { name: "Age (years)" }).fill(vals.age);
  await page.getByRole("radio", { name: vals.sex, exact: true }).check();
  await page
    .locator(`input[name="hasExistingCvd"][value="${vals.existingCvd}"]`)
    .check();
  await page.getByRole("button", { name: "Continue" }).click();

  await expect(page.getByText("Step 2 of 3")).toBeVisible();
  await page
    .getByRole("textbox", { name: "Systolic blood pressure" })
    .fill(vals.sbp);
  await page
    .getByRole("textbox", { name: "Total cholesterol" })
    .fill(vals.totalChol);
  await page
    .getByRole("textbox", { name: "HDL cholesterol" })
    .fill(vals.hdlChol);
  await page
    .getByRole("textbox", { name: "Body mass index (kg/m2)" })
    .fill(vals.bmi);
  await page
    .getByRole("textbox", { name: "Kidney function (eGFR)" })
    .fill(vals.egfr);
  await page.getByRole("button", { name: "Continue" }).click();

  await expect(page.getByText("Step 3 of 3")).toBeVisible();
  await page.locator(`input[name="onBpMeds"][value="${vals.bpMeds}"]`).check();
  await page.locator(`input[name="onStatin"][value="${vals.statin}"]`).check();
  await page
    .locator(`input[name="hasDiabetes"][value="${vals.diabetes}"]`)
    .check();
  await page
    .locator(`input[name="isCurrentSmoker"][value="${vals.smoking}"]`)
    .check();

  await page.getByRole("button", { name: "Calculate risk estimate" }).click();
  await page.waitForURL("**/result");
}
