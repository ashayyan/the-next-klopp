// Track 0 and the shell footer (07-16, 07-20, D-14, D-36). Both Track 0 lessons are shipped, so the
// Track 0 page lists them and the three activities as one list of five rows in curriculum order
// instead of the Phase 5 "coming next" panel; the placement row shows In progress or Finished from
// the profile, /progress lists the same two lessons, and the Track 0 badge is earned by finishing
// both lessons and by nothing else. Every shell page ends with the three footer links while a
// lesson page has none. Fixtures build on port 4174 only (never 5173). Titles
// start "track zero:" so `npm run e2e -- -g "track zero"` runs them.
import { expect, type Page, test } from "@playwright/test";
import { walkedLessons } from "./manifest.ts";
import { expectNoAxeViolations } from "./passes.ts";

const FOOTER = "footer[data-shell-footer]";

/** The Track 0 lessons this build walks (shippable or shipped), read from the manifest. */
const SHIPPED = new Set(
  walkedLessons()
    .filter((l) => !l.fixture && (l.id === "how-the-app-works" || l.id === "the-lesson-loop"))
    .map((l) => l.id),
);

/** The footer links of the open page as text and path. */
async function footerLinks(page: Page): Promise<{ text: string; href: string }[]> {
  return page.locator(`${FOOTER} a`).evaluateAll((nodes) =>
    nodes.map((n) => ({
      text: (n.textContent ?? "").trim(),
      href: n.getAttribute("href") ?? "",
    })),
  );
}

/** The links a build shows: the tour link first only when the tour lesson is in the build. */
async function expectFooter(page: Page): Promise<void> {
  await expect(page.locator(FOOTER)).toHaveCount(1);
  const links = await footerLinks(page);
  expect(links.slice(-2)).toEqual([
    { text: "Your goals", href: "/goals" },
    { text: "Role Map", href: "/roles" },
  ]);
  if (links.length === 3) {
    expect(links[0]).toEqual({ text: "How this app works", href: "/learn/how-the-app-works" });
  } else {
    expect(links).toHaveLength(2);
  }
}

test.describe("track zero: the Track 0 page", () => {
  test("track zero: once the tour ships the page lists the shipped lessons with the activities and passes axe", async ({
    page,
  }) => {
    // The tour shipped in 07-19, so it must be in the build; the loop lesson joins when it ships.
    expect(SHIPPED.has("how-the-app-works"), "the tour is shippable or shipped").toBe(true);
    const expected = [
      "/learn/how-the-app-works",
      "/goals",
      "/start/placement",
      "/roles",
      ...(SHIPPED.has("the-lesson-loop") ? ["/learn/the-lesson-loop"] : []),
    ];
    await page.goto("/tracks/t00-start-here");
    await expect(page.locator("h1")).toHaveText("Start here");
    // The coming-next panel is gone once a Track 0 lesson is in the build.
    await expect(page.getByText("This track is coming next")).toHaveCount(0);
    // The shipped lessons and the three activities, as one list in curriculum order.
    await expect(page.locator("[data-row-list]")).toHaveCount(1);
    await expect(page.locator("[data-list-row]")).toHaveCount(expected.length);
    await expect(page.locator('[data-list-row="link"]')).toHaveCount(expected.length);
    const hrefs = await page
      .locator('[data-list-row="link"] a')
      .evaluateAll((nodes) => nodes.map((n) => n.getAttribute("href") ?? ""));
    expect(hrefs).toEqual(expected);
    await expect(page.locator("[data-primary]")).toHaveCount(0);
    // The tour is in the build, so the footer leads with it.
    await expectFooter(page);
    expect(await footerLinks(page)).toHaveLength(3);
    await expectNoAxeViolations(page, "/tracks/t00-start-here lessons and activities");
  });

  test("track zero: an unknown track shows the not-found layout with the footer", async ({
    page,
  }) => {
    await page.goto("/tracks/t99-none");
    await expect(page.locator("h1")).toHaveText("No track called “t99-none”");
    await expectFooter(page);
  });
});

const NOW = "2026-12-10T06:00:00.000Z";
const PLACEMENT_ROW = '[data-list-row="link"]:has(a[href="/start/placement"])';

