// LRN-02: a marked term opens its glossary card beside the word, Escape closes it and focus
// returns to the term. The definition text is read from content/glossary.json, never typed twice.
// Runs on the fixtures build on port 4174 only (never 5173).
import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";

interface Entry {
  id: string;
  term: string;
  definition: string;
}
const glossary = JSON.parse(readFileSync("content/glossary.json", "utf8")) as { entries: Entry[] };
const penaltyArea = glossary.entries.find((e) => e.id === "penalty-area");

const route = "/learn/fx-pitch-tools?step=predict-the-area";

test.describe("glossary", () => {
  test("glossary: a term opens its card and Escape returns focus", async ({ page }) => {
    expect(penaltyArea, "seed entry penalty-area").toBeTruthy();
    await page.goto(route);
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
});
