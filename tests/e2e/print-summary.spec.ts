import { expect, test } from "@playwright/test";
import { completeAssessmentFlow } from "./helpers";

test.describe("printable browser summary (REQ-015)", () => {
  test("shows date, inputs, model version, and disclaimers in print view while hiding controls", async ({
    page,
  }) => {
    await completeAssessmentFlow(page, {
      age: "61",
      sbp: "144",
      totalChol: "230",
      hdlChol: "42",
    });

    await page.emulateMedia({ media: "print" });

    const summary = page.locator(".print-summary");
    await expect(summary).toBeVisible();
    await expect(summary).toContainText(/\d{4}-\d{2}-\d{2}/);
    await expect(summary).toContainText("61 years");
    await expect(summary).toContainText("144 mmHg");
    await expect(summary).toContainText("aha-prevent-base");
    await expect(summary).toContainText("v1.0.0");
    await expect(summary).toContainText(/not a medical diagnosis/i);

    await expect(
      page.getByRole("button", { name: "Print or save summary" }),
    ).toBeHidden();
  });
});
