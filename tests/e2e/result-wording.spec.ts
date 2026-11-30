import { expect, test } from "@playwright/test";
import { completeAssessmentFlow } from "./helpers";

test.describe("result safe wording (REQ-009)", () => {
  test("uses 'estimate' and 'not a diagnosis' and avoids diagnostic commands", async ({
    page,
  }) => {
    await completeAssessmentFlow(page);

    const mainText = (await page.locator("#main-content").innerText()).trim();
    expect(mainText).toMatch(/\bestimate\b/i);
    expect(mainText).toMatch(/\bnot a diagnosis\b/i);
    expect(mainText).not.toMatch(/\byou (?:do not )?have\b/i);
    expect(mainText).not.toMatch(/personalised suggestions/i);
    expect(mainText).not.toMatch(/high risk of heart disease/i);
  });
});
