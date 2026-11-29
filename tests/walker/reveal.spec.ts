// Post-review polish of Phase 6 (06-UI-REVIEW fix 1), on the fixtures build on port 4174 only (never
// 5173), against the fx-pitch-answers lesson. The reveal screen draws the real pass, the answer
// diamond and, when a tap is stored, the ring and the gap line; with no tap it says so in words and
// the CTA stays beside its content.
import { expect, type Page, test } from "@playwright/test";
import { NO_TAP_LINE } from "../../src/content/mdx/TapReveal.tsx";
import { expectNoAxeViolations } from "./passes.ts";

const PREDICT = "/learn/fx-pitch-answers?step=predict-the-pass";
const REVEAL = "/learn/fx-pitch-answers?step=reveal-the-pass";
const REVEAL_BOARD = "[data-tap-reveal]";

/** Place the answer 20 m short of the receiver by keyboard, check it and open the reveal screen. */
async function answerThenReveal(page: Page) {
  await page.goto(PREDICT);
  const root = page.locator('[data-interaction="tap-pitch"] [data-tap-pitch]');
  await root.waitFor();
  await page.locator("[data-answer-handle]").focus();
  for (let i = 0; i < 4; i += 1) await page.keyboard.press("Shift+ArrowRight");
  await root.getByRole("button", { name: "Check answer", exact: true }).click();
  await expect(root).toHaveAttribute("data-answer-state", "checked");
  await page.getByRole("button", { name: "See the answer", exact: true }).click();
  await expect(page).toHaveURL(/step=reveal-the-pass/);
}

test.describe("the reveal screen", () => {
  test("with no stored tap it draws the real pass, says so, and has no gap line", async ({
    page,
  }) => {
    await page.goto(REVEAL);
    const board = page.locator(REVEAL_BOARD);
    await expect(board).toBeVisible();
    await expect(board).toHaveAttribute("data-tap-reveal", "no-tap");
    await expect(board.getByRole("img", { name: /^Pitch/ })).toBeVisible();
    // The true pass is drawn: the six earlier actions plus the seventh, the one that was predicted.
    await expect(board.locator('[data-layer="events"] > *')).toHaveCount(7);
    await expect(board.locator('[data-glyph="answer-key"]')).toHaveCount(1);
    await expect(board.locator('[data-glyph="answer-yours"]')).toHaveCount(0);
    await expect(board.locator('[data-glyph="gap"]')).toHaveCount(0);
    await expect(board.locator("[data-reveal-gap]")).toHaveText(NO_TAP_LINE);
    await expect(page.locator('[data-legend-entry="answer-yours"]')).toHaveCount(0);
    await expect(page.locator('[data-legend-entry="gap"]')).toHaveCount(0);
    await expectNoAxeViolations(page, "reveal screen with no tap");
  });

  test("after a tap it keeps your ring, the answer diamond, the gap line and the gap in words", async ({
    page,
  }) => {
    await answerThenReveal(page);
    const board = page.locator(REVEAL_BOARD);
    await expect(board).toHaveAttribute("data-tap-reveal", "tap");
    await expect(board.locator('[data-glyph="answer-yours"]')).toHaveCount(1);
    await expect(board.locator('[data-glyph="answer-key"]')).toHaveCount(1);
    await expect(board.locator('[data-glyph="gap"]')).toHaveCount(1);
    await expect(board.locator("[data-reveal-gap]")).toHaveText(/^About \d+ m /);
    for (const id of ["answer-yours", "answer-key", "gap"]) {
      await expect(page.locator(`[data-legend-entry="${id}"]`)).toHaveCount(1);
    }
    await expectNoAxeViolations(page, "reveal screen with a tap");
  });

  test("the stored tap comes back after a reload of the reveal screen", async ({ page }) => {
    await answerThenReveal(page);
    await expect(page.locator(REVEAL_BOARD)).toHaveAttribute("data-tap-reveal", "tap");
    // A fresh page load has no visit memory, so the tap can only come from storage.
    await page.goto(REVEAL);
    await expect(page.locator(REVEAL_BOARD)).toHaveAttribute("data-tap-reveal", "tap");
    await expect(page.locator(`${REVEAL_BOARD} [data-glyph="gap"]`)).toHaveCount(1);
  });

  test("the CTA stays beside its content: the nav sits right under the pitch at 1440", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(REVEAL);
    const board = page.locator(REVEAL_BOARD);
    await expect(board).toBeVisible();
    const cta = page.getByRole("button", { name: /^Continue to /, exact: false });
    await expect(cta).toBeVisible();
    const [b, c] = await Promise.all([board.boundingBox(), cta.boundingBox()]);
    if (!b || !c) throw new Error("no boxes");
    // The CTA is inside the page's content columns and not far below the pitch (no dead space).
    expect(c.y - (b.y + b.height)).toBeLessThan(400);
    expect(c.x + c.width).toBeLessThanOrEqual(1440);
  });
});
