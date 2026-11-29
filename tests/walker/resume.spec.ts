// LRN-04 and PROG-01: a lesson reopened without ?step= opens the screen the learner last saw, and
// that state lives in IndexedDB (database `tnk`) in the same browser context. An explicit ?step=
// still wins. Runs on the fixtures build on port 4174 only (never 5173).
import { expect, test } from "@playwright/test";
import { walkedLessons } from "./manifest.ts";

const lesson = walkedLessons().find((l) => l.id === "fx-pitch-tools");
const hook = lesson?.steps.find((s) => s.id === "hook-the-grid");
const see = lesson?.steps.find((s) => s.id === "see-the-pitch");

const route = "/learn/fx-pitch-tools";

test.describe("resume", () => {
  test.beforeAll(() => {
    expect(hook?.heading, "manifest heading of hook-the-grid").toBeTruthy();
    expect(see?.heading, "manifest heading of see-the-pitch").toBeTruthy();
  });

  test("resume: a reopened lesson opens the saved screen", async ({ page }) => {
    await page.goto(`${route}?step=hook-the-grid`);
    await expect(page.locator("[data-lesson-step] h2").first()).toHaveText(hook?.heading ?? "");
    await page.locator('main [data-variant="primary"]').click();
    await expect(page.locator("[data-lesson-step] h2").first()).toHaveText(see?.heading ?? "");

    // The checkpoint is written to IndexedDB `tnk`; wait for it before leaving.
    await expect
      .poll(() =>
        page.evaluate(
          () =>
            new Promise<string | null>((resolve) => {
              const open = indexedDB.open("tnk");
              open.onerror = () => resolve(null);
              open.onsuccess = () => {
                const db = open.result;
                if (!db.objectStoreNames.contains("lessonProgress")) {
                  db.close();
                  resolve(null);
                  return;
                }
                const get = db
                  .transaction("lessonProgress", "readonly")
                  .objectStore("lessonProgress")
                  .get("fx-pitch-tools");
                get.onsuccess = () => {
                  db.close();
                  resolve((get.result as { stepId?: string } | undefined)?.stepId ?? null);
                };
                get.onerror = () => {
                  db.close();
                  resolve(null);
                };
              };
            }),
        ),
      )
      .toBe("see-the-pitch");

    // The same browser context, a fresh load of the lesson with no ?step=.
    await page.goto(route);
    await expect(page.locator("[data-lesson-step] h2").first()).toHaveText(see?.heading ?? "");
  });

  test("resume: an explicit ?step= wins", async ({ page }) => {
    await page.goto(`${route}?step=hook-the-grid`);
    await page.locator('main [data-variant="primary"]').click();
    await expect(page.locator("[data-lesson-step] h2").first()).toHaveText(see?.heading ?? "");
    // Let the checkpoint land before the next load.
    await page.waitForTimeout(300);

    await page.goto(`${route}?step=hook-the-grid`);
    await expect(page.locator("[data-lesson-step] h2").first()).toHaveText(hook?.heading ?? "");
  });
});
