// Track 0 and the shell footer (07-16, D-14, D-36). Since 07-19 shipped the tour, the fixtures
// build holds it, so the Track 0 page lists its shipped lessons and the three activities as one
// list in curriculum order instead of the Phase 5 "coming next" panel; the loop lesson joins the
// list when it ships (07-20 walks the full five-row list). Every shell page ends with the three
// footer links while a lesson page has none. Fixtures build on port 4174 only (never 5173). Titles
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
