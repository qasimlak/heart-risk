import { expect, test } from "@playwright/test";
import { completeAssessmentFlow } from "./helpers";

test.describe("eligibility gate E2E (REQ-008)", () => {
  test("shows not applicable without numeric score below age 30", async ({
    page,
  }) => {
    await completeAssessmentFlow(page, { age: "25", existingCvd: "no" });
    await expect(
      page.getByRole("heading", { name: "Estimate not applicable" }),
    ).toBeVisible();
    await expect(
      page.getByText(/No numeric cardiovascular risk estimate is shown/i),
    ).toBeVisible();
    await expect(page.getByText(/starting at age 30 years/i)).toBeVisible();
    await expect(page.getByRole("img")).toHaveCount(0);
  });

  test("shows not applicable when existing cardiovascular disease is reported", async ({
    page,
  }) => {
    await completeAssessmentFlow(page, { age: "55", existingCvd: "yes" });
    await expect(
      page.getByRole("heading", { name: "Estimate not applicable" }),
    ).toBeVisible();
    await expect(page.getByText(/primary prevention/i)).toBeVisible();
    await expect(page.getByRole("img")).toHaveCount(0);
  });

  test("shows not applicable when age exceeds 59 on the 30-year horizon", async ({
    page,
  }) => {
    await completeAssessmentFlow(page, {
      horizon: "30yr",
      age: "66",
      existingCvd: "no",
    });
    await expect(
      page.getByRole("heading", { name: "Estimate not applicable" }),
    ).toBeVisible();
    await expect(page.getByText(/through age 59 years/i)).toBeVisible();
  });
});
