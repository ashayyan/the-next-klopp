// PROG-02 review session (06-12): /review shows today's capped queue one card at a time on the
// `reviews-due` profile (four choice cards, all due by 2026-12-10). Runs on the fixtures build on
// port 4174 only (never 5173). The clock is fixed with `tnk-now` and the time zone with Playwright,
// so the learner day is 2026-12-10 wherever the test runs.
import { readFileSync } from "node:fs";
import { expect, type Page, test } from "@playwright/test";
import { ORACLES } from "../oracles/index.ts";
import { pointerDriver } from "./drivers.ts";
import { walkedLessons } from "./manifest.ts";
import { quizKeys } from "./passes.ts";

const NOW = "2026-12-10T06:00:00.000Z";
const CARD = "[data-review-card]";
const POSITION = "[data-review-position]";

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

/** Answer the card on screen with the manifest key, as a learner with the pointer would. */
async function answerRight(page: Page): Promise<void> {
  const id = await page.locator(CARD).getAttribute("data-review-card");
  const [lessonId, itemId] = (id ?? "").split("/");
  const lesson = walkedLessons().find((l) => l.id === lessonId);
  if (!lesson || !itemId) throw new Error(`card ${id} is not in the manifest`);
  await ORACLES["quiz-choice"]?.complete(
    pointerDriver(page),
    { itemId },
    { quiz: quizKeys(lesson) },
  );
}

test.describe("review", () => {
  test("review: answer the first card", async ({ page }) => {
    const n = dueCount("reviews-due");
    expect(n).toBe(4);
    await openReview(page, "reviews-due");
    await expect(page.getByRole("heading", { level: 1, name: "Today’s reviews" })).toBeVisible();
    await expect(page.locator(POSITION)).toHaveText(`Card 1 of ${n} today`);
    await expect(page.locator("[data-review-context]")).toContainText("From “");

    await answerRight(page);
    await expect(page.locator(`${CARD} [data-quiz-result="correct"]`)).toBeVisible();
    const next = page.getByRole("button", { name: "Next card", exact: true });
    await expect(next).toBeVisible();
    await next.click();
    await expect(page.locator(POSITION)).toHaveText(`Card 2 of ${n} today`);
  });
});
