import { expect, test } from "@playwright/test";

const EXPECTED_NOTICE =
  "For chest pain, pressure or sudden breathlessness, call the local emergency number now. Do not use this tool.";

const ALL_PATHS = [
  "/",
  "/assess",
  "/result",
  "/method",
  "/privacy",
  "/accessibility",
  "/terms",
  "/unknown-404-path",
];

test.describe("emergency notice visibility across every page (REQ-010)", () => {
  for (const path of ALL_PATHS) {
    test(`shows exact emergency notice on ${path}`, async ({ page }) => {
      await page.goto(path);
      const notice = page.getByRole("note", { name: "Emergency notice" });
      await expect(notice).toBeVisible();
      await expect(notice).toContainText(EXPECTED_NOTICE);
    });
  }
});
