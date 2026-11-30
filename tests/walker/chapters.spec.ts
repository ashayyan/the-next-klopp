// Track 1 chapters on the part page (08-10, D-02, D-04, 08-UI-SPEC "Track 1 part page with
// chapters"). With content/tracks/t01-the-game/chapters.json the part page lists "Chapter 1: The
// pitch" as a section with its lesson row; a track without a chapters file lists its lessons as
// before; axe is clean at three widths in both themes; a 32-character title with its badge wraps
// without sideways scroll at 320 px (a backstop: the shipped titles are shorter). Fixtures build on
// port 4174 only (never 5173). Titles start "chapters:" so `npm run e2e -- -g "chapters"` runs them.
import { expect, test } from "@playwright/test";
import { expectNoAxeViolations, KEYBOARD_VIEWPORTS } from "./passes.ts";

const THEMES = ["light", "dark"] as const;
const PART = "/tracks/t01-the-game/part-a";

test.describe("chapters: the Track 1 part page", () => {
  test("chapters: shows Chapter 1 as a section with its three lessons and the wrap-up row", async ({
    page,
  }) => {
    await page.goto(PART);
    await expect(page.locator("h1")).toHaveCount(1);
    const section = page.locator('section[data-chapter="the-pitch"]');
    await expect(section.getByRole("heading", { level: 2 })).toHaveText("Chapter 1: The pitch");
    await expect(section).toContainText("3 lessons, about 22 min.");
    const row = section.locator('a[href="/learn/pitch-dimensions"]');
    await expect(row).toHaveCount(1);
    await expect(row).toContainText("How big is a pitch?");
    // Chapter 1 ships whole (08-26): both law lessons and the wrap-up row sit with the first lesson.
    await expect(section.locator('a[href="/learn/pitch-markings"]')).toHaveCount(1);
    await expect(section.locator('a[href="/learn/pitch-areas"]')).toHaveCount(1);
    await expect(section.getByText("Wrap-up: The pitch")).toHaveCount(1);
    // A chapter whose lesson ships has no "Coming next" badge, and nothing counts down.
    await expect(section.getByText("Coming next")).toHaveCount(0);
  });

  test("chapters: sections are lists, not cards, and the lesson link opens the lesson", async ({
    page,
  }) => {
    await page.goto(PART);
    const section = page.locator('section[data-chapter="the-pitch"]');
    // Two lists since 08-26: the three lessons, then the wrap-up row.
    await expect(section.locator("ol[data-row-list]")).toHaveCount(2);
    await section.locator('a[href="/learn/pitch-dimensions"]').click();
    await expect(page).toHaveURL(/\/learn\/pitch-dimensions$/);
  });

  test("chapters: a track without a chapters file lists its lessons as before", async ({
    page,
  }) => {
    await page.goto("/tracks/t00-start-here/part-a");
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.locator("section[data-chapter]")).toHaveCount(0);
    await expect(page.getByRole("heading", { level: 2, name: /^Chapter \d/ })).toHaveCount(0);
    await expect(page.locator("[data-row-list]")).toHaveCount(1);
    await expect(page.locator('a[href^="/learn/"]').first()).toBeVisible();
  });

  test("chapters: an unknown part of the track still shows the not-found page", async ({
    page,
  }) => {
    await page.goto("/tracks/t01-the-game/part-zz");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("No part called");
    await expect(page.locator("section[data-chapter]")).toHaveCount(0);
  });

  test("chapters: a 32-character title and its badge wrap without sideways scroll at 320 px", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto(PART);
    const heading = page.locator('section[data-chapter="the-pitch"] h2');
    await expect(heading).toBeVisible();
    // The shipped titles are shorter than the limit: put the longest allowed one, with its badge, in.
    await page.evaluate(() => {
      const h2 = document.querySelector('section[data-chapter="the-pitch"] h2');
      if (!h2?.parentElement) throw new Error("no chapter heading");
      h2.textContent = `Chapter 1: ${"Wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww"}`;
      const badge = document.createElement("span");
      badge.className =
        "inline-flex min-h-6 items-center gap-1 rounded-sm border px-2 font-semibold text-label border-control-border bg-surface-panel text-ink";
      badge.textContent = "Coming next";
      h2.parentElement.append(badge);
    });
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow, "no horizontal scroll at 320").toBeLessThanOrEqual(0);
  });

  test("chapters: the Track 4 page shows one Watch Gym row that opens /watch-gym", async ({
    page,
  }) => {
    await page.goto("/tracks/t04-watch-gym");
    await expect(page.locator("h1")).toHaveCount(1);
    const row = page.locator('main [data-list-row="link"] a[href="/watch-gym"]');
    await expect(row).toHaveCount(1);
    await expect(row).toContainText("Watch Gym");
    await expect(row).toContainText("Activity, one clip at a time.");
    await row.click();
    await expect(page).toHaveURL(/\/watch-gym$/);
    await expect(page.locator("h1")).toHaveText("Watch Gym");
  });

  test("chapters: axe on the Track 4 page at 375 px", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 800 });
    await page.goto("/tracks/t04-watch-gym");
    await expect(page.locator('main a[href="/watch-gym"]')).toBeVisible();
    await expectNoAxeViolations(page, "Track 4 page at 375");
  });

  test("chapters: Track 0 lists no Watch Gym row", async ({ page }) => {
    await page.goto("/tracks/t00-start-here");
    await expect(page.locator('main a[href="/watch-gym"]')).toHaveCount(0);
  });

  for (const theme of THEMES) {
    test.describe(theme, () => {
      test.use({ colorScheme: theme });
      for (const viewport of KEYBOARD_VIEWPORTS) {
        test(`chapters: axe on the Track 1 part page at ${viewport.width} px, ${theme} theme`, async ({
          page,
        }) => {
          await page.setViewportSize(viewport);
          await page.goto(PART);
          await expect(page.locator('section[data-chapter="the-pitch"]')).toBeVisible();
          await expectNoAxeViolations(page, `Track 1 part A at ${viewport.width} (${theme})`);
        });
      }
    });
  }
});
