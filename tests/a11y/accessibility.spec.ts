import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { completeAssessmentFlow } from "../e2e/helpers";

const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

const STATIC_ROUTES = [
  "/",
  "/method",
  "/privacy",
  "/accessibility",
  "/terms",
  "/unknown-404-route",
];

async function setTheme(page: Page, theme: "light" | "dark") {
  await page.evaluate((target) => {
    window.localStorage.setItem("heart-risk-theme", target);
    document.documentElement.setAttribute("data-theme", target);
  }, theme);
}

async function expectNoAxeViolations(page: Page, label: string) {
  await page.waitForLoadState("networkidle");
  const isFirefox =
    page.context().browser()?.browserType().name() === "firefox";
  const builder = new AxeBuilder({ page }).withTags(WCAG_TAGS);
  if (isFirefox) {
    // Firefox Playwright's multi-frame runPartial crashes on client-navigated /result; legacy mode scans the same DOM rules without runPartial.
    builder.setLegacyMode(true);
  }
  const results = await builder.analyze();
  const formatted = results.violations.map(
    (v) =>
      `${v.id} [${v.impact ?? "unknown"}]: ${v.description} (${String(v.nodes.length)} nodes -> ${v.nodes[0]?.target.join(" ") ?? ""})`,
  );
  expect(
    results.violations,
    `Accessibility violations on ${label}:\n${formatted.join("\n")}`,
  ).toEqual([]);
}

test.describe("axe-core WCAG 2.2 AA accessibility scans (REQ-011)", () => {
  for (const theme of ["light", "dark"] as const) {
    test(`has zero WCAG violations across static routes in ${theme} theme`, async ({
      page,
    }) => {
      for (const route of STATIC_ROUTES) {
        await page.goto(route);
        await setTheme(page, theme);
        await expectNoAxeViolations(page, `${route} (${theme})`);
      }
    });

    test(`has zero WCAG violations across assessment steps in ${theme} theme`, async ({
      page,
    }) => {
      await page.goto("/assess");
      await expect(page.locator('form[data-hydrated="true"]')).toBeVisible();
      await setTheme(page, theme);
      await expectNoAxeViolations(page, `/assess step 1 (${theme})`);

      await page.getByRole("textbox", { name: "Age (years)" }).fill("54");
      await page.getByRole("radio", { name: "Female", exact: true }).check();
      await page.locator('input[name="hasExistingCvd"][value="no"]').check();
      await page.getByRole("button", { name: "Continue" }).click();

      await expect(page.getByText("Step 2 of 3")).toBeVisible();
      await setTheme(page, theme);
      await expectNoAxeViolations(page, `/assess step 2 (${theme})`);

      await page
        .getByRole("textbox", { name: "Systolic blood pressure" })
        .fill("134");
      await page
        .getByRole("textbox", { name: "Total cholesterol" })
        .fill("210");
      await page.getByRole("textbox", { name: "HDL cholesterol" }).fill("50");
      await page
        .getByRole("textbox", { name: "Body mass index (kg/m2)" })
        .fill("26.5");
      await page
        .getByRole("textbox", { name: "Kidney function (eGFR)" })
        .fill("88");
      await page.getByRole("button", { name: "Continue" }).click();

      await expect(page.getByText("Step 3 of 3")).toBeVisible();
      await setTheme(page, theme);
      await expectNoAxeViolations(page, `/assess step 3 (${theme})`);
    });

    test(`has zero WCAG violations on eligible result in ${theme} theme`, async ({
      page,
    }) => {
      await completeAssessmentFlow(page, { age: "54", existingCvd: "no" });
      await page
        .getByRole("heading", {
          name: "Your cardiovascular risk estimate",
        })
        .waitFor();
      await page.waitForLoadState("networkidle");
      await expect(page).toHaveTitle(/Assessment result/i);
      await setTheme(page, theme);
      await expectNoAxeViolations(page, `/result eligible (${theme})`);
    });

    test(`has zero WCAG violations on not-applicable result in ${theme} theme`, async ({
      page,
    }) => {
      await completeAssessmentFlow(page, { age: "25", existingCvd: "no" });
      await page
        .getByRole("heading", { name: "Estimate not applicable" })
        .waitFor();
      await page.waitForLoadState("networkidle");
      await expect(page).toHaveTitle(/Assessment result/i);
      await setTheme(page, theme);
      await expectNoAxeViolations(page, `/result not-applicable (${theme})`);
    });
  }
});

test.describe("keyboard-only accessibility walkthrough (REQ-011)", () => {
  test("supports skip link and full keyboard completion without a mouse", async ({
    page,
    browserName,
  }) => {
    await page.goto("/");
    const skipLink = page.getByRole("link", { name: "Skip to main content" });
    if (browserName === "webkit") {
      await skipLink.focus();
    } else {
      await page.keyboard.press("Tab");
    }
    await expect(skipLink).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/#main-content$/);

    await page.goto("/assess");
    await expect(page.locator('form[data-hydrated="true"]')).toBeVisible();

    const ageInput = page.getByRole("textbox", { name: "Age (years)" });
    await ageInput.focus();
    await expect(ageInput).toBeFocused();
    await page.keyboard.type("52");

    await page.keyboard.press("Tab");
    await page.keyboard.press("Space");
    await expect(
      page.getByRole("radio", { name: "Female", exact: true }),
    ).toBeChecked();

    await page.keyboard.press("Tab");
    await page.keyboard.press("Space");
    await expect(
      page.locator('input[name="hasExistingCvd"][value="no"]'),
    ).toBeChecked();

    await page.getByRole("button", { name: "Continue" }).focus();
    await page.keyboard.press("Enter");
    await expect(page.getByText("Step 2 of 3")).toBeVisible();

    await page
      .getByRole("textbox", { name: "Systolic blood pressure" })
      .focus();
    await page.keyboard.type("128");
    await page.getByRole("textbox", { name: "Total cholesterol" }).focus();
    await page.keyboard.type("200");

    const tcMmolBtn = page
      .getByRole("group", { name: "Total cholesterol unit" })
      .getByRole("button", { name: "mmol/L" });
    await tcMmolBtn.focus();
    await page.keyboard.press("Enter");
    await expect(
      page.getByRole("textbox", { name: "Total cholesterol" }),
    ).toHaveValue("5.17");

    await page.getByRole("textbox", { name: "HDL cholesterol" }).focus();
    await page.keyboard.type("55");
    await page
      .getByRole("textbox", { name: "Body mass index (kg/m2)" })
      .focus();
    await page.keyboard.type("24.5");
    await page.getByRole("textbox", { name: "Kidney function (eGFR)" }).focus();
    await page.keyboard.type("92");

    await page.getByRole("button", { name: "Continue" }).focus();
    await page.keyboard.press("Enter");
    await expect(page.getByText("Step 3 of 3")).toBeVisible();

    for (const field of [
      "onBpMeds",
      "onStatin",
      "hasDiabetes",
      "isCurrentSmoker",
    ]) {
      const radio = page.locator(`input[name="${field}"][value="no"]`);
      await radio.focus();
      await page.keyboard.press("Space");
      await expect(radio).toBeChecked();
    }

    await page.getByRole("button", { name: "Calculate risk estimate" }).focus();
    await page.keyboard.press("Enter");

    await page.waitForURL("**/result");
    await expect(
      page.getByRole("heading", { name: "Your cardiovascular risk estimate" }),
    ).toBeVisible();
  });
});
