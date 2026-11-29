// PROG-03 /progress (06-14): days learned this month and in total, mastery rings and track badges, and
// the settings that shape reviews, captions and focus. Runs on the fixtures build on port 4174 only
// (never 5173). The clock is fixed with `tnk-now` and the time zone with Playwright, so the learner
// day is 2026-12-10 wherever the test runs.
import { expect, type Page, test } from "@playwright/test";

const NOW = "2026-12-10T06:00:00.000Z";

test.use({ timezoneId: "Asia/Riyadh" });

/** Seed the profile (or just the clock) and wait until the walker hooks have finished. */
async function openSeeded(page: Page, url: string): Promise<void> {
  await page.goto(url);
  await page.waitForFunction(() => document.documentElement.dataset.walkerReady === "true");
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
          if (!db.objectStoreNames.contains(name)) {
            db.close();
            resolve([]);
            return;
          }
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

test.describe("progress", () => {
  test("progress: a lesson screen counts the day", async ({ page }) => {
    await openSeeded(page, `/progress?tnk-profile=fresh&tnk-now=${NOW}`);
    await expect(page.getByRole("heading", { level: 1, name: "Your progress" })).toBeVisible();
    await expect(page.getByRole("heading", { level: 2, name: "Days learned" })).toBeVisible();
    await expect(page.locator("[data-days-empty]")).toHaveText(
      "Nothing recorded yet. Your first lesson screen counts as your first day.",
    );

    // One screen past the hook, left with the primary button, counts the day.
    await page.goto("/learn/fx-pitch-tools?step=see-the-pitch");
    await expect(page.locator("[data-lesson-step] h2").first()).toBeVisible();
    await page.locator('[data-step-nav] [data-variant="primary"]').click();
    await expect.poll(async () => (await rows(page, "studyDays")).length).toBe(1);

    await page.goto("/progress");
    await expect(page.locator('[data-days="month"]')).toHaveText("1");
    await expect(page.locator('[data-days="total"]')).toHaveText("1");
    await expect(page.getByText("Days learned this month", { exact: true })).toBeVisible();
    await expect(page.getByText("Days learned in total", { exact: true })).toBeVisible();
    await expect(
      page.getByText(
        "A day counts when you finish one lesson screen, one review card or a short session.",
      ),
    ).toBeVisible();
    await expect(page.locator("[data-days-empty]")).toHaveCount(0);
  });
});
