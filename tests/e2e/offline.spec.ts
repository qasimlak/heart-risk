import { expect, test } from "@playwright/test";

test.describe("offline support after first visit (REQ-016)", () => {
  test("works offline for assessment calculation after initial visit", async ({
    page,
    context,
  }) => {
    await page.goto("/");
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
    });

    const isControlled = await page.evaluate(
      () => navigator.serviceWorker.controller !== null,
    );
    if (!isControlled) {
      await page.reload();
      await page.evaluate(async () => {
        await navigator.serviceWorker.ready;
      });
    }

    // Visit /assess once so browser/router chunks and cached resources are warmed, then verify full offline navigation & calculation
    await page.goto("/assess");
    await expect(page.getByText("Step 1 of 3")).toBeVisible();

    await context.setOffline(true);

    // Full offline reload + 3-step assessment + calculation -> /result
    await page.reload();
    await expect(page.locator('form[data-hydrated="true"]')).toBeVisible();
    await expect(page.getByText("Step 1 of 3")).toBeVisible();

    await page.getByRole("textbox", { name: "Age (years)" }).fill("50");
    await page.getByRole("radio", { name: "Female" }).check();
    await page.locator('input[name="hasExistingCvd"][value="no"]').check();
    await page.getByRole("button", { name: "Continue" }).click();

    await expect(page.getByText("Step 2 of 3")).toBeVisible();
    await page
      .getByRole("textbox", { name: "Systolic blood pressure" })
      .fill("126");
    await page.getByRole("textbox", { name: "Total cholesterol" }).fill("195");
    await page.getByRole("textbox", { name: "HDL cholesterol" }).fill("54");
    await page
      .getByRole("textbox", { name: "Body mass index (kg/m2)" })
      .fill("24.8");
    await page
      .getByRole("textbox", { name: "Kidney function (eGFR)" })
      .fill("92");
    await page.getByRole("button", { name: "Continue" }).click();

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

    await context.setOffline(false);
  });
});
