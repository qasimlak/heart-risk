import { expect, test } from "@playwright/test";

test.describe("three-step guided assessment E2E (REQ-020)", () => {
  test("validates errors inline, supports unit toggles, and navigates to /result", async ({
    page,
  }) => {
    await page.goto("/assess");
    await expect(page.locator('form[data-hydrated="true"]')).toBeVisible();
    await expect(page.getByText("Step 1 of 3")).toBeVisible();

    const age = page.getByRole("textbox", { name: "Age (years)" });
    await expect(age).toHaveAttribute("inputmode", "numeric");

    // Step 1 empty submit shows inline validation
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(
      page.getByText("Enter a valid age in years (between 1 and 120)."),
    ).toBeVisible();

    await age.fill("52");
    await page.getByRole("radio", { name: "Female" }).check();
    await page.locator('input[name="hasExistingCvd"][value="no"]').check();
    await page.getByRole("button", { name: "Continue" }).click();

    // Step 2 inline help, numeric/decimal keyboards & unit toggles
    await expect(page.getByText("Step 2 of 3")).toBeVisible();
    await expect(
      page.getByText(/Top number of a blood pressure reading/i),
    ).toBeVisible();

    const tc = page.getByRole("textbox", { name: "Total cholesterol" });
    await expect(tc).toHaveAttribute("inputmode", "decimal");
    await page
      .getByRole("textbox", { name: "Systolic blood pressure" })
      .fill("128");
    await tc.fill("200");

    const tcGroup = page.getByRole("group", { name: "Total cholesterol unit" });
    await tcGroup.getByRole("button", { name: "mmol/L" }).click();
    await expect(tc).toHaveValue("5.17");
    await tcGroup.getByRole("button", { name: "mg/dL" }).click();
    await expect(tc).toHaveValue("200");

    await page.getByRole("textbox", { name: "HDL cholesterol" }).fill("55");
    await page.getByRole("button", { name: "Weight & height" }).click();
    await page.getByRole("textbox", { name: "Weight" }).fill("70");
    await page
      .getByRole("textbox", { name: "Height in centimetres" })
      .fill("175");
    await expect(page.getByText(/Computed BMI:/)).toContainText("22.9 kg/m2");

    await page
      .getByRole("textbox", { name: "Kidney function (eGFR)" })
      .fill("90");
    await page.getByRole("button", { name: "Continue" }).click();

    // Step 3 -> Result
    await expect(page.getByText("Step 3 of 3")).toBeVisible();
    await page.locator('input[name="onBpMeds"][value="no"]').check();
    await page.locator('input[name="onStatin"][value="no"]').check();
    await page.locator('input[name="hasDiabetes"][value="no"]').check();
    await page.locator('input[name="isCurrentSmoker"][value="no"]').check();
    await page.getByRole("button", { name: "Calculate risk estimate" }).click();

    await page.waitForURL("**/result");
    await expect(
      page.getByRole("heading", { name: "Your cardiovascular risk estimate" }),
    ).toBeVisible();
  });
});
