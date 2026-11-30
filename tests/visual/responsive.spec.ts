import { expect, test } from "@playwright/test";
import { completeAssessmentFlow } from "../e2e/helpers";

test.describe("mobile-first 360 px layout, self-hosted font, and theme switching (REQ-023, REQ-024)", () => {
  test("has zero horizontal scroll across core routes and preserves >= 44 px targets", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 360, height: 800 });

    for (const path of ["/", "/assess", "/method", "/privacy"]) {
      await page.goto(path);
      const metrics = await page.evaluate(async () => {
        await document.fonts.ready;
        const overflow =
          document.documentElement.scrollWidth > window.innerWidth;
        const bodyFont = getComputedStyle(document.body).fontFamily;
        const loadedFaces = Array.from(document.fonts)
          .filter((f) => f.status === "loaded")
          .map((f) => f.family);
        const minTarget = Array.from(
          document.querySelectorAll(".btn, .nav-link"),
        ).every((el) => el.getBoundingClientRect().height >= 44);
        return { overflow, bodyFont, loadedFaces, minTarget };
      });

      expect(metrics.overflow, `Horizontal overflow at 360 px on ${path}`).toBe(
        false,
      );
      expect(metrics.minTarget, `Interactive target < 44 px on ${path}`).toBe(
        true,
      );
      expect(metrics.bodyFont).toContain("Inter Variable");
    }

    // Landscape phone check (640x360)
    await page.setViewportSize({ width: 640, height: 360 });
    await completeAssessmentFlow(page);
    const resultOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(resultOverflow).toBe(false);
  });

  test("toggles light and dark themes via data-theme attribute without reload", async ({
    page,
  }) => {
    await page.goto("/");
    const toggle = page.getByRole("button", { name: /Switch colour theme/i });
    await expect(toggle).toBeVisible();

    await toggle.click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");

    await toggle.click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

    await toggle.click();
    await expect(page.locator("html")).not.toHaveAttribute("data-theme");
  });
});
