// PROG-02 intake and PROG-06 (06-10): answering a lock-in question makes a review card, and the
// lesson-complete view says so in one muted line. Runs on the fixtures build on port 4174 only (never
// 5173). Each test walks a whole fixture lesson with the pointer oracles in a fresh browser context,
// so IndexedDB `tnk` starts empty.
import { expect, type Page, test } from "@playwright/test";
import { ORACLES } from "../oracles/index.ts";
import { pointerDriver } from "./drivers.ts";
import { type WalkerLesson, walkedLessons } from "./manifest.ts";
import { pointerPass, quizKeys } from "./passes.ts";

const COMPLETE = "[data-lesson-complete]";
const REVIEW_LINE = `${COMPLETE} [data-review-line]`;

function lessonOf(id: string): WalkerLesson {
  const lesson = walkedLessons().find((l) => l.id === id);
  if (!lesson) throw new Error(`${id} is not in the manifest`);
  return lesson;
}

/** The number of rows in one table of IndexedDB `tnk`. */
function rowCount(page: Page, table: string): Promise<number> {
  return page.evaluate(
    (name) =>
      new Promise<number>((resolve) => {
        const open = indexedDB.open("tnk");
        open.onerror = () => resolve(-1);
        open.onsuccess = () => {
          const db = open.result;
          if (!db.objectStoreNames.contains(name)) {
            db.close();
            resolve(-1);
            return;
          }
          const count = db.transaction(name, "readonly").objectStore(name).count();
          count.onsuccess = () => {
            db.close();
            resolve(count.result);
          };
          count.onerror = () => {
            db.close();
            resolve(-1);
          };
        };
      }),
    table,
  );
}

/**
 * The lesson walked a second time. Screens answered before keep their step CTA (06-02), so this walk
 * answers each interaction again and presses the step nav's own button, which is never ambiguous.
 */
async function replay(page: Page, lesson: WalkerLesson): Promise<void> {
  const quiz = quizKeys(lesson);
  await page.goto(lesson.route);
  // A finished lesson opens at its first screen, with no "picked up where you left off" note.
  const first = lesson.steps[0];
  if (first?.heading) {
    await expect(page.locator("[data-lesson-step] h2").first()).toHaveText(first.heading);
  }
  await expect(page.locator("[data-resume-note]")).toHaveCount(0);
  for (const step of lesson.steps) {
    if (step.interaction) {
      const oracle = ORACLES[step.interaction.id];
      if (!oracle) throw new Error(`no oracle for ${step.interaction.id}`);
      await oracle.complete(pointerDriver(page), step.interaction.props, { quiz });
    }
    await page.locator('[data-step-nav] [data-variant="primary"]').click();
  }
  await expect(page.locator(COMPLETE)).toBeVisible();
}

test.describe("answers", () => {
  test("answers: finishing a lesson adds its lock-in questions to reviews", async ({ page }) => {
    const lesson = lessonOf("fx-a-goal-in-ten-actions");

    // Two lock-in questions make two cards; the do-stage question makes none.
    await pointerPass(page, lesson);
    await expect(page.locator(REVIEW_LINE)).toHaveText(
      "2 questions from this lesson join your reviews, starting tomorrow.",
    );
    expect(await rowCount(page, "cards")).toBe(2);
    expect(await rowCount(page, "reviewLogs")).toBe(2);
    // One attempt per quiz answer: the do-stage question and the two lock-in questions.
    expect(await rowCount(page, "attempts")).toBe(3);

    // Played again: the cards exist, so the line is a reminder, no card is added, and every answer
    // is still recorded.
    await replay(page, lesson);
    await expect(page.locator(REVIEW_LINE)).toHaveText(
      "Its questions are already in your reviews.",
    );
    expect(await rowCount(page, "cards")).toBe(2);
    expect(await rowCount(page, "reviewLogs")).toBe(2);
    expect(await rowCount(page, "attempts")).toBe(6);
  });
});
