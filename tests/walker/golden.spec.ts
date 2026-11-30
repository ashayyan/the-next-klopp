// The golden lesson's own checks (07-07, GOLD-02), on the fixtures build on port 4174 only (never
// 5173): the regulation date line on every rule card, the predict-then-reveal answer notation, the
// connect rows and the reduced-motion draw of the answer mark. The generic walker already walks
// every screen; these tests pin what is particular to this lesson. Titles start "golden:".
import { expect, test } from "@playwright/test";
import { expectNoAxeViolations } from "./passes.ts";

const LESSON = "/learn/pitch-dimensions";
const step = (id: string) => `${LESSON}?step=${id}`;

/** Every screen of the lesson that holds a `<Rule>` card (the validator's `rule-dates` source). */
const RULE_STEPS = ["see-law-one-range", "see-international-range"];

/** Pick the first option (the wrong one), lock it in and press "See the answer". */
async function guessThenReveal(page: import("@playwright/test").Page) {
  await page.goto(step("predict-where-105-sits"));
  const slot = page.locator('[data-interaction="predict-then-reveal"]');
  await slot.getByRole("radio", { name: "Near the smallest legal size", exact: true }).click();
  await slot.getByRole("button", { name: "Lock in my guess", exact: true }).click();
  await page.getByRole("button", { name: "See the answer", exact: true }).click();
  await expect(page).toHaveURL(/step=reveal-where-105-sits/);
}

test.describe("golden: pitch-dimensions", () => {
  test("golden: every rule card carries the regulation date line", async ({ page }) => {
    for (const id of RULE_STEPS) {
      await page.goto(step(id));
      const cards = page.locator("[data-rule]");
      await expect(cards.first(), `${id}: a rule card`).toBeVisible();
      const lines = page.locator("[data-rule-dates]");
      // One line under the lesson title and one per card.
      const count = await cards.count();
      await expect(lines, `${id}: a date line per card plus the title's`).toHaveCount(count + 1);
      for (const text of await lines.allTextContents()) {
        expect(text, `${id}: date line`).toMatch(
          /^Effective from 1 July 2026 · As of \d+ \w+ \d{4}/,
        );
      }
    }
  });

  test("golden: the reveal shows one answer diamond and the guess beside the answer", async ({
    page,
  }) => {
    await guessThenReveal(page);
    const board = page.locator('[data-size-still="answer"]');
    await expect(board).toBeVisible();
    await expect(board.locator("[data-answer-mark]")).toHaveCount(1);
    await expect(board.locator('[data-answer-mark] [data-glyph="answer-key"]')).toHaveCount(1);
    await expect(page.locator('[data-legend-entry="answer-key"]')).toHaveCount(1);
    const guess = page.locator('[data-reveal-row="guess"]');
    await expect(guess).toContainText("Your guess: Near the smallest legal size");
    await expect(guess.locator("[data-reveal-verdict]")).not.toHaveText("");
    await expect(page.locator('[data-reveal-row="answer"]')).toContainText(
      "What happened: Near the middle of both ranges",
    );
    await expect(page.locator("[data-reveal]")).toContainText(
      "105 m is the middle of 90–120 m, and 68 m is half a metre above the middle of 45–90 m.",
    );
    await expectNoAxeViolations(page, "golden reveal after a guess");
  });

  test("golden: the connect screen lists two rows that link to the shipped lessons", async ({
    page,
  }) => {
    await page.goto(step("connect-markings"));
    const rows = page.locator("[data-lesson-step] [data-list-row]");
    await expect(rows).toHaveCount(2);
    await expect(rows.nth(0)).toContainText("Pitch markings");
    await expect(rows.nth(1)).toContainText("Boxes and areas");
    // Both lessons ship with Chapter 1 (08-26), so a row is a link and not "Coming next" any more.
    for (let i = 0; i < 2; i += 1) {
      await expect(rows.nth(i)).toHaveAttribute("data-list-row", "link");
      await expect(rows.nth(i)).not.toContainText("Coming next");
    }
    await expect(page.locator("[data-lesson-step] [data-list-row] a")).toHaveCount(2);
    await expect(rows.nth(0).locator("a")).toHaveAttribute("href", "/learn/pitch-markings");
    await expect(rows.nth(1).locator("a")).toHaveAttribute("href", "/learn/pitch-areas");
    await expectNoAxeViolations(page, "golden connect screen");
  });

  test("golden: with reduced motion the answer diamond draws with no animation", async ({
    page,
  }) => {
    const duration = () =>
      page
        .locator("[data-answer-mark]")
        .evaluate((el) => Number.parseFloat(getComputedStyle(el).animationDuration));
    await guessThenReveal(page);
    expect(await duration(), "normal motion draws over --duration-draw").toBeGreaterThan(0);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.reload();
    await expect(page.locator("[data-answer-mark]")).toHaveCount(1);
    expect(await duration(), "reduced motion draws at once").toBe(0);
  });
});
