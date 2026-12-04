// Post-review polish of Phase 6 (06-UI-REVIEW fix 2), on the fixtures build on port 4174 only (never
// 5173), against the fx-pitch-answers lesson. The Notation legend lists "Your answer" only after a
// tap or placement, and starts collapsed under 768 px.
import { expect, test } from "@playwright/test";

const PREDICT = "/learn/fx-pitch-answers?step=predict-the-pass";
const BOX = "/learn/fx-pitch-answers?step=do-the-box";

test.describe("the Notation legend", () => {
  test("lists Your answer only after a tap or placement", async ({ page }) => {
    await page.goto(BOX);
    const root = page.locator('[data-interaction="tap-pitch"] [data-tap-pitch]');
    await root.waitFor();
    await expect(page.locator('[data-legend-entry="answer-yours"]')).toHaveCount(0);
    await page.locator("[data-answer-handle]").focus();
    await page.keyboard.press("ArrowRight");
    await expect(root).toHaveAttribute("data-answer-state", "placed");
    await expect(page.locator('[data-legend-entry="answer-yours"]')).toHaveCount(1);
    await expect(page.locator('[data-legend-entry="answer-key"]')).toHaveCount(0);
  });

  test("starts collapsed under 768 px and expanded from it", async ({ page }) => {
    for (const [width, expanded] of [
      [375, "false"],
      [767, "false"],
      [768, "true"],
      [1440, "true"],
    ] as const) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(BOX);
      const legend = page.locator("[data-legend]").first();
      await expect(legend, `at ${width} px`).toHaveAttribute("data-expanded", expanded);
    }
  });

  test("a collapsed legend still names every swatch and opens with its button", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto(PREDICT);
    const legend = page.locator("[data-legend]").first();
    await expect(legend).toHaveAttribute("data-expanded", "false");
    const entries = legend.locator("[data-legend-entry]");
    // The entries mount after the legend; wait for the first before counting (07-16 race).
    await expect(entries.first()).toBeAttached();
    expect(await entries.count()).toBeGreaterThan(0);
    for (const label of await entries.allInnerTexts()) expect(label.trim()).not.toBe("");
    await legend.getByRole("button", { name: "Expand notation" }).click();
    await expect(legend).toHaveAttribute("data-expanded", "true");
  });
});
