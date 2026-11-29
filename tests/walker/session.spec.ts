// PROG-04 short session (06-16, D-35 to D-37): one tap from home opens `/session`; it ends when its
// items are done or when "That’s enough" is pressed, with the same words, and the day counts in
// full with `studyDays.lowEnergy` set. Runs on the fixtures build on port 4174 only (never 5173).
// The clock is fixed with `tnk-now` and the time zone with Playwright, so the learner day is
// 2026-12-10 wherever the test runs.
import { expect, type Page, test } from "@playwright/test";

const NOW = "2026-12-10T06:00:00.000Z";
const SESSION_BUTTON = "Short session, about 4 min";
const POSITION = "[data-session-position]";
const END = "[data-session-end]";

test.use({ timezoneId: "Asia/Riyadh" });

/** Seed the profile and the clock, then wait until the walker hooks have finished. */
async function openHome(page: Page, profile: string): Promise<void> {
  await page.goto(`/?tnk-profile=${profile}&tnk-now=${NOW}`);
  await page.waitForFunction(() => document.documentElement.dataset.walkerReady === "true");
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

/** The counted day, once the end view has stored it. */
async function expectDayCounted(page: Page): Promise<void> {
  await expect
    .poll(async () => (await rows<{ day: string }>(page, "studyDays")).length)
    .toBeGreaterThan(0);
  const days = await rows<{ day: string; units: number; lowEnergy: boolean }>(page, "studyDays");
  const today = days.find((d) => d.day === "2026-12-10");
  expect(today?.units).toBeGreaterThanOrEqual(1);
  expect(today?.lowEnergy).toBe(true);
}

test.describe("short session", () => {
  test("short session: one tap from home", async ({ page }) => {
    await openHome(page, "reviews-due");
    const button = page.getByRole("button", { name: SESSION_BUTTON, exact: true });
    await expect(button).toBeVisible();
    // The primary stays the only accent fill; the session button is quiet.
    await expect(page.locator('main [data-variant="primary"]')).toHaveCount(1);
    await expect(button).toHaveAttribute("data-variant", "quiet");

    await button.click();
    await expect(page).toHaveURL(/\/session$/);
    await expect(page.getByRole("heading", { level: 1, name: "Short session" })).toBeFocused();
    // The reviews-due profile holds four due cards, under the cap of six.
    await expect(page.locator(POSITION)).toHaveText("Card 1 of 4");
    await expect(page.getByRole("link", { name: "That’s enough", exact: true })).toBeVisible();

    await page.getByRole("link", { name: "That’s enough", exact: true }).click();
    await expect(page).toHaveURL(/\/session\?end=1$/);
    await expect(page.getByRole("heading", { level: 1, name: "Short session done" })).toBeFocused();
    await expect(page.locator(END)).toContainText("That counts as a full day.");
    await expect(page.locator('main [data-variant="primary"]')).toHaveCount(1);
    await expect(page.getByRole("button", { name: "Back to home", exact: true })).toBeVisible();

    // The day counts in full although no card was answered (D-37).
    await expectDayCounted(page);
    await page.getByRole("button", { name: "Back to home", exact: true }).click();
    await expect.poll(() => new URL(page.url()).pathname).toBe("/");
    await page.goto("/progress");
    await expect(page.locator('[data-days="total"]')).toHaveText("1");
  });
});
