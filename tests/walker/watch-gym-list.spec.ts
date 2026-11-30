// The Watch Gym list `/watch-gym` and its nav item (08-13, WG-01, D-34, D-36, UI-SPEC E1 and E10). Runs
// on the fixtures build on port 4174 only (never 5173). The fixtures build holds six Level 1
// missions in curriculum order (08-23, 08-25): the real shot-spot mission (chapter the-pitch) first,
// the real scorer mission second (it ends chapter the-match-and-its-officials), then the three fixtures
// fx-wg-player, fx-wg-tap, fx-wg-zone (08-08, 08-11, no chapter, ids sort), then the real flank
// mission (no chapter yet, so it sorts last). Profiles are seeded with `tnk-profile` and the clock with `tnk-now`; the
// generators are in src/progress/profiles/wg-*.test.ts.
import { expect, type Page, test } from "@playwright/test";
import { walkedLessons } from "./manifest.ts";
import { expectNoAxeViolations, KEYBOARD_VIEWPORTS } from "./passes.ts";

const NOW = "2026-12-10T06:00:00.000Z";
const ORDER = [
  "wg1-city-liverpool-shot-spot",
  "wg1-city-liverpool-scorer",
  "fx-wg-player",
  "fx-wg-tap",
  "fx-wg-zone",
  "wg1-city-liverpool-flank",
] as const;
const TITLES = [
  "Where did Sané shoot from?",
  "Who takes the shot?",
  "Who passes to Sané before the shot?",
  "Where does Sané shoot from?",
  "Where is the ball when Walker takes it?",
  "Which lane is the ball in?",
] as const;
const ROW = "[data-list-row]";
const PRIMARY = "[data-primary]";
const ONE_CLIP = "One clip, about 2 min";
const INTRO = "[data-intro-line]";
const THEMES = ["light", "dark"] as const;
const BODY =
  "Short clips with one question each. Read the question, watch the clip, answer on the pitch beside it.";

test.use({ timezoneId: "Asia/Riyadh" });

/** Seed a profile (and the clock), then wait until the walker hooks have finished and the list shows. */
async function openList(page: Page, profile?: string): Promise<void> {
  await page.goto(profile ? `/watch-gym?tnk-profile=${profile}&tnk-now=${NOW}` : "/watch-gym");
  if (profile) {
    await page.waitForFunction(() => document.documentElement.dataset.walkerReady === "true");
  }
  await expect(page.getByRole("heading", { level: 1, name: "Watch Gym" })).toBeVisible();
}

/** The mission ids of the rows, in page order. */
async function rowIds(page: Page): Promise<string[]> {
  const hrefs = await page
    .locator(`${ROW} a`)
    .evaluateAll((links) => links.map((a) => a.getAttribute("href") ?? ""));
  return hrefs.map((href) => href.replace("/watch-gym/", ""));
}

