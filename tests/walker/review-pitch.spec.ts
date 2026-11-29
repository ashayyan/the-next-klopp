// PROG-02 and LRN-05 in review (06-13): pitch questions come back as review cards, answered on the
// pitch again, and after a long break the overflow is moved to later days without a number on screen.
// Runs on the fixtures build on port 4174 only (never 5173). The clock is fixed with `tnk-now` and the
// time zone with Playwright, so the learner day is 2026-12-10 wherever the test runs.
import { expect, type Page, test } from "@playwright/test";
import { ORACLES } from "../oracles/index.ts";
import { pointerDriver } from "./drivers.ts";

const NOW = "2026-12-10T06:00:00.000Z";
const CARD = "[data-review-card]";
const POSITION = "[data-review-position]";
const END = "[data-review-end]";
const TAP_ITEM = "q-tap-penalty-mark";
const SHAPE_ITEM = "q-back-four";

test.use({ timezoneId: "Asia/Riyadh" });

/** Seed the profile, then open `/review` (a fresh page load that keeps the fixed clock). */
async function openReview(page: Page, profile: string, query = ""): Promise<void> {
  await page.goto(`/?tnk-profile=${profile}&tnk-now=${NOW}`);
  await page.waitForFunction(() => document.documentElement.dataset.walkerReady === "true");
  await page.goto(`/review${query}`);
  await expect(page.locator("main h1")).toBeVisible();
}

/** Every row of one table of IndexedDB `tnk`. */
function rows<T>(page: Page, table: string): Promise<T[]> {
  return page.evaluate(
    (name) =>
      new Promise<unknown[]>((resolve) => {
        const open = indexedDB.open("tnk");
        open.onerror = () => resolve([]);
        open.onsuccess = () => {
          const db = open.result;
          const all = db.transaction(name, "readonly").objectStore(name).getAll();
          all.onsuccess = () => {
            db.close();
            resolve(all.result);
          };
          all.onerror = () => {
            db.close();
            resolve([]);
          };
        };
      }),
    table,
  ) as Promise<T[]>;
}

/** The quiz item id of the card on screen. */
async function itemOfCard(page: Page): Promise<string> {
  const id = (await page.locator(CARD).getAttribute("data-review-card")) ?? "";
  return id.split("/")[1] ?? "";
}

/** The button that moves on: "Next card", or "Finish for today" on the last card. */
const moveOn = (page: Page) => page.getByRole("button", { name: /^(Next card|Finish for today)$/ });

/** Answer the pitch card on screen correctly with its oracle, as a learner with the pointer would. */
async function answerPitchCard(page: Page): Promise<string> {
  const itemId = await itemOfCard(page);
  const interaction = itemId === TAP_ITEM ? "tap-pitch" : "arrange-shape";
  const oracle = ORACLES[interaction];
  if (!oracle) throw new Error(`no oracle for ${interaction}`);
  await oracle.complete(pointerDriver(page), { itemId }, { quiz: [] });
  return interaction;
}

/** Answer and move past cards until the card of `itemId` is on screen. */
async function goToCard(page: Page, itemId: string): Promise<void> {
  for (let i = 0; i < 4 && (await itemOfCard(page)) !== itemId; i += 1) {
    await answerPitchCard(page);
    await moveOn(page).click();
  }
  expect(await itemOfCard(page)).toBe(itemId);
}

