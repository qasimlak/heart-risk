import { expect, test } from "@playwright/test";
import { completeAssessmentFlow } from "./helpers";

test.describe("model version and review date visibility (REQ-014)", () => {
  test("shows model version and last review date on Result page and footer", async ({
    page,
  }) => {
    await completeAssessmentFlow(page);

    const footer = page.locator("footer");
    await expect(footer).toContainText("aha-prevent-base");
    await expect(footer).toContainText("v1.0.0");
    await expect(footer).toContainText("2026-11-30");

    const summary = page.locator(".print-summary");
    await expect(summary).toContainText("aha-prevent-base");
    await expect(summary).toContainText("v1.0.0");
    await expect(summary).toContainText("2026-11-30");
  });
});
