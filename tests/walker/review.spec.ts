// PROG-02 review session (06-12): /review shows today's capped queue one card at a time on the
// `reviews-due` profile (four choice cards, all due by 2026-12-10). Runs on the fixtures build on
// port 4174 only (never 5173). The clock is fixed with `tnk-now` and the time zone with Playwright,
// so the learner day is 2026-12-10 wherever the test runs.
import { readFileSync } from "node:fs";
import { expect, type Page, test } from "@playwright/test";
import { ORACLES } from "../oracles/index.ts";
import { keyboardDriver, pointerDriver } from "./drivers.ts";
import { walkedLessons } from "./manifest.ts";
import { expectNoAxeViolations, KEYBOARD_VIEWPORTS, quizKeys, settle } from "./passes.ts";

const NOW = "2026-12-10T06:00:00.000Z";
const CARD = "[data-review-card]";
const POSITION = "[data-review-position]";
const END = "[data-review-end]";
/**
 * The app tour (07-20): the first shipped lesson in the study order, so the next lesson of every
 * profile that has not finished it. The review end page words it "Start: How this app works"; only
 * home says "Start here: ..." for a Track 0 lesson.
 */
const TOUR = walkedLessons().find((l) => l.id === "how-the-app-works");
const START_TOUR = `Start: ${TOUR?.title ?? "how-the-app-works"}`;

test.use({ timezoneId: "Asia/Riyadh" });

/** The cards of a profile file that are due on the learner day 2026-12-10. */
function dueCount(profile: string): number {
  const file = JSON.parse(readFileSync(`tests/walker/profiles/${profile}.json`, "utf8")) as {
    data: { data: { tableName: string; rows: { dueDay: string }[] }[] };
  };
  const cards = file.data.data.find((t) => t.tableName === "cards")?.rows ?? [];
  return cards.filter((c) => c.dueDay <= "2026-12-10").length;
}

/** Seed the profile, then open `/review` (a fresh page load that keeps the fixed clock). */
async function openReview(page: Page, profile: string, query = ""): Promise<void> {
  await page.goto(`/?tnk-profile=${profile}&tnk-now=${NOW}`);
  await page.waitForFunction(() => document.documentElement.dataset.walkerReady === "true");
  await page.goto(`/review${query}`);
  await expect(page.locator("main h1")).toBeVisible();
}

/** The quiz-choice key of the card on screen, read from the manifest. */
async function keyOfCard(
  page: Page,
): Promise<{ itemId: string; quiz: ReturnType<typeof quizKeys> }> {
  const id = await page.locator(CARD).getAttribute("data-review-card");
  const [lessonId, itemId] = (id ?? "").split("/");
  const lesson = walkedLessons().find((l) => l.id === lessonId);
  if (!lesson || !itemId) throw new Error(`card ${id} is not in the manifest`);
  return { itemId, quiz: quizKeys(lesson) };
}