test.describe("Watch Gym list", () => {
  test("nav: Watch Gym sits between Tracks and Progress in the bar and the Menu, current with the ink underline", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1024, height: 800 });
    await page.goto("/");
    const nav = page.getByRole("navigation", { name: "Main" });
    await expect(nav.getByRole("link")).toHaveText([
      "Tracks",
      "Watch Gym",
      "Progress",
      "What’s new",
    ]);
    await expect(page.getByRole("link", { name: "Watch Gym", exact: true })).not.toHaveAttribute(
      "aria-current",
      "page",
    );
    await nav.getByRole("link", { name: "Watch Gym" }).click();
    await expect(page).toHaveURL(/\/watch-gym$/);
    const current = page.getByRole("link", { name: "Watch Gym", exact: true });
    await expect(current).toHaveAttribute("aria-current", "page");
    // The marker is weight 600 and an ink underline, never the accent.
    const style = await current.evaluate((el) => {
      const css = getComputedStyle(el);
      return {
        weight: css.fontWeight,
        thickness: css.textDecorationThickness,
        line: css.textDecorationLine,
      };
    });
    expect(Number(style.weight)).toBeGreaterThanOrEqual(600);
    expect(style.line).toContain("underline");
    expect(style.thickness).toBe("2px");

    await page.setViewportSize({ width: 375, height: 800 });
    await page.getByRole("button", { name: "Menu" }).click();
    await expect(
      page
        .getByRole("menuitem")
        .filter({ hasText: /^(Home|Tracks|Watch Gym|Progress|What.s new)$/ }),
    ).toHaveText(["Home", "Tracks", "Watch Gym", "Progress", "What’s new"]);
  });

  test("nav: Watch Gym stays current on a clip page", async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 800 });
    await page.goto("/watch-gym/fx-wg-tap");
    await expect(
      page.getByRole("link", { name: "Watch Gym", exact: true }).first(),
    ).toHaveAttribute("aria-current", "page");
    await expect(page.locator('a[aria-current="page"]')).toHaveCount(1);
  });

  test("nav: the bar and the Menu fit at 320 px with 8 px between the bar targets and no sideways scroll", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await openList(page);
    // The bar's own targets (wordmark, confusion button, Menu) keep 8 px between them.
    const bar = await page
      .locator("[data-app-bar] a[href='/'], [data-app-bar] button")
      .evaluateAll((els) =>
        els
          .map((el) => el.getBoundingClientRect())
          .filter((r) => r.width > 0)
          .map((r) => ({ left: r.left, right: r.right, top: r.top, bottom: r.bottom }))
          .sort((a, b) => a.left - b.left),
      );
    expect(bar.length).toBeGreaterThanOrEqual(3);
    for (let i = 1; i < bar.length; i += 1) {
      const a = bar[i - 1];
      const b = bar[i];
      if (!a || !b || b.top >= a.bottom || a.top >= b.bottom) continue;
      expect(b.left - a.right, `gap between bar targets ${i - 1} and ${i}`).toBeGreaterThanOrEqual(
        8,
      );
    }
    await page.getByRole("button", { name: "Menu" }).click();
    const items = page
      .getByRole("menuitem")
      .filter({ hasText: /^(Home|Tracks|Watch Gym|Progress|What.s new)$/ });
    await expect(items).toHaveCount(5);
    const boxes = await items.evaluateAll((els) =>
      els.map((el) => {
        const r = el.getBoundingClientRect();
        return { left: r.left, right: r.right, top: r.top, bottom: r.bottom };
      }),
    );
    for (const box of boxes) {
      expect(box.left).toBeGreaterThanOrEqual(0);
      expect(box.right).toBeLessThanOrEqual(320);
    }
    // The five rows stack without overlapping.
    for (const [i, box] of boxes.entries()) {
      const prev = boxes[i - 1];
      if (prev)
        expect(box.top, `menu item ${i} starts below item ${i - 1}`).toBeGreaterThanOrEqual(
          prev.bottom - 0.5,
        );
    }
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow, "no sideways scroll at 320 px").toBeLessThanOrEqual(0);
  });

  test("nav: at 768 px the wordmark, the four links, the confusion button and Theme do not overlap and keep 8 px apart (08-23)", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 768, height: 800 });
    await openList(page);
    const bar = await page.locator("[data-app-bar] a, [data-app-bar] button").evaluateAll((els) =>
      els
        .map((el) => ({ el, r: el.getBoundingClientRect() }))
        .filter(({ r }) => r.width > 0 && r.height > 0)
        .map(({ r }) => ({ left: r.left, right: r.right, top: r.top, bottom: r.bottom }))
        .sort((a, b) => a.left - b.left),
    );
    // The wordmark, Tracks, Watch Gym, Progress, What’s new, the confusion button and Theme.
    expect(bar.length).toBeGreaterThanOrEqual(7);
    for (let i = 1; i < bar.length; i += 1) {
      const a = bar[i - 1];
      const b = bar[i];
      if (!a || !b || b.top >= a.bottom || a.top >= b.bottom) continue;
      expect(b.left - a.right, `gap between bar targets ${i - 1} and ${i}`).toBeGreaterThanOrEqual(
        8,
      );
    }
    expect(bar[bar.length - 1]?.right ?? 0).toBeLessThanOrEqual(768);
    // The words are still the button's name when only the icon shows.
    await expect(page.getByRole("button", { name: "I'm confused here" })).toBeVisible();
  });

  test("list: heading, body line, one primary and the rows in curriculum order, with no score", async ({
    page,
  }) => {
    await openList(page);
    await expect(page).toHaveTitle("Watch Gym – The Next Klopp");
    await expect(page.locator("main p").first()).toHaveText(BODY);
    await expect(page.locator(PRIMARY)).toHaveCount(1);
    await expect(page.locator(PRIMARY)).toHaveText(ONE_CLIP);
    await expect(
      page.getByRole("heading", { level: 2, name: "Level 1: one question per clip" }),
    ).toBeVisible();
    expect(await rowIds(page)).toEqual([...ORDER]);
    const rows = page.locator(ROW);
    for (const [i, title] of TITLES.entries()) await expect(rows.nth(i)).toContainText(title);
    // Line 2: "{scoreline}. About {n} s." (the fixture missions name no chapter).
    await expect(rows.nth(3)).toContainText("Manchester City 5–0 Liverpool. About 10 s.");
    await expect(
      page.getByText("Levels 2 to 5 come later: longer clips, one player, one unit, whole halves."),
    ).toBeVisible();
    // Nothing shows a score, a percentage or a count of played clips.
    const text = ((await page.locator("main").textContent()) ?? "").replace(/\d+–\d+/g, "");
    expect(text).not.toMatch(/%|\bscore\b|\bstreak\b|\d+ (of|\/) \d+|\bplayed \d/i);
  });

  test("list: a row opens its mission", async ({ page }) => {
    await openList(page);
    await page.locator(`${ROW} a`).nth(3).click();
    await expect(page).toHaveURL(/\/watch-gym\/fx-wg-tap$/);
    await expect(page.locator("h1")).toHaveText("Manchester City 5–0 Liverpool");
  });

  test("list: One clip, about 2 min opens a mission with ?low=1", async ({ page }) => {
    await openList(page);
    await page.locator(PRIMARY).click();
    await expect(page).toHaveURL(/\/watch-gym\/wg1-city-liverpool-shot-spot\?low=1$/);
    await expect(page.locator("[data-mission-question]")).toBeVisible();
  });

  test("list: an unknown clip id lands here with the status line", async ({ page }) => {
    await page.goto("/watch-gym/not-a-clip");
    await expect(page).toHaveURL(/\/watch-gym\?missing=1$/);
    await expect(page.locator("[data-unknown-clip]")).toHaveText(
      "This clip isn’t in the Watch Gym. Pick one from the list.",
    );
  });

  test("list: the intro-lesson line follows the build (shown only while that lesson ships and is unfinished)", async ({
    page,
  }) => {
    await openList(page);
    const ships = walkedLessons().some((l) => l.id === "one-question-clips");
    await expect(page.locator(INTRO)).toHaveCount(ships ? 1 : 0);
  });

  test("states: wg-fresh shows no Played badge and every row reads Not played yet", async ({
    page,
  }) => {
    await openList(page, "wg-fresh");
    await expect(page.locator(ROW)).toHaveCount(ORDER.length);
    await expect(page.locator('[data-badge="done"]')).toHaveCount(0);
    for (const row of await page.locator(`${ROW} a`).all()) {
      await expect(row).toHaveAccessibleDescription("Not played yet");
    }
    await page.locator(PRIMARY).click();
    await expect(page).toHaveURL(/\/watch-gym\/wg1-city-liverpool-shot-spot\?low=1$/);
  });

  test("states: wg-some-played shows four Played badges with their rows and opens the first clip left", async ({
    page,
  }) => {
    await openList(page, "wg-some-played");
    // The badges are in the first render of the rows (the loader read the attempts), never after it.
    const rows = page.locator(ROW);
    await expect(rows).toHaveCount(ORDER.length);
    await expect(page.locator('[data-badge="done"]')).toHaveText([
      "Played",
      "Played",
      "Played",
      "Played",
    ]);
    // Played: shot-spot and the three fixtures (rows 0, 2, 3, 4); not played: scorer and flank (rows 1, 5).
    for (const i of [0, 2, 3, 4]) {
      await expect(rows.nth(i).locator('[data-badge="done"]')).toHaveText("Played");
      await expect(rows.nth(i).locator("a")).not.toHaveAccessibleDescription("Not played yet");
    }
    for (const i of [1, 5]) {
      await expect(rows.nth(i).locator('[data-badge="done"]')).toHaveCount(0);
      await expect(rows.nth(i).locator("a")).toHaveAccessibleDescription("Not played yet");
    }
    await expectNoAxeViolations(page, "watch-gym list, some played");
    await page.locator(PRIMARY).click();
    await expect(page).toHaveURL(/\/watch-gym\/wg1-city-liverpool-scorer\?low=1$/);
  });

  test("states: wg-all-played shows six Played badges and opens the least recently played clip", async ({
    page,
  }) => {
    await openList(page, "wg-all-played");
    await expect(page.locator('[data-badge="done"]')).toHaveText([
      "Played",
      "Played",
      "Played",
      "Played",
      "Played",
      "Played",
    ]);
    await expect(page.locator(PRIMARY)).toHaveText(ONE_CLIP);
    await page.locator(PRIMARY).click();
    // fx-wg-tap was played longest ago (2026-12-02).
    await expect(page).toHaveURL(/\/watch-gym\/fx-wg-tap\?low=1$/);
  });

  test("states: playing a clip in the page marks its row Played on return", async ({ page }) => {
    await openList(page, "wg-fresh");
    await expect(page.locator('[data-badge="done"]')).toHaveCount(0);
    await page.locator(`${ROW} a`).nth(3).click();
    await expect(page.locator('[data-clip-stage="ready"]')).toBeVisible();
    await page.getByRole("button", { name: "Play sequence" }).click();
    await expect(page.locator("[data-pitch-panel]")).toHaveAttribute("data-panel-open", "true");
    await page.getByRole("button", { name: "Show the answer" }).click();
    await expect(page.locator("[data-reveal]")).toBeVisible();
    await page.getByRole("link", { name: "Watch Gym", exact: true }).first().click();
    await expect(page).toHaveURL(/\/watch-gym$/);
    await expect(page.locator('[data-badge="done"]')).toHaveCount(1);
    await expect(page.locator(ROW).nth(3).locator('[data-badge="done"]')).toHaveText("Played");
  });

  for (const theme of THEMES) {
    test.describe(theme, () => {
      test.use({ colorScheme: theme });
      for (const viewport of KEYBOARD_VIEWPORTS) {
        test(`a11y: axe on the list at ${viewport.width} px, ${theme} theme`, async ({ page }) => {
          await page.setViewportSize(viewport);
          await openList(page);
          await expectNoAxeViolations(page, `watch-gym list at ${viewport.width} (${theme})`);
          const overflow = await page.evaluate(
            () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
          );
          expect(overflow, "no sideways scroll").toBeLessThanOrEqual(0);
        });
      }
    });
  }
});
