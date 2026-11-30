import { expect, test } from "@playwright/test";

test.describe("zero network leakage & zero third-party resources (REQ-001, REQ-017)", () => {
  test("never loads third-party scripts/fonts and never transmits any health input", async ({
    page,
  }) => {
    const allRequests: Array<{
      url: string;
      method: string;
      postData: string | null;
    }> = [];
    const postSubmitRequests: Array<{
      url: string;
      method: string;
      postData: string | null;
    }> = [];
    let recordingSubmission = false;

    page.on("request", (req) => {
      const entry = {
        url: req.url(),
        method: req.method(),
        postData: req.postData(),
      };
      allRequests.push(entry);
      if (recordingSubmission) {
        postSubmitRequests.push(entry);
      }
    });

    await page.goto("/assess");
    await expect(page.locator('form[data-hydrated="true"]')).toBeVisible();
    await expect(page.getByText("Step 1 of 3")).toBeVisible();

    const distinctiveValues = ["63", "157", "249", "39", "31.4", "68"];

    await page.getByRole("textbox", { name: "Age (years)" }).fill("63");
    await page.getByRole("radio", { name: "Male", exact: true }).check();
    await page.locator('input[name="hasExistingCvd"][value="no"]').check();
    await page.getByRole("button", { name: "Continue" }).click();

    await page
      .getByRole("textbox", { name: "Systolic blood pressure" })
      .fill("157");
    await page.getByRole("textbox", { name: "Total cholesterol" }).fill("249");
    await page.getByRole("textbox", { name: "HDL cholesterol" }).fill("39");
    await page
      .getByRole("textbox", { name: "Body mass index (kg/m2)" })
      .fill("31.4");
    await page
      .getByRole("textbox", { name: "Kidney function (eGFR)" })
      .fill("68");
    await page.getByRole("button", { name: "Continue" }).click();

    await page.locator('input[name="onBpMeds"][value="yes"]').check();
    await page.locator('input[name="onStatin"][value="no"]').check();
    await page.locator('input[name="hasDiabetes"][value="yes"]').check();
    await page.locator('input[name="isCurrentSmoker"][value="yes"]').check();

    recordingSubmission = true;
    await page.getByRole("button", { name: "Calculate risk estimate" }).click();
    await page.waitForURL("**/result");
    await expect(
      page.getByRole("heading", { name: "Your cardiovascular risk estimate" }),
    ).toBeVisible();

    // Verify all requests stay strictly same-origin (no external CDNs, fonts, trackers, analytics)
    for (const req of allRequests) {
      expect(
        req.url.startsWith("http://127.0.0.1:3000/") ||
          req.url.startsWith("data:") ||
          req.url.startsWith("blob:"),
        `Unexpected third-party request: ${req.url}`,
      ).toBe(true);
    }

    // Verify zero POST requests and zero entered health values in query string, path segment, or body
    for (const req of postSubmitRequests) {
      expect(req.method).toBe("GET");
      expect(req.postData).toBeNull();
      const parsedUrl = new URL(req.url);
      for (const secretInput of distinctiveValues) {
        expect(parsedUrl.search).not.toContain(secretInput);
      }
      // Static assets or /result route or local model fetch only
      const path = parsedUrl.pathname;
      expect(
        path === "/result" ||
          path === "/models/prevent-base-v1.0.0.json" ||
          path.startsWith("/_next/"),
        `Unexpected request path after calculation trigger: ${req.url}`,
      ).toBe(true);
    }
  });
});