test.describe("review pitch", () => {
  test("review pitch: tap-pitch card", async ({ page }) => {
    await openReview(page, "reviews-pitch");
    await expect(page.locator(POSITION)).toHaveText(/^Card 1 of 2 today$/);
    await goToCard(page, TAP_ITEM);
    const card = page.locator(CARD);
    const question = (await card.locator("h2").textContent()) ?? "";
    expect(question.length).toBeGreaterThan(5);
    // The question is the page's h2 and the pitch does not say it again.
    await expect(page.getByText(question, { exact: true })).toHaveCount(1);
    await expect(card.locator("[data-tap-pitch]")).toBeVisible();

    // The two buttons share a row, 8 px apart, with the primary one first.
    const check = card.getByRole("button", { name: "Check answer", exact: true });
    const show = card.getByRole("button", { name: "Show the answer", exact: true });
    const [c, s] = [await check.boundingBox(), await show.boundingBox()];
    if (!c || !s) throw new Error("the card buttons are not on screen");
    expect(Math.abs(s.y - c.y)).toBeLessThan(2);
    expect(s.x - (c.x + c.width)).toBeGreaterThanOrEqual(7);
    expect(s.x - (c.x + c.width)).toBeLessThanOrEqual(9);

    // Answered on the pitch with the oracle's pointer path.
    await ORACLES["tap-pitch"]?.complete(pointerDriver(page), { itemId: TAP_ITEM }, { quiz: [] });
    await ORACLES["tap-pitch"]?.assertDone(page, { itemId: TAP_ITEM });
    await expect(card.locator("[data-tap-gap]")).toBeVisible();
    await expect(card.locator("[data-tap-feedback]")).toContainText(/\S/);
    await expect(card.getByRole("button", { name: "Show the answer", exact: true })).toHaveCount(0);
    await expect(card.getByRole("button", { name: "Check answer", exact: true })).toHaveCount(0);
    await expect(moveOn(page)).toBeVisible();
    // One primary button on screen: the way on.
    await expect(page.locator('main [data-variant="primary"]')).toHaveCount(1);

    // Stored as a review of a tap-pitch card, graded through the real adapter.
    await expect
      .poll(async () => (await rows<{ kind: string }>(page, "attempts")).length)
      .toBeGreaterThan(0);
    const attempts = await rows<{ kind: string; itemType?: string; itemId?: string }>(
      page,
      "attempts",
    );
    expect(attempts.filter((a) => a.kind === "review" && a.itemType === "tap-pitch")).toHaveLength(
      1,
    );
    const logs = await rows<{
      shown: boolean;
      rating: number;
      learnerDay: string;
      cardId: string;
    }>(page, "reviewLogs");
    const today = logs.filter(
      (l) => l.learnerDay === "2026-12-10" && l.cardId.endsWith(`/${TAP_ITEM}`),
    );
    expect(today).toHaveLength(1);
    expect(today[0]?.shown).toBe(false);
  });

  test("review pitch: show the answer", async ({ page }) => {
    await openReview(page, "reviews-pitch");
    await goToCard(page, SHAPE_ITEM);
    const card = page.locator(CARD);
    const last = (await page.locator(POSITION).textContent()) === "Card 2 of 2 today";

    await card.getByRole("button", { name: "Show the answer", exact: true }).click();
    // The neutral line, no right-or-wrong icon, no verdict words.
    const result = card.locator('[data-quiz-result="shown"]');
    await expect(result).toHaveText("Here is the answer.");
    await expect(result.locator("svg")).toHaveCount(0);
    await expect(card.locator("[data-quiz-feedback]")).toHaveCount(0);
    await expect(card.locator("[data-shape-feedback]")).toBeFocused();
    await expect(card.getByText(/Correct|Not quite/)).toHaveCount(0);
    // The answer is drawn: the target diamonds and a gap line for each disc still off its spot.
    await expect(card.locator('[data-glyph="answer-key"]').first()).toBeVisible();
    expect(await card.locator('[data-glyph="gap"]').count()).toBeGreaterThan(0);
    await expect(card.locator("[data-shape-count]")).toBeVisible();
    // Both choices are gone and one way on is left.
    await expect(card.getByRole("button", { name: "Check shape", exact: true })).toHaveCount(0);
    await expect(card.getByRole("button", { name: "Show the answer", exact: true })).toHaveCount(0);
    await expect(page.locator('main [data-variant="primary"]')).toHaveCount(1);
    await expect(page.getByText(/rating|again|good|easy|hard/i)).toHaveCount(0);

    // Graded Again and logged as shown.
    await expect
      .poll(async () => (await rows<{ shown: boolean }>(page, "reviewLogs")).some((l) => l.shown))
      .toBe(true);
    const logs = await rows<{ shown: boolean; rating: number; learnerDay: string; cardId: string }>(
      page,
      "reviewLogs",
    );
    const review = logs.find((l) => l.learnerDay === "2026-12-10" && l.shown);
    expect(review?.rating).toBe(1);
    expect(review?.cardId.endsWith(`/${SHAPE_ITEM}`)).toBe(true);

    // On to the end: the other card (if any is left) is answered, then "Finish for today".
    if (!last) {
      await expect(moveOn(page)).toHaveText("Next card");
      await moveOn(page).click();
      await answerPitchCard(page);
    }
    await expect(moveOn(page)).toHaveText("Finish for today");
    await moveOn(page).click();
    await expect(page.getByRole("heading", { level: 1, name: "Done for today" })).toBeFocused();
    await expect(page.locator(END)).toContainText("2 cards today.");
  });
});