/** Seed the profile and the clock, then wait until the walker hooks have finished. */
async function seed(page: Page, profile: string, route: string): Promise<void> {
  await page.goto(`/?tnk-profile=${profile}&tnk-now=${NOW}`);
  await page.waitForFunction(() => document.documentElement.dataset.walkerReady === "true");
  await page.goto(route);
  await expect(page.locator("main h1")).toBeVisible();
}

test.describe("track zero: five rows from the profile", () => {
  test("track zero: the list is the two lessons and the three activities, in order, with no status on a fresh profile", async ({
    page,
  }) => {
    await seed(page, "fresh", "/tracks/t00-start-here");
    const rows = page.locator("[data-list-row]");
    await expect(rows).toHaveCount(5);
    const lines = [
      "How this app worksAbout 5 min",
      "Your goalsActivity.",
      "Find your starting pointActivity, 4 parts of about 3 min.",
      "Role MapActivity.",
      "The Lesson LoopAbout 5 min",
    ];
    for (const [i, line] of lines.entries()) await expect(rows.nth(i)).toContainText(line);
    await expect(page.locator(PLACEMENT_ROW)).not.toContainText("In progress");
    await expect(page.locator(PLACEMENT_ROW)).not.toContainText("Finished");
  });

  test("track zero: the placement row says In progress after part 1 was opened", async ({
    page,
  }) => {
    await seed(page, "placement-mid", "/tracks/t00-start-here");
    await expect(page.locator(PLACEMENT_ROW)).toContainText("In progress");
    await expect(page.locator("[data-list-row]")).toHaveCount(5);
  });

  test("track zero: the placement row says Finished after all four parts", async ({ page }) => {
    await seed(page, "placement-all", "/tracks/t00-start-here");
    await expect(page.locator(PLACEMENT_ROW)).toContainText("Finished");
    await expectNoAxeViolations(page, "/tracks/t00-start-here placement finished");
  });
});

test.describe("track zero: progress and the badge", () => {
  const BLOCK = '[data-track-block="t00-start-here"]';

  test("track zero: /progress lists the same two lessons and no badge before they are finished", async ({
    page,
  }) => {
    await seed(page, "fresh", "/progress");
    const block = page.locator(BLOCK);
    await expect(block.getByRole("heading", { level: 3, name: "Start here" })).toBeVisible();
    await expect(block.locator("[data-track-finished]")).toHaveText("0 of 2 lessons finished.");
    await expect(block.locator('[data-badge="done"]')).toHaveCount(0);
  });

  test("track zero: doing or skipping every activity changes nothing about the badge", async ({
    page,
  }) => {
    // placement-all has all four parts finished and the PFSA answered; no Track 0 lesson is finished.
    await seed(page, "placement-all", "/progress");
    const block = page.locator(BLOCK);
    await expect(block.locator("[data-track-finished]")).toHaveText("0 of 2 lessons finished.");
    await expect(block.locator('[data-badge="done"]')).toHaveCount(0);
  });

  test("track zero: one lesson finished is 1 of 2 and no badge", async ({ page }) => {
    await seed(page, "tour-done", "/progress");
    const block = page.locator(BLOCK);
    await expect(block.locator("[data-track-finished]")).toHaveText("1 of 2 lessons finished.");
    await expect(block.locator('[data-badge="done"]')).toHaveCount(0);
  });

  test("track zero: finishing both lessons earns Track finished", async ({ page }) => {
    // tour-done plus a finished row for the loop lesson, written the way the app writes it.
    await seed(page, "tour-done", "/progress");
    const loop = walkedLessons().find((l) => l.id === "the-lesson-loop");
    const last = loop?.steps[loop.steps.length - 1];
    expect(last, "the loop lesson is in the build").toBeTruthy();
    await page.evaluate(
      ({ id, steps, stepId, stage }) =>
        new Promise<void>((resolve, reject) => {
          const open = indexedDB.open("tnk");
          open.onerror = () => reject(open.error);
          open.onsuccess = () => {
            const db = open.result;
            const tx = db.transaction("lessonProgress", "readwrite");
            const at = "2026-12-10T05:00:00.000Z";
            tx.objectStore("lessonProgress").put({
              lessonId: id,
              lessonVersion: 1,
              stepId,
              stage,
              doneStepIds: steps,
              startedAt: at,
              updatedAt: at,
              finishedAt: at,
            });
            tx.oncomplete = () => {
              db.close();
              resolve();
            };
            tx.onerror = () => reject(tx.error);
          };
        }),
      {
        id: "the-lesson-loop",
        steps: (loop?.steps ?? []).map((st) => st.id),
        stepId: last?.id ?? "",
        stage: last?.stage ?? "hook",
      },
    );
    await page.goto("/progress");
    const block = page.locator(BLOCK);
    await expect(block.locator("[data-track-finished]")).toHaveText("2 of 2 lessons finished.");
    await expect(block.locator('[data-badge="done"]')).toHaveText("Track finished");
  });
});

