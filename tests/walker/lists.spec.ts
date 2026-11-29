// PROG-03 list rows (06-17): the Tracks page "Test fixtures" group shows "Finished" or "In progress"
// and the compact ring words for lessons with review cards, and nothing for lessons not started.
// Runs on the fixtures build on port 4174 only (never 5173). The profiles live in tests/walker/profiles/.
import { expect, type Page, test } from "@playwright/test";
import { walkedLessons } from "./manifest.ts";
import { expectNoAxeViolations } from "./passes.ts";

test.use({ timezoneId: "Asia/Riyadh" });

const NOW = "2026-12-10T06:00:00.000Z";
const FIXTURES = walkedLessons().filter((l) => l.fixture);

/** Seed the profile and wait until the walker hooks have finished. */
async function openTracks(page: Page, profile: string): Promise<void> {
  await page.goto(`/tracks?tnk-profile=${profile}&tnk-now=${NOW}`);
  await page.waitForFunction(() => document.documentElement.dataset.walkerReady === "true");
  await expect(page.getByRole("heading", { level: 1, name: "Tracks" })).toBeVisible();
}

/** The `<li>` rows of the Test fixtures group. */
const fixtureRows = (page: Page) =>
  page
    .locator("section", { has: page.getByRole("heading", { name: "Test fixtures" }) })
    .locator("li");

test.describe("lists", () => {
  test("lists: finished lesson rows", async ({ page }) => {
    expect(FIXTURES.length, "the fixtures build has fixture lessons").toBeGreaterThan(0);

    await openTracks(page, "fresh");
    await expect(fixtureRows(page)).toHaveCount(FIXTURES.length);
    await expect(fixtureRows(page).getByText("Finished", { exact: true })).toHaveCount(0);
    await expect(fixtureRows(page).getByText("In progress", { exact: true })).toHaveCount(0);
    await expect(fixtureRows(page).getByText(/cards secure/)).toHaveCount(0);
    await expect(fixtureRows(page).locator("[data-progress-ring]")).toHaveCount(0);

    await openTracks(page, "all-done");
    for (const lesson of FIXTURES.filter((l) =>
      ["fx-a-goal-in-ten-actions", "fx-pitch-answers", "fx-pitch-tools"].includes(l.id),
    )) {
      const row = fixtureRows(page).filter({ hasText: lesson.title });
      await expect(
        row.getByText("Finished", { exact: true }),
        `${lesson.id}: Finished`,
      ).toBeVisible();
      await expect(row.locator("[data-cards-secure]"), `${lesson.id}: ring words`).toHaveText(
        /^\d+ of \d+ cards secure$/,
      );
      await expect(
        row.getByRole("meter", { name: /^\d+ of \d+ cards secure$/ }),
        `${lesson.id}: compact ring`,
      ).toHaveCount(1);
    }
    await expectNoAxeViolations(page, "tracks with finished fixture rows");
  });

  test("lists: a started lesson says In progress and a fresh learner sees no sideways scroll at 320", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await openTracks(page, "mid-lesson");
    const row = fixtureRows(page).filter({ hasText: "In progress" });
    await expect(row).toHaveCount(1);
    for (const profile of ["mid-lesson", "all-done"]) {
      await openTracks(page, profile);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow, `${profile}: no sideways scroll at 320 px`).toBeLessThanOrEqual(0);
    }
  });
});
