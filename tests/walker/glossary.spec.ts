// LRN-02: a marked term opens its glossary card beside the word, Escape closes it and focus
// returns to the term. The definition text is read from content/glossary.json, never typed twice.
// The card holds, in order, the term, the definition, the optional visual and the source line, and
// fits a 320 px screen with no sideways scroll. Runs on the fixtures build on port 4174 only
// (never 5173).
import { readFileSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { AXE_TAGS, settle } from "./passes.ts";

interface Entry {
  id: string;
  term: string;
  definition: string;
}
const glossary = JSON.parse(readFileSync("content/glossary.json", "utf8")) as { entries: Entry[] };
const penaltyArea = glossary.entries.find((e) => e.id === "penalty-area");
const goalLine = glossary.entries.find((e) => e.id === "goal-line");

const backFour = glossary.entries.find((e) => e.id === "back-four");

const predictRoute = "/learn/fx-pitch-tools?step=predict-the-area";
const revealRoute = "/learn/fx-pitch-tools?step=reveal-the-area";

test.describe("glossary", () => {
  test("glossary: a term opens its card and Escape returns focus", async ({ page }) => {
    expect(penaltyArea, "seed entry penalty-area").toBeTruthy();
    await page.goto(predictRoute);
    const term = page.locator("[data-glossary-term]").first();
    await expect(term).toBeVisible();
    await term.click();
    const card = page.locator("[data-glossary-card]");
    await expect(card).toBeVisible();
    await expect(card).toContainText(penaltyArea?.definition ?? "");
    await page.keyboard.press("Escape");
    await expect(card).toBeHidden();
    await expect(term).toBeFocused();
  });

  test("glossary: an outside click closes the card", async ({ page }) => {
    await page.goto(predictRoute);
    await page.locator("[data-glossary-term]").first().click();
    const card = page.locator("[data-glossary-card]");
    await expect(card).toBeVisible();
    await page
      .locator("h1, [data-lesson-step] h2")
      .first()
      .click({ position: { x: 2, y: 2 } });
    await expect(card).toBeHidden();
  });

  test("glossary: the card shows the term, definition, glyph visual and source line in order", async ({
    page,
  }) => {
    await page.goto(predictRoute);
    await page.locator("[data-glossary-term]").first().click();
    const popup = page
      .locator("[role=dialog]")
      .filter({ has: page.locator("[data-glossary-card]") });
    await expect(popup).toBeVisible();
    await expect(popup.getByRole("heading", { name: penaltyArea?.term ?? "" })).toBeVisible();
    const card = page.locator("[data-glossary-card]");
    const visual = card.locator("[data-glossary-visual]");
    await expect(visual).toContainText("Zone");
    await expect(visual.locator("svg")).toHaveCount(1);
    const source = card.locator("[data-glossary-source]");
    await expect(source).toHaveCount(1);
    await expect(source).toContainText("Source: The IFAB, “");
    const link = source.getByRole("link");
    await expect(link).toHaveAttribute("rel", /noopener/);
    await expect(link).toHaveAttribute("target", "_blank");
    await expect(link).toHaveAccessibleName(/\(opens in a new tab\)$/);
    // Order: definition, then visual, then source line.
    const order = await card.evaluate((el) =>
      [...el.children].map((c) =>
        c.hasAttribute("data-glossary-visual")
          ? "visual"
          : c.hasAttribute("data-glossary-source")
            ? "source"
            : "definition",
      ),
    );
    expect(order).toEqual(["definition", "visual", "source"]);
  });

  // 06-05 left the scene-visual state without a host; fx-pitch-answers (06-08) marks "back four".
  test("glossary: a scene visual draws a still pitch with its legend, and axe passes", async ({
    page,
  }) => {
    expect(backFour?.id, "seed entry back-four").toBeTruthy();
    await page.goto("/learn/fx-pitch-answers?step=touch-the-line");
    await page.locator("[data-glossary-term]").first().click();
    const card = page.locator("[data-glossary-card]");
    await expect(card).toContainText(backFour?.definition ?? "");
    const visual = card.locator("[data-glossary-visual]");
    await expect(visual.locator("[data-scene-still]")).toHaveCount(1);
    await expect(visual.locator("[data-pitch] svg").first()).toBeVisible();
    // Nothing moves and no playback bar is drawn (D-14), but the legend key is there.
    await expect(visual.locator("[data-legend]")).toHaveCount(1);
    await expect(visual.getByRole("slider")).toHaveCount(0);
    await settle(page);
    const result = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
    expect(
      result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`),
    ).toEqual([]);
  });

  test("glossary: an entry with no visual draws nothing in the visual slot", async ({ page }) => {
    expect(goalLine, "seed entry goal-line").toBeTruthy();
    await page.goto(revealRoute);
    await page.locator("[data-glossary-term]").first().click();
    const card = page.locator("[data-glossary-card]");
    await expect(card).toContainText(goalLine?.definition ?? "");
    await expect(card.locator("[data-glossary-visual]")).toHaveCount(0);
    await expect(card.locator("[data-glossary-source]")).toHaveCount(1);
  });

  test("glossary: the open card fits 320 px, wraps a 40-character term and passes axe", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto(predictRoute);
    const term = page.locator("[data-glossary-term]").first();
    // A 40-character term must wrap inside the column (the trigger may wrap).
    await term.evaluate((el) => {
      el.textContent = "Counter-pressing trap triggers and traps";
    });
    await term.click();
    const card = page.locator("[data-glossary-card]");
    await expect(card).toBeVisible();
    const fit = await page.evaluate(() => {
      const root = document.scrollingElement;
      const popup = document
        .querySelector("[data-glossary-card]")
        ?.closest("[role=dialog]")
        ?.getBoundingClientRect();
      return {
        scrollWidth: root?.scrollWidth ?? 0,
        clientWidth: root?.clientWidth ?? 0,
        left: popup?.left ?? -1,
        right: popup?.right ?? 9999,
        viewport: window.innerWidth,
      };
    });
    expect(fit.scrollWidth).toBeLessThanOrEqual(fit.clientWidth);
    expect(fit.left).toBeGreaterThanOrEqual(0);
    expect(fit.right).toBeLessThanOrEqual(fit.viewport);
    // Axe reads the card once its open transition has finished, never mid-fade (see `settle`).
    await settle(page);
    const result = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
    expect(
      result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`),
    ).toEqual([]);
  });
});
