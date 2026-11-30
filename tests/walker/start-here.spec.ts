// The first visit and the once-only placement offer on home (07-20, D-14, D-37). Runs on the
// fixtures build on port 4174 only (never 5173). A fresh profile starts at the app tour; a learner
// who finished the tour and has not opened a placement part is offered "Find your starting point";
// once a part was opened home returns to the Phase 6 order. Titles start "start here:" so
// `npm run e2e -- -g "start here"` runs them all.
import { expect, type Page, test } from "@playwright/test";
import { walkedLessons } from "./manifest.ts";
import { expectNoAxeViolations } from "./passes.ts";

test.use({ timezoneId: "Asia/Riyadh" });

const NOW = "2026-12-10T06:00:00.000Z";
const TOUR = walkedLessons().find((l) => l.id === "how-the-app-works");
const LOOP = walkedLessons().find((l) => l.id === "the-lesson-loop");

/** Seed the profile and the clock, then wait until the walker hooks have finished. */
async function openHome(page: Page, profile: string): Promise<void> {
  await page.goto(`/?tnk-profile=${profile}&tnk-now=${NOW}`);
  await page.waitForFunction(() => document.documentElement.dataset.walkerReady === "true");
  await expect(page.locator("main h1")).toBeVisible();
}

/** Exactly one primary button, and nothing else with the accent fill. */
async function expectOnePrimary(page: Page): Promise<void> {
  await expect(page.locator("[data-primary]")).toHaveCount(1);
  await expect(page.locator('main [data-variant="primary"]')).toHaveCount(1);
}

/** Axe at the two ends of the width range. */
async function expectAxeAtBothWidths(page: Page, where: string): Promise<void> {
  for (const width of [375, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await expectNoAxeViolations(page, `${where} at ${width}`);
  }
}

/** Starts with a lower-case first letter, like the home button for a Track 0 lesson. */
function startHere(title: string): string {
  return `Start here: ${title.charAt(0).toLowerCase()}${title.slice(1)}`;
}

test.describe("start here: the first visit", () => {
  test.beforeAll(() => {
    expect(TOUR?.title, "the tour is in the walker build").toBe("How this app works");
    expect(LOOP?.title, "the loop lesson is in the walker build").toBeTruthy();
  });

  test("start here: a fresh profile is offered the tour", async ({ page }) => {
    await openHome(page, "fresh");
    await expect(page.locator("main h1")).toHaveText("How this app works");
    await expect(page.getByText(/^.+\. About 5 min\.$/).first()).toBeVisible();
    await expectOnePrimary(page);
    await expect(
      page.getByRole("button", { name: "Start here: how this app works" }),
    ).toBeVisible();
    await expectAxeAtBothWidths(page, "/ fresh");

    // The one button opens the tour.
    await page.getByRole("button", { name: "Start here: how this app works" }).click();
    await expect(page).toHaveURL(/\/learn\/how-the-app-works/);
  });
});

test.describe("start here: the once-only placement offer", () => {
  test("start here: after the tour home offers placement, and part 1 opens", async ({ page }) => {
    await openHome(page, "tour-done");
    await expect(page.locator("main h1")).toHaveText("Find your starting point");
    await expect(page.getByText("4 short parts, about 3 min each. No score.")).toBeVisible();
    await expectOnePrimary(page);
    const primary = page.getByRole("button", { name: "Start part 1: The game" });
    await expect(primary).toBeVisible();
    await expectAxeAtBothWidths(page, "/ tour-done");

    await primary.click();
    await expect(page).toHaveURL(/\/start\/placement\/the-game$/);
    await expect(page.locator("[data-placement-question]")).toBeVisible();
  });

  test("start here: after one answer home returns to the study order", async ({ page }) => {
    await openHome(page, "tour-done");
    await page.getByRole("button", { name: "Start part 1: The game" }).click();
    await expect(page.locator("[data-placement-question]")).toBeVisible();

    // One answer: pick an option, then a confidence.
    await page.locator('[data-quiz-option="b"]').click();
    await page.locator('[data-confidence="sure"]').click();
    await expect(page.locator("[data-placement-feedback]")).toBeVisible();

    await page.goto("/");
    const title = LOOP?.title ?? "";
    await expect(page.locator("main h1")).toHaveText(title);
    await expect(page.getByText("Find your starting point")).toHaveCount(0);
    await expectOnePrimary(page);
    await expect(page.getByRole("button", { name: startHere(title) })).toBeVisible();
    await expectAxeAtBothWidths(page, "/ after one answer");
  });
});

test.describe("start here: a failed save (07-14 carry, 07-21)", () => {
  test("start here: when the store refuses a write, goals says so, keeps the choice and stays axe clean", async ({
    page,
  }) => {
    // Every write to the local store throws once the flag is raised; the flag is off while the
    // page loads, so the profile seed and the first read are untouched.
    await page.addInitScript(() => {
      const w = window as unknown as { __failWrites?: boolean };
      for (const name of ["put", "add"] as const) {
        const original = IDBObjectStore.prototype[name];
        IDBObjectStore.prototype[name] = function (...args: Parameters<typeof original>) {
          if (w.__failWrites) throw new DOMException("walker: write refused", "QuotaExceededError");
          return original.apply(this, args);
        };
      }
    });
    await openHome(page, "fresh");
    await page.goto("/goals");
    await expect(page.locator("h1")).toHaveText("Your goals");
    await expect(page.locator("[data-goals-loading]")).toHaveCount(0);
    await page.evaluate(() => {
      (window as unknown as { __failWrites?: boolean }).__failWrites = true;
    });

    const target = page.getByRole("combobox", { name: "Target role", exact: true });
    await target.click();
    await page
      .getByRole("listbox")
      .last()
      .getByRole("option", { name: "Head of Recruitment / Head of Scouting" })
      .click();

    const error = page.locator('[data-error="goals"]');
    await expect(error).toHaveText(/couldn’t be saved/);
    await expect(error).toHaveAttribute("role", "alert");
    await expect(target).toContainText("Head of Recruitment / Head of Scouting");
    await expect(page.getByText("Saved on this computer.")).toHaveCount(0);
    await expectAxeAtBothWidths(page, "/goals after a refused save");
  });
});
