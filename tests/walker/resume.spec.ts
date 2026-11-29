// LRN-04 and PROG-01: a lesson reopened without ?step= opens the screen the learner last saw, and
// that state lives in IndexedDB (database `tnk`) in the same browser context. An explicit ?step=
// still wins. Runs on the fixtures build on port 4174 only (never 5173).
import { expect, type Page, test } from "@playwright/test";
import { walkedLessons } from "./manifest.ts";

const lesson = walkedLessons().find((l) => l.id === "fx-pitch-tools");
const hook = lesson?.steps.find((s) => s.id === "hook-the-grid");
const see = lesson?.steps.find((s) => s.id === "see-the-pitch");

const route = "/learn/fx-pitch-tools";

type SavedRow = { stepId?: string; doneStepIds?: string[] } | null;

/** The lessonProgress row of fx-pitch-tools in IndexedDB `tnk`, or null while it is absent. */
function savedRow(page: Page): Promise<SavedRow> {
  return page.evaluate(
    () =>
      new Promise<SavedRow>((resolve) => {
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
            resolve((get.result as SavedRow | undefined) ?? null);
          };
          get.onerror = () => {
            db.close();
            resolve(null);
          };
        };
      }),
  );
}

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
      .poll(() => savedRow(page).then((row) => row?.stepId ?? null))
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
  test("resume: the note and Start from the beginning", async ({ page }) => {
    await page.goto(`${route}?step=hook-the-grid`);
    await page.locator('main [data-variant="primary"]').click();
    await expect
      .poll(() => savedRow(page).then((row) => row?.stepId ?? null))
      .toBe("see-the-pitch");
    const before = (await savedRow(page))?.doneStepIds ?? [];

    // Reopened with no ?step=: the saved screen and the one-line note with its link.
    await page.setViewportSize({ width: 1024, height: 800 });
    await page.goto(route);
    const h2 = page.locator("[data-lesson-step] h2").first();
    await expect(h2).toHaveText(see?.heading ?? "");
    const note = page.locator("[data-resume-note]");
    await expect(note).toHaveText("Picked up where you left off.Start from the beginning");
    const link = note.getByRole("link", { name: "Start from the beginning" });
    await expect(link).toBeVisible();
    // The cue is a status line; focus goes to the saved screen's heading, as for a deep link.
    await expect(note).toHaveAttribute("role", "status");
    await expect(h2).toBeFocused();

    // Same line from 480 px, 8 px after the text; below 480 px it wraps under the text.
    const text = note.locator("span").first();
    const wide = { text: await text.boundingBox(), link: await link.boundingBox() };
    expect(wide.text && wide.link).toBeTruthy();
    expect(
      Math.abs(
        (wide.link?.y ?? 0) +
          (wide.link?.height ?? 0) / 2 -
          ((wide.text?.y ?? 0) + (wide.text?.height ?? 0) / 2),
      ),
    ).toBeLessThan(8);
    expect(Math.round((wide.link?.x ?? 0) - ((wide.text?.x ?? 0) + (wide.text?.width ?? 0)))).toBe(
      8,
    );
    await page.setViewportSize({ width: 375, height: 800 });
    const narrow = { text: await text.boundingBox(), link: await link.boundingBox() };
    expect(narrow.link?.y ?? 0).toBeGreaterThanOrEqual(
      (narrow.text?.y ?? 0) + (narrow.text?.height ?? 0),
    );
    expect(narrow.link?.height ?? 0).toBeGreaterThanOrEqual(44);
    expect(
      await page.evaluate(
        () =>
          (document.scrollingElement?.scrollWidth ?? 0) <=
          (document.scrollingElement?.clientWidth ?? 0),
      ),
    ).toBe(true);

    // Start from the beginning: screen 1, the note goes, nothing is deleted.
    await link.click();
    await expect(h2).toHaveText(hook?.heading ?? "");
    await expect(h2).toBeFocused();
    await expect(page.locator("[data-resume-note]")).toHaveCount(0);
    await expect
      .poll(() => savedRow(page).then((row) => row?.stepId ?? null))
      .toBe("hook-the-grid");
    expect((await savedRow(page))?.doneStepIds ?? []).toEqual(before);

    // The learner moved there, so the next visit opens screen 1 and has nothing to point out.
    await page.goto(route);
    await expect(page.locator("[data-lesson-step] h2").first()).toHaveText(hook?.heading ?? "");
    await expect(page.locator("[data-resume-note]")).toHaveCount(0);
  });

  test("resume: the note goes after one screen change", async ({ page }) => {
    await page.goto(`${route}?step=see-the-pitch`);
    await expect
      .poll(() => savedRow(page).then((row) => row?.stepId ?? null))
      .toBe("see-the-pitch");
    await page.goto(route);
    await expect(page.locator("[data-lesson-step] h2").first()).toHaveText(see?.heading ?? "");
    await expect(page.locator("[data-resume-note]")).toBeVisible();

    await page.locator('main [data-variant="primary"]').click();
    await expect(page.locator("[data-lesson-step] h2").first()).not.toHaveText(see?.heading ?? "");
    await expect(page.locator("[data-resume-note]")).toHaveCount(0);
    // Going back to the first screen does not bring it back either.
    await page.getByRole("button", { name: "Back" }).click();
    await expect(page.locator("[data-lesson-step] h2").first()).toHaveText(see?.heading ?? "");
    await expect(page.locator("[data-resume-note]")).toHaveCount(0);
  });
});
