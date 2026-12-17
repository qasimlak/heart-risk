import { expect, test } from "@playwright/test";
import { completeAssessmentFlow } from "./helpers";

test.describe("result page layout (REQ-021)", () => {
  test("displays single-sentence estimate, 100-person icon array, ranked factors, and guidance", async ({
    page,
  }) => {
    await completeAssessmentFlow(page, {
      age: "58",
      sex: "Male",
      sbp: "152",
      totalChol: "245",
      hdlChol: "38",
      bmi: "31.5",
      egfr: "68",
      bpMeds: "yes",
      diabetes: "yes",
      smoking: "yes",
    });

    await expect(page.locator(".estimate-lead")).toContainText(
      /Over the next 10 years, about \d+ in 100 people/i,
    );

    const iconArray = page.getByRole("img", {
      name: /out of 100 people estimated/i,
    });
    await expect(iconArray).toBeVisible();
    await expect(iconArray.locator("[data-person-index]")).toHaveCount(100);

    const factorsHeading = page.getByRole("heading", {
      name: "What influenced this estimate",
    });
    await expect(factorsHeading).toBeVisible();
    expect(await page.locator(".factor-item").count()).toBeGreaterThanOrEqual(
      1,
    );

    await expect(
      page.getByRole("heading", {
        name: "What this means and what to do next",
      }),
    ).toBeVisible();
    await expect(page.getByRole("link", { name: "Method page" })).toBeVisible();
  });
});