/** Answer the card on screen with the manifest key, as a learner with the pointer would. */
async function answerRight(page: Page): Promise<void> {
  const { itemId, quiz } = await keyOfCard(page);
  await ORACLES["quiz-choice"]?.complete(pointerDriver(page), { itemId }, { quiz });
  await expect(page.locator(`${CARD} [data-quiz-result="correct"]`)).toBeVisible();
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

/**
 * The whole numbers in the text of `<main>` outside the card itself (the card's question, options
 * and explanation are lesson content). On the review page these are only i, n and k.
 */
function pageNumbers(page: Page): Promise<number[]> {
  return page.evaluate(() => {
    const main = document.querySelector("main");
    if (!main) return [];
    const copy = main.cloneNode(true) as HTMLElement;
    // The polite announcement repeats the header line, so it is checked on its own.
    for (const part of copy.querySelectorAll("[data-review-card], [data-review-announce]")) {
      part.remove();
    }
    return (copy.textContent ?? "").match(/\d+/g)?.map(Number) ?? [];
  });
}

test.describe("review", () => {
  test("review: answer the first card", async ({ page }) => {
    const n = dueCount("reviews-due");
    expect(n).toBe(4);
    await openReview(page, "reviews-due");
    await expect(page.getByRole("heading", { level: 1, name: "Today’s reviews" })).toBeVisible();
    await expect(page.locator("main h1")).toBeFocused();
    await expect(page.locator(POSITION)).toHaveText(`Card 1 of ${n} today`);
    await expect(page.locator("[data-review-context]")).toContainText("From “");
    await expect(page.getByRole("link", { name: "Stop for today" })).toBeVisible();
    // The card's question is the h2, and the quiz does not repeat it.
    await expect(page.locator(`${CARD} h2`)).toBeVisible();
    await expect(page.getByRole("button", { name: "Check answer", exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Show the answer", exact: true })).toBeVisible();

    await answerRight(page);
    const next = page.getByRole("button", { name: "Next card", exact: true });
    await expect(next).toBeVisible();
    await next.click();
    await expect(page.locator(POSITION)).toHaveText(`Card 2 of ${n} today`);
    // After Next card the new question takes focus.
    await expect(page.locator(`${CARD} h2`)).toBeFocused();
  });

  test("review: finish the queue", async ({ page }) => {
    const n = dueCount("reviews-due");
    await openReview(page, "reviews-due");
    const questions: string[] = [];
    for (let i = 1; i <= n; i += 1) {
      await expect(page.locator(POSITION)).toHaveText(`Card ${i} of ${n} today`);
      questions.push((await page.locator(`${CARD} h2`).textContent()) ?? "");
      // The only numbers on the page are i and n.
      expect(await pageNumbers(page)).toEqual([i, n]);
      await expect(page.locator("[data-review-announce]")).toHaveText(
        `Card ${i} of ${n} today: ${questions.at(-1)}`,
      );
      await answerRight(page);
      const label = i === n ? "Finish for today" : "Next card";
      await expect(page.locator('main [data-variant="primary"]')).toHaveCount(1);
      await page.getByRole("button", { name: label, exact: true }).click();
    }
    // No question came twice, so each card was shown once.
    expect(new Set(questions).size).toBe(n);

    await expect(page.getByRole("heading", { level: 1, name: "Done for today" })).toBeFocused();
    await expect(page.locator(END)).toContainText(
      `${n} cards today. Each one comes back on the day it helps most.`,
    );
    expect(await pageNumbers(page)).toEqual([n]);
    // One next step: the tour is shipped and not finished in this profile, so it is offered.
    expect(TOUR?.title, "manifest title of how-the-app-works").toBeTruthy();
    await expect(page.locator('main [data-variant="primary"]')).toHaveCount(1);
    await expect(page.getByRole("button", { name: START_TOUR, exact: true })).toBeVisible();
    await expect(page.getByText(/keep going|tomorrow|overdue|left/i)).toHaveCount(0);

    // Stored: an attempt of kind review per card, a log per review, the day counted.
    const attempts = await rows<{ kind: string; itemType?: string }>(page, "attempts");
    expect(attempts.filter((a) => a.kind === "review")).toHaveLength(n);
    expect(attempts.every((a) => a.kind !== "review" || a.itemType === "choice")).toBe(true);
    const logs = await rows<{ shown: boolean; learnerDay: string }>(page, "reviewLogs");
    expect(logs.filter((l) => l.learnerDay === "2026-12-10" && !l.shown)).toHaveLength(n);
    const days = await rows<{ day: string; units: number }>(page, "studyDays");
    expect(days.find((d) => d.day === "2026-12-10")?.units).toBe(n);
    const cards = await rows<{ dueDay: string }>(page, "cards");
    expect(cards.every((c) => c.dueDay > "2026-12-10")).toBe(true);

    // Back on /review the same day: the queue is done, and it does not offer more.
    await page.goto("/review");
    await expect(page.getByRole("heading", { level: 1, name: "Done for today" })).toBeVisible();
    await expect(page.locator(END)).toContainText(`${n} cards today.`);
  });

  test("review: stop after one card", async ({ page }) => {
    const n = dueCount("reviews-due");
    await openReview(page, "reviews-due");
    // Show the answer: no right-or-wrong icon, the answer marked, graded Again and logged as shown.
    await page.getByRole("button", { name: "Show the answer", exact: true }).click();
    await expect(page.locator(`${CARD} [data-quiz-result="shown"]`)).toHaveText(
      "Here is the answer.",
    );
    await expect(page.locator(`${CARD} [data-quiz-explanation]`)).toBeFocused();
    await expect(page.locator(`${CARD} [data-quiz-result] svg`)).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Check answer", exact: true })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Show the answer", exact: true })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Next card", exact: true })).toBeVisible();
    await expect(page.getByText(/rating|again|good|easy|hard/i)).toHaveCount(0);

    await page.getByRole("link", { name: "Stop for today" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Done for today" })).toBeFocused();
    await expect(page.locator(END)).toContainText(
      "You stopped after 1 card. That counts as a day learned.",
    );
    expect(await pageNumbers(page)).toEqual([1]);
    await expect
      .poll(async () => (await rows<{ shown: boolean }>(page, "reviewLogs")).length)
      .toBe(n + 1);
    const logs = await rows<{ shown: boolean; rating: number; learnerDay: string }>(
      page,
      "reviewLogs",
    );
    const review = logs.find((l) => l.learnerDay === "2026-12-10");
    expect(review?.shown).toBe(true);
    expect(review?.rating).toBe(1);

    // Coming back the same day resumes at the next card.
    await page.goto("/review");
    await expect(page.locator(POSITION)).toHaveText(`Card 2 of ${n} today`);
  });

  test("review: stop before any card goes home", async ({ page }) => {
    await openReview(page, "reviews-due");
    await page.getByRole("link", { name: "Stop for today" }).click();
    await expect.poll(() => new URL(page.url()).pathname).toBe("/");
    await expect(page.locator(END)).toHaveCount(0);
    await expect(page.getByText(/stopped/i)).toHaveCount(0);
    expect(await rows(page, "attempts")).toHaveLength(0);
  });

  test("review: nothing due", async ({ page }) => {
    await openReview(page, "fresh");
    await expect(page.getByRole("heading", { level: 1, name: "No reviews today" })).toBeFocused();
    await expect(page.locator(END)).toContainText(
      "Cards come back on the day they help most, and none is due today.",
    );
    // One next step: the shipped tour, which the fresh profile has not started.
    expect(TOUR?.title, "manifest title of how-the-app-works").toBeTruthy();
    await expect(page.locator('main [data-variant="primary"]')).toHaveCount(1);
    await expect(page.getByRole("button", { name: START_TOUR, exact: true })).toBeVisible();
    // A next step beyond the lesson: the tracks (06-UI review fix 3).
    const tracks = page.getByRole("link", { name: "Browse the tracks", exact: true });
    await expect(tracks).toHaveAttribute("href", "/tracks");
    expect(await pageNumbers(page)).toEqual([]);
    await page.getByRole("button", { name: START_TOUR, exact: true }).click();
    await expect.poll(() => new URL(page.url()).pathname).toBe("/learn/how-the-app-works");
  });

  test("review: limit 3", async ({ page }) => {
    expect(dueCount("reviews-due")).toBeGreaterThanOrEqual(3);
    await openReview(page, "reviews-due", "?limit=3");
    for (let i = 1; i <= 3; i += 1) {
      await expect(page.locator(POSITION)).toHaveText(`Card ${i} of 3 today`);
      await answerRight(page);
      await page
        .getByRole("button", { name: i === 3 ? "Finish for today" : "Next card", exact: true })
        .click();
    }
    await expect(page.locator(END)).toContainText("3 cards today.");
  });

  test("review: keyboard only", async ({ page }) => {
    const n = dueCount("reviews-due");
    await page.setViewportSize({ width: 1440, height: 900 });
    await openReview(page, "reviews-due");
    const driver = keyboardDriver(page);
    const { itemId, quiz } = await keyOfCard(page);
    await ORACLES["quiz-choice"]?.complete(driver, { itemId }, { quiz });
    await expect(page.locator(`${CARD} [data-quiz-explanation]`)).toBeFocused();
    const next = page.getByRole("button", { name: "Next card", exact: true });
    await driver.tabTo(next);
    await driver.press("Enter");
    await expect(page.locator(POSITION)).toHaveText(`Card 2 of ${n} today`);
    // Show the answer is reachable with Tab and works with Enter.
    await driver.tabTo(page.getByRole("button", { name: "Show the answer", exact: true }));
    await driver.press("Enter");
    await expect(page.locator(`${CARD} [data-quiz-result="shown"]`)).toBeVisible();
  });

  test("review: no axe violations at 375, 768 and 1440", async ({ page }) => {
    for (const viewport of KEYBOARD_VIEWPORTS) {
      await page.setViewportSize(viewport);
      await openReview(page, "reviews-due");
      const where = `/review at ${viewport.width}`;
      await expectNoAxeViolations(page, `${where} card`);
      // Two buttons stack full width below 480 px, one row from there.
      const check = await page
        .getByRole("button", { name: "Check answer", exact: true })
        .boundingBox();
      const show = await page
        .getByRole("button", { name: "Show the answer", exact: true })
        .boundingBox();
      if (!check || !show) throw new Error("the card buttons are not on screen");
      if (viewport.width < 480) {
        expect(show.y).toBeGreaterThan(check.y + check.height - 1);
        expect(check.height).toBeGreaterThanOrEqual(44);
      } else {
        expect(Math.abs(show.y - check.y)).toBeLessThan(2);
        expect(show.x - (check.x + check.width)).toBeGreaterThanOrEqual(7);
      }
      await answerRight(page);
      await expectNoAxeViolations(page, `${where} checked`);
      for (let i = 1; i <= dueCount("reviews-due"); i += 1) {
        await page.getByRole("button", { name: /^(Next card|Finish for today)$/ }).click();
        if (i < dueCount("reviews-due")) await answerRight(page);
      }
      await settle(page);
      await expect(page.locator(END)).toBeVisible();
      await expectNoAxeViolations(page, `${where} done`);
      // Nothing scrolls sideways.
      const wide = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
      );
      expect(wide, `${where}: horizontal scroll`).toBe(false);
    }
  });
});
