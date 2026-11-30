// "Skip to the quick check" on the shipped golden lesson (07-18, D-22, T0-02). Fixtures build on port
// 4174 only (never 5173). Titles start "skip link:" so `npm run e2e -- -g "skip link"` runs them. The
// profile `placement-known` has the placement part "The game" finished with pitch-dimensions Known and
// no lesson progress.
import { expect, type Page, test } from "@playwright/test";
import { ORACLES } from "../oracles/index.ts";
import { pointerDriver } from "./drivers.ts";
import { walkedLessons } from "./manifest.ts";
import { expectNoAxeViolations, quizKeys } from "./passes.ts";

const LESSON_ID = "pitch-dimensions";
const ROUTE = `/learn/${LESSON_ID}`;
const NOW = "2026-12-10T06:00:00.000Z";
const NOTE = "[data-quick-check-note]";
const OFFER = '[data-quick-check-note="offer"]';
const LINK = `${OFFER} a`;
const COMPLETE = "[data-lesson-complete]";

test.use({ timezoneId: "Asia/Riyadh" });

function lesson() {
  const found = walkedLessons().find((l) => l.id === LESSON_ID);
  if (!found) throw new Error(`${LESSON_ID} is not in the manifest`);
  return found;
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

async function openWith(page: Page, profile: string): Promise<void> {
  await page.goto(`/?tnk-profile=${profile}&tnk-now=${NOW}`);
  await page.waitForFunction(() => document.documentElement.dataset.walkerReady === "true");
}

test.describe("skip link", () => {
  test("skip link: screen 1 of a not-started lesson with known ideas offers the quick check", async ({
    page,
  }) => {
    await openWith(page, "placement-known");
    await page.goto(ROUTE);
    await expect(page.locator(OFFER)).toContainText("Your starting-point map says you know this.");
    await expect(page.locator(LINK)).toHaveText("Skip to the quick check");
    const lockIn = lesson().steps.find((s) => s.stage === "lock-in");
    await expect(page.locator(LINK)).toHaveAttribute(
      "href",
      `${ROUTE}?step=${lockIn?.id}&skip=quick`,
    );
    await expectNoAxeViolations(page, "skip link offer");
  });

  test("skip link: it opens the first lock-in screen, and answering the three items finishes the lesson with three cards", async ({
    page,
  }) => {
    await openWith(page, "placement-known");
    await page.goto(ROUTE);
    await page.locator(LINK).click();
    await expect(page).toHaveURL(/skip=quick/);
    await expect(page.locator('[data-quick-check-note="active"]')).toHaveText(
      "Quick check: answer these to finish the lesson.",
    );
    const quiz = quizKeys(lesson());
    const lockIns = lesson().steps.filter((s) => s.stage === "lock-in");
    expect(lockIns).toHaveLength(3);
    for (const step of lockIns) {
      const oracle = ORACLES[step.interaction?.id ?? ""];
      if (!oracle || !step.interaction) throw new Error(`no oracle for ${step.id}`);
      await oracle.complete(pointerDriver(page), step.interaction.props, { quiz });
      await page.locator('[data-step-nav] [data-variant="primary"]').click();
    }
    await expect(page.locator(COMPLETE)).toBeVisible();
    await expect.poll(async () => (await rows(page, "cards")).length).toBe(3);
    // Skipped screens are not recorded as done; the finished row exists.
    const progress = await rows<{ lessonId: string; finishedAt?: string; doneStepIds: string[] }>(
      page,
      "lessonProgress",
    );
    const row = progress.find((r) => r.lessonId === LESSON_ID);
    expect(row?.finishedAt).toBeTruthy();
    const skipped = lesson()
      .steps.filter((s) => s.stage !== "lock-in")
      .map((s) => s.id);
    for (const id of skipped) expect(row?.doneStepIds).not.toContain(id);
  });

  test("skip link: a lesson already opened shows the resume note and no skip link", async ({
    page,
  }) => {
    await openWith(page, "placement-known");
    await page.goto(`${ROUTE}?step=${lesson().steps[1]?.id}`);
    await expect.poll(async () => (await rows(page, "lessonProgress")).length).toBeGreaterThan(0);
    await page.goto(ROUTE);
    await expect(page.locator("[data-resume-note]")).toBeVisible();
    await expect(page.locator(NOTE)).toHaveCount(0);
  });

  test("skip link: without a placement answer the lesson shows no offer", async ({ page }) => {
    await openWith(page, "fresh");
    await page.goto(ROUTE);
    await expect(page.locator("h1")).toBeVisible();
    await expect(page.locator(NOTE)).toHaveCount(0);
  });

  test("skip link: the link wraps below its sentence at 375", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await openWith(page, "placement-known");
    await page.goto(ROUTE);
    const sentence = await page.locator(`${OFFER} span`).boundingBox();
    const link = await page.locator(LINK).boundingBox();
    expect(sentence && link && link.y >= sentence.y + sentence.height - 1).toBe(true);
    expect(link && link.x + link.width <= 375).toBe(true);
  });
});
