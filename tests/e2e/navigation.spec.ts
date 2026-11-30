import { expect, test } from "@playwright/test";

const ROUTES: ReadonlyArray<[string, RegExp]> = [
  ["/", /Cardiovascular risk estimate that stays on your device/i],
  ["/assess", /About you/i],
  ["/result", /Assessment result/i],
  ["/method", /Method, formulas, and limits/i],
  ["/privacy", /Privacy notice/i],
  ["/accessibility", /Accessibility statement/i],
  ["/terms", /Terms and disclaimer/i],
];

test.describe("required routes and 404 navigation (REQ-026)", () => {
  for (const [path, heading] of ROUTES) {
    test(`renders ${path} cleanly`, async ({ page }) => {
      const response = await page.goto(path);
      expect(response?.status()).toBe(200);
      await expect(page.getByRole("heading", { name: heading })).toBeVisible();
    });
  }

  test("renders the calm 404 page on unknown routes", async ({ page }) => {
    await page.goto("/non-existent-route-xyz");
    await expect(
      page.getByRole("heading", { name: "Page not found" }),
    ).toBeVisible();
    await expect(page.getByRole("link", { name: "Go to Home" })).toBeVisible();
  });
});
