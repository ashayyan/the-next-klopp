// PROG-05, D-50 home (06-15): exactly one primary action chosen from real progress, a warm recap
// after a gap and the quiet days line. Runs on the fixtures build on port 4174 only (never 5173).
// The clock is fixed with `tnk-now` and the time zone with Playwright, so the learner day is the
// same wherever the test runs. Profiles live in tests/walker/profiles/.
import { expect, type Page, test } from "@playwright/test";
import { walkedLessons } from "./manifest.ts";

test.use({ timezoneId: "Asia/Riyadh" });

const PITCH_TOOLS = walkedLessons().find((l) => l.id === "fx-pitch-tools");

/** The last study day of the mid-lesson profile, so no recap shows. */
const STUDY_DAY_NOW = "2026-11-28T06:00:00.000Z";

/** Seed the profile and the clock, then wait until the walker hooks have finished. */
async function openHome(page: Page, profile: string, now: string): Promise<void> {
  await page.goto(`/?tnk-profile=${profile}&tnk-now=${now}`);
  await page.waitForFunction(() => document.documentElement.dataset.walkerReady === "true");
  await expect(page.locator("main h1")).toBeVisible();
}

test.describe("home", () => {
  test.beforeAll(() => {
    expect(PITCH_TOOLS?.title, "manifest title of fx-pitch-tools").toBeTruthy();
  });

  test("home: resume the unfinished lesson", async ({ page }) => {
    const title = PITCH_TOOLS?.title ?? "";
    const heading = PITCH_TOOLS?.steps.find((s) => s.id === "predict-the-area")?.heading ?? "";
    await openHome(page, "mid-lesson", STUDY_DAY_NOW);

    await expect(page.locator("main h1")).toHaveText(title);
    await expect(page.getByText(/^Predict, screen 4 of 9\. About \d+ min left\.$/)).toBeVisible();
    await expect(page.locator("[data-primary]")).toHaveCount(1);
    const resume = page.getByRole("button", { name: `Resume: ${title}` });
    await expect(resume).toBeVisible();

    // The one button opens the saved screen.
    await resume.click();
    await expect(page).toHaveURL(/\/learn\/fx-pitch-tools/);
    await expect(page.locator("[data-lesson-step] h2").first()).toHaveText(heading);
  });
});
