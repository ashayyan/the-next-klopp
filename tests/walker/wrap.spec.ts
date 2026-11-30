// The chapter wrap-up page (08-22, D-21..D-23, UI-SPEC E3). Runs on the fixtures build on port 4174
// only (never 5173). The fixtures build merges content/_fixtures/chapters/t01-the-game.json into the
// chapters module: "Fixture wrap-up chapter" lists the fixture lessons fx-pitch-tools and
// fx-pitch-answers and ends on the fixture mission fx-wg-tap. Profiles are seeded with `tnk-profile`
// and the clock with `tnk-now`; the generator is src/progress/profiles/chapter1-done.test.ts. Titles
// start "wrap:" so `npm run e2e -- -g "wrap:"` runs them.
import { expect, type Page, test } from "@playwright/test";

const NOW = "2026-12-10T06:00:00.000Z";
const WRAP = "/tracks/t01-the-game/part-a/chapters/fx-wrap-chapter/wrap";
const TITLE = "Wrap-up: Fixture wrap-up chapter";
const PRIMARY = "[data-primary]";

test.use({ timezoneId: "Asia/Riyadh" });

/** Open the wrap-up, seeding a profile and the clock first when asked, and wait for the page. */
async function open(page: Page, profile?: string): Promise<void> {
  if (profile) {
    await page.goto(`/?tnk-profile=${profile}&tnk-now=${NOW}`);
    await page.waitForFunction(() => document.documentElement.dataset.walkerReady === "true");
  }
  await page.goto(WRAP);
  await expect(page.getByRole("heading", { level: 1, name: TITLE })).toBeVisible();
}

/** The chapter number the page shows ("Chapter {n} of 6"). */
async function chapterNumber(page: Page): Promise<number> {
  const line = await page.getByText(/^Chapter \d+ of \d+\. About 5 min\./).textContent();
  return Number(/^Chapter (\d+) of/.exec(line ?? "")?.[1]);
}

test.describe("wrap: the chapter wrap-up page", () => {
  test("wrap: type two sentences, finish, see the status line, reload to the finished state", async ({
    page,
  }) => {
    await open(page);
    const n = await chapterNumber(page);
    expect(n).toBeGreaterThan(0);
    await expect(page.locator("h1")).toHaveCount(1);
    await page
      .getByLabel("Your two sentences")
      .fill("Sané shoots from the six-yard box. The goal-area line shows it.");
    // The learner leaves the field, so the note is saved before the page is finished.
    await page.getByLabel("Your answer").focus();
    await expect(page.getByText("Saved on this computer.")).toBeVisible();
    await expect(page.locator(PRIMARY)).toHaveCount(1);
    await page.getByRole("button", { name: "Finish the wrap-up" }).click();
    await expect(
      page.getByRole("status").filter({ hasText: `Chapter ${n} wrapped up.` }),
    ).toBeVisible();
    await expect(page.getByRole("button", { name: "Finish the wrap-up" })).toHaveCount(0);

    await page.reload();
    await expect(page.getByRole("heading", { level: 1, name: TITLE })).toBeVisible();
    await expect(page.locator("[data-wrap-done]")).toContainText("Finished");
    await expect(page.getByLabel("Your two sentences")).toHaveValue(
      "Sané shoots from the six-yard box. The goal-area line shows it.",
    );
    await expect(page.locator("[data-wrap-model]")).toBeVisible();
    await expect(page.getByRole("button", { name: "Finish the wrap-up" })).toHaveCount(0);
    await expect(page.locator(PRIMARY)).toHaveCount(0);
  });
});