test.describe("track zero: the shell footer", () => {
  for (const [name, path] of [
    ["home", "/"],
    ["tracks", "/tracks"],
    ["a track", "/tracks/t01-the-game"],
    ["progress", "/progress"],
    ["what's new", "/whats-new"],
    ["review", "/review"],
    ["session", "/session"],
    ["goals", "/goals"],
    ["roles", "/roles"],
    ["placement intro", "/start/placement"],
    ["placement map", "/start/placement/map"],
    ["an unknown path", "/no-such-page"],
  ] as const) {
    test(`track zero: ${name} ends with the three footer links`, async ({ page }) => {
      await page.goto(path);
      await expect(page.locator("main#content")).toBeVisible();
      await expectFooter(page);
      // The footer is the last landmark on the page, after the main region.
      const after = await page.evaluate((sel) => {
        const footer = document.querySelector(sel);
        const main = document.querySelector("main#content");
        return Boolean(
          footer && main && main.compareDocumentPosition(footer) & Node.DOCUMENT_POSITION_FOLLOWING,
        );
      }, FOOTER);
      expect(after).toBe(true);
    });
  }

  test("track zero: a footer link opens its page inside the app", async ({ page }) => {
    await page.goto("/tracks");
    await page.locator(FOOTER).getByRole("link", { name: "Role Map" }).click();
    await expect(page).toHaveURL(/\/roles$/);
    await expect(page.locator("h1")).toHaveText("Role Map");
    await page.locator(FOOTER).getByRole("link", { name: "Your goals" }).click();
    await expect(page).toHaveURL(/\/goals$/);
    await expect(page.locator("h1")).toHaveText("Your goals");
  });

  test("track zero: a lesson page has no footer", async ({ page }) => {
    await page.goto("/learn/pitch-dimensions");
    await expect(page.locator("[data-lesson-step]").first()).toBeVisible();
    await expect(page.locator(FOOTER)).toHaveCount(0);
  });

  test("track zero: at 320 the links wrap without overflow and sit 8 px or more apart", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto("/tracks");
    await expectFooter(page);
    const noOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
    );
    expect(noOverflow, "no horizontal scroll at 320").toBe(true);
    const boxes = await page.locator(`${FOOTER} a`).evaluateAll((nodes) =>
      nodes.map((n) => {
        const r = n.getBoundingClientRect();
        return { left: r.left, right: r.right, top: r.top, bottom: r.bottom };
      }),
    );
    for (const box of boxes) {
      expect(box.right).toBeLessThanOrEqual(320);
      expect(box.bottom - box.top, "a 44 px target").toBeGreaterThanOrEqual(44);
    }
    for (let i = 0; i < boxes.length; i++) {
      for (let j = i + 1; j < boxes.length; j++) {
        const a = boxes[i];
        const b = boxes[j];
        if (!a || !b) continue;
        const gapX = Math.max(a.left - b.right, b.left - a.right);
        const gapY = Math.max(a.top - b.bottom, b.top - a.bottom);
        expect(
          Math.max(gapX, gapY),
          `links ${i} and ${j} are 8 px or more apart`,
        ).toBeGreaterThanOrEqual(8);
      }
    }
  });

  test("track zero: the footer comes with the page and passes axe", async ({ page }) => {
    await page.goto("/goals");
    await expectFooter(page);
    await expectNoAxeViolations(page, "/goals with the footer");
  });
});
