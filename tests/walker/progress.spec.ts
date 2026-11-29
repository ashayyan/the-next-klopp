// PROG-03 /progress (06-14): days learned this month and in total, mastery rings and track badges, and
// the settings that shape reviews, captions and focus. Runs on the fixtures build on port 4174 only
// (never 5173). The clock is fixed with `tnk-now` and the time zone with Playwright, so the learner
// day is 2026-12-10 wherever the test runs.
import { expect, type Page, test } from "@playwright/test";
import { expectNoAxeViolations, settle } from "./passes.ts";

const NOW = "2026-12-10T06:00:00.000Z";
const SEE = "/learn/fx-a-goal-in-ten-actions?step=see-the-chain";
const BANNED = /streak|overdue|missed|behind|lost|backlog|points|score|keep it up|don.t break/i;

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

/** The stored value of a settings row in IndexedDB `tnk`, or null while it is absent. */
async function storedSetting(page: Page, key: string): Promise<unknown> {
  const all = await rows<{ key: string; value: unknown }>(page, "settings");
  return all.find((row) => row.key === key)?.value ?? null;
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

  test("progress: rings, badges and no primary", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await openSeeded(page, `/progress?tnk-profile=all-done&tnk-now=${NOW}`);
    await expect(page.getByRole("heading", { level: 1, name: "Your progress" })).toBeVisible();

    // Days: four in the December of the profile, sixteen in all.
    await expect(page.locator('[data-days="month"]')).toHaveText("4");
    await expect(page.locator('[data-days="total"]')).toHaveText("16");

    // The fixtures block: every lesson finished, so the badge shows; the part row has exact counts.
    const block = page.locator('[data-track-block="fixtures"]');
    await expect(block.getByRole("heading", { level: 3, name: "Test fixtures" })).toBeVisible();
    await expect(block.locator('[data-badge="done"]')).toHaveText("Track finished");
    await expect(block.locator("[data-track-finished]")).toHaveText("3 of 3 lessons finished.");
    const part = block.locator('[data-part-row="part-a"]');
    await expect(part).toContainText("Part A");
    await expect(part.locator("[data-part-line]")).toHaveText("4 of 7 cards secure, 2 learning.");
    // The ring's name says the same words, and its centre number is the secure share rounded down.
    const meter = part.getByRole("meter");
    await expect(meter).toHaveAttribute("aria-valuenow", "4");
    await expect(meter).toHaveAttribute("aria-valuemax", "7");
    await expect(meter).toHaveAccessibleName("Part A: 4 of 7 cards secure, 2 learning");
    await expect(meter).toContainText("57%");
    // Static: the arcs are drawn at load and nothing animates.
    expect(await part.locator("circle").count()).toBe(3);
    expect(await part.evaluate((el) => el.getAnimations({ subtree: true }).length)).toBe(0);

    // The earned badge was stored once.
    await expect.poll(() => storedSetting(page, "badge:fixtures")).not.toBeNull();

    // The calm backup line (last export 20 days ago), and no primary button anywhere.
    await expect(page.locator("[data-backup-reminder]")).toBeVisible();
    await expect(page.locator('[data-variant="primary"]')).toHaveCount(0);
    await expect(page.locator("[data-primary]")).toHaveCount(0);

    // No banned progress phrase and no calendar.
    expect(await page.locator("main").textContent()).not.toMatch(BANNED);
    await expect(page.locator("main table, main [role=grid]")).toHaveCount(0);

    // Long text wraps: nothing scrolls sideways at 320.
    await page.setViewportSize({ width: 320, height: 800 });
    await settle(page);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
      "no horizontal overflow at 320",
    ).toBe(true);

    // Axe at three widths on the populated page.
    for (const width of [375, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await expectNoAxeViolations(page, `/progress at ${width}`);
    }
  });

  test("progress: fresh profile", async ({ page }) => {
    await openSeeded(page, `/progress?tnk-profile=fresh&tnk-now=${NOW}`);
    await expect(page.locator("[data-days-empty]")).toBeVisible();
    await expect(page.locator("[data-stat-figure]")).toHaveCount(0);
    const block = page.locator('[data-track-block="fixtures"]');
    await expect(block.locator("[data-track-finished]")).toHaveText("0 of 3 lessons finished.");
    await expect(block.locator('[data-badge="done"]')).toHaveCount(0);
    const lines = block.locator("[data-part-line]");
    await expect(lines).toHaveCount(1);
    await expect(lines.first()).toHaveText("Not started.");
    await expect(block.getByRole("meter")).toHaveAttribute("aria-valuenow", "0");
    // Nothing earned, so nothing was stored.
    expect(await storedSetting(page, "badge:fixtures")).toBeNull();
    // The reminder needs a study day or an old export; neither exists.
    await expect(page.locator("[data-backup-reminder]")).toHaveCount(0);
    expect(await page.locator("main").textContent()).not.toMatch(BANNED);
    await expectNoAxeViolations(page, "/progress fresh");
  });

  test("progress: reviews a day changes the queue", async ({ page }) => {
    // Seeded here, so no queue is built before the cap changes.
    await openSeeded(page, `/progress?tnk-profile=away-8-days&tnk-now=${NOW}`);
    const trigger = page.getByRole("combobox", { name: "Reviews a day" });
    await expect(trigger).toHaveText("5");
    await expect(page.getByText("Cards past this number move to later days.")).toBeVisible();
    await trigger.click();
    const options = page.getByRole("option");
    await expect(options).toHaveText(["5", "10", "15", "20", "25", "30"]);
    await options.filter({ hasText: /^10$/ }).click();
    await expect(trigger).toHaveText("10");
    await expect.poll(() => storedSetting(page, "reviewCap")).toBe(10);

    // Seven cards are due and the cap is now 10, so all seven are in today's queue.
    await page.goto("/review");
    await expect(page.locator("[data-review-position]")).toHaveText("Card 1 of 7 today");
  });

  test("progress: captions and focus switches persist", async ({ page }) => {
    await openSeeded(page, `/progress?tnk-profile=fresh&tnk-now=${NOW}`);
    const captions = page.getByRole("switch", { name: "Captions" });
    const focus = page.getByRole("switch", { name: "Focus mode" });
    await expect(captions).toHaveAttribute("aria-checked", "true");
    await expect(focus).toHaveAttribute("aria-checked", "false");
    await expect(page.getByText("Lessons show only the current step.")).toBeVisible();
    await expect(
      page.getByText("Shows a line under moving pitches that says what is happening."),
    ).toBeVisible();

    await captions.click();
    await focus.click();
    await expect(captions).toHaveAttribute("aria-checked", "false");
    await expect(focus).toHaveAttribute("aria-checked", "true");
    await expect.poll(() => storedSetting(page, "captions")).toBe(false);
    await expect.poll(() => storedSetting(page, "focus")).toBe(true);

    // After a reload both keep their state.
    await page.reload();
    await expect(page.getByRole("switch", { name: "Captions" })).toHaveAttribute(
      "aria-checked",
      "false",
    );
    await expect(page.getByRole("switch", { name: "Focus mode" })).toHaveAttribute(
      "aria-checked",
      "true",
    );

    // A lesson opens with focus on and no caption under its moving pitch.
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(SEE);
    await page.locator('[data-scene-playback="ready"]').waitFor();
    await expect(page.getByRole("switch", { name: "Focus mode" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
    await expect(page.locator("[data-lesson-time]")).toHaveCount(0);
    await expect(page.locator('[data-interaction="scene-playback"] [data-caption]')).toHaveCount(0);
    await settle(page);
  });

  test("progress: private window says progress lasts until the window closes", async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(window, "indexedDB", { value: undefined, configurable: true });
    });
    await page.goto("/progress");
    await expect(page.getByRole("heading", { level: 1, name: "Your progress" })).toBeVisible();
    await expect(page.locator("[data-storage-status]")).toHaveText(
      "Progress can’t be saved in this window, so it lasts until you close it. Open the app in a normal window to keep it.",
    );
    await expect(page.locator('[data-tone="danger"]')).toHaveCount(0);
    await expect(page.locator("[data-primary]")).toHaveCount(0);
    await expectNoAxeViolations(page, "progress in a private window");
  });
});
