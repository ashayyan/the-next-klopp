// Track 0 and the shell footer (07-16, D-14, D-36). The Track 0 page keeps the Phase 5 "coming
// next" panel while no Track 0 lesson is in the build (the fixtures build holds none yet; 07-19
// joins the tour and the loop lesson and 07-20 walks the full five-row list), and every shell page
// ends with the three footer links while a lesson page has none. Fixtures build on port 4174 only
// (never 5173). Titles start "track zero:" so `npm run e2e -- -g "track zero"` runs them.
import { expect, test } from "@playwright/test";
import { expectNoAxeViolations } from "./passes.ts";

test.describe("track zero: the Track 0 page", () => {
  test("track zero: before the lessons ship the page keeps the coming-next panel and passes axe", async ({
    page,
  }) => {
    await page.goto("/tracks/t00-start-here");
    await expect(page.locator("h1")).toHaveText("Start here");
    await expect(page.getByText("This track is coming next")).toBeVisible();
    // No activity row appears before a lesson does.
    await expect(page.locator("[data-list-row]")).toHaveCount(0);
    await expect(page.locator("[data-primary]")).toHaveCount(0);
    await expectNoAxeViolations(page, "/tracks/t00-start-here coming next");
  });

  test("track zero: an unknown track shows the not-found layout", async ({ page }) => {
    await page.goto("/tracks/t99-none");
    await expect(page.locator("h1")).toHaveText("No track called “t99-none”");
  });
});
