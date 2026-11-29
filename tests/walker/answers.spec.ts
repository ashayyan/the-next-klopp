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

interface Attempt {
  kind: string;
  stage?: string;
  errorM?: number;
  errorsM?: number[];
  ms: number;
  skills: string[];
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
    // The line wraps at 320 px: nothing scrolls sideways and the line stays inside the view.
    await page.setViewportSize({ width: 320, height: 700 });
    const line = await page.locator(REVIEW_LINE).boundingBox();
    expect(line && line.x >= 0 && line.x + line.width <= 320).toBe(true);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true);
    await page.setViewportSize({ width: 1280, height: 720 });
    // One attempt per answer: the guess, the do-stage question and the two lock-in questions.
    expect(await rowCount(page, "attempts")).toBe(4);

    // Played again: the cards exist, so the line is a reminder, no card is added, and every answer
    // is still recorded.
    await replay(page, lesson);
    await expect(page.locator(REVIEW_LINE)).toHaveText(
      "Its questions are already in your reviews.",
    );
    expect(await rowCount(page, "cards")).toBe(2);
    expect(await rowCount(page, "reviewLogs")).toBe(2);
    expect(await rowCount(page, "attempts")).toBe(8);
  });

  test("answers: a lock-in pitch answer makes a card", async ({ page }) => {
    const lesson = lessonOf("fx-pitch-answers");
    await pointerPass(page, lesson);
    // Three lock-in questions (a tap, a shape and a choice) make three cards.
    await expect(page.locator(REVIEW_LINE)).toHaveText(
      "3 questions from this lesson join your reviews, starting tomorrow.",
    );
    expect(await rowCount(page, "cards")).toBe(3);

    // Seven answers in the lesson, each with its kind, stage, skills and time; pitch answers carry
    // their error in metres, and a shape carries one gap per player.
    const attempts = await rows<Attempt>(page, "attempts");
    expect(attempts).toHaveLength(7);
    const byKind = (kind: string) => attempts.filter((a) => a.kind === kind);
    expect(byKind("tap-pitch")).toHaveLength(4);
    expect(byKind("arrange-shape")).toHaveLength(2);
    expect(byKind("quiz")).toHaveLength(1);
    for (const a of byKind("tap-pitch")) expect(typeof a.errorM).toBe("number");
    for (const a of byKind("arrange-shape")) expect(a.errorsM?.length).toBeGreaterThanOrEqual(3);
    for (const a of attempts) {
      expect(a.skills.length).toBeGreaterThan(0);
      expect(a.ms).toBeGreaterThanOrEqual(0);
      expect(a.stage).toBeTruthy();
    }

    // The day counts (D-34): every screen past the hook is one unit, answered or only read.
    const screensPastHook = lesson.steps.filter((s) => s.stage !== "hook").length;
    await expect
      .poll(async () => {
        const days = await rows<{ units: number }>(page, "studyDays");
        return days.reduce((sum, d) => sum + d.units, 0);
      })
      .toBe(screensPastHook);
  });
});
