// The touch walk (PH-01 to PH-03): runs only in the touch projects of playwright.walker.config.ts,
// phones 320, 375 and 430 px wide and one landscape phone, with `hasTouch` and `isMobile`. Every
// walked lesson is finished with a finger (taps and touch drags through the same oracles as the
// pointer pass; passes.ts `touchPass`), and the phone shell is checked: the bottom tab bar, safe-area
// padding, the manifest, pinch-to-zoom, the lifted drag and the numbered callouts. Titles start
// "touch:" so `npm run e2e -- -g "touch"` runs them.
import { expect, type Page, test } from "@playwright/test";
import { TOUCH_LIFT_PX } from "../../src/pitch/drag.ts";
import { touchPath } from "./drivers.ts";
import { walkedLessons } from "./manifest.ts";
import {
  expectNoAxeViolations,
  expectNoSidewaysScroll,
  expectTouchTarget,
  touchPass,
} from "./passes.ts";

const lessons = walkedLessons();

/** True in the portrait phone projects (below 768 px, where the tab bar shows). */
function phoneWidth(page: Page): boolean {
  return (page.viewportSize()?.width ?? 0) < 768;
}

for (const lesson of lessons) {
  test(`touch: ${lesson.id} finishes with a finger`, async ({ page }) => {
    await touchPass(page, lesson);
  });
}

for (const route of ["/", "/tracks", "/watch-gym", "/progress", "/whats-new"]) {
  test(`touch: ${route} has no sideways scroll, passes axe and clears the tab bar`, async ({
    page,
  }) => {
    await page.goto(route);
    await expect(page.locator("h1")).toBeVisible();
    await expectNoSidewaysScroll(page, route);
    await expectNoAxeViolations(page, `${route} on a phone`);
    const bar = page.locator("[data-tab-bar]");
    if (!phoneWidth(page)) {
      await expect(bar, "no tab bar from 768 px").toBeHidden();
      return;
    }
    await expect(bar).toBeVisible();
    // The bar sits at the bottom of the screen and the page reserves its height.
    const box = await bar.boundingBox();
    const height = page.viewportSize()?.height ?? 0;
    expect(Math.round((box?.y ?? 0) + (box?.height ?? 0))).toBe(height);
    const reserved = await page.evaluate(() =>
      Number.parseFloat(getComputedStyle(document.body).paddingBottom),
    );
    expect(reserved, "the body reserves the tab bar's height").toBeGreaterThanOrEqual(
      Math.floor(box?.height ?? 0),
    );
  });
}

test("touch: the tab bar is four 44 px links in the thumb zone, current page marked", async ({
  page,
}) => {
  test.skip(!phoneWidth(page), "the tab bar shows below 768 px");
  await page.goto("/tracks");
  const bar = page.getByRole("navigation", { name: "Sections" });
  const tabs = bar.getByRole("link");
  await expect(tabs).toHaveText(["Home", "Tracks", "Watch Gym", "Progress"]);
  for (let i = 0; i < 4; i += 1) await expectTouchTarget(tabs.nth(i), `tab ${i + 1}`);
  await expect(bar.getByRole("link", { name: "Tracks" })).toHaveAttribute("aria-current", "page");
  // In the lower third of the screen.
  const box = await bar.boundingBox();
  expect(box?.y ?? 0).toBeGreaterThan(((page.viewportSize()?.height ?? 0) * 2) / 3);
  // A tap moves; the new page's tab is marked.
  await bar.getByRole("link", { name: "Progress" }).tap();
  await expect(page).toHaveURL(/\/progress$/);
  await expect(
    page.getByRole("navigation", { name: "Sections" }).getByRole("link", { name: "Progress" }),
  ).toHaveAttribute("aria-current", "page");
  // Keyboard: the tabs come after the page content and Enter follows them.
  const home = page.getByRole("navigation", { name: "Sections" }).getByRole("link", {
    name: "Home",
  });
  await home.focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/$/);
});

test("touch: the manifest and its icons are served from this origin", async ({ page, request }) => {
  await page.goto("/");
  const href = await page.locator('link[rel="manifest"]').getAttribute("href");
  expect(href).toBe("/manifest.webmanifest");
  const manifest = await (await request.get(href ?? "")).json();
  expect(manifest.display).toBe("standalone");
  for (const icon of manifest.icons as { src: string }[]) {
    const res = await request.get(icon.src);
    expect(res.status(), icon.src).toBe(200);
    expect(res.headers()["content-type"], icon.src).toContain("image/png");
  }
  // No service worker (a stale shell on a rolling release).
  expect(await page.evaluate(() => navigator.serviceWorker?.controller ?? null)).toBeNull();
});

test("touch: two fingers zoom the pitch, one tap resets it", async ({ page }) => {
  await page.goto("/learn/pitch-markings");
  const pitch = page.locator("main [data-pitch]").first();
  await pitch.scrollIntoViewIfNeeded();
  await expect(pitch).toHaveAttribute("data-zoom", "1.00");
  const box = await pitch.boundingBox();
  if (!box) throw new Error("no pitch box");
  const cx = Math.round(box.x + box.width / 2);
  const cy = Math.round(
    box.y + Math.min(box.height, (page.viewportSize()?.height ?? 0) - box.y) / 2,
  );
  const cdp = await page.context().newCDPSession(page);
  const two = (gap: number) => [
    { x: cx - gap, y: cy, id: 1 },
    { x: cx + gap, y: cy, id: 2 },
  ];
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: two(20) });
  for (let gap = 24; gap <= 60; gap += 4) {
    await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: two(gap) });
  }
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await cdp.detach();
  const zoom = Number(await pitch.getAttribute("data-zoom"));
  expect(zoom, "the pitch zoomed").toBeGreaterThan(2);
  const reset = pitch.getByRole("button", { name: "Reset zoom" });
  await expectTouchTarget(reset, "Reset zoom");
  await reset.tap();
  await expect(pitch).toHaveAttribute("data-zoom", "1.00");
  await expect(reset).toHaveCount(0);
});

test("touch: a dragged disc rides above the finger with a crosshair and a mono read-out", async ({
  page,
}) => {
  await page.goto("/learn/fx-pitch-tools?step=touch-the-striker");
  const hit = page.locator('[data-interaction="drag-player"] [data-draggable] [data-hit]').first();
  await hit.scrollIntoViewIfNeeded();
  const from = await hit.boundingBox();
  if (!from) throw new Error("no hit box");
  const x = Math.round(from.x + from.width / 2);
  const y = Math.round(from.y + from.height / 2);
  const cdp = await page.context().newCDPSession(page);
  const at = (dx: number, dy: number) => [{ x: x + dx, y: y + dy, id: 1 }];
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: at(0, 0) });
  // Inside the slop nothing lifts: a tap stays a tap.
  await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: at(2, 2) });
  await expect(page.locator("[data-touch-aid]")).toHaveCount(0);
  for (let i = 1; i <= 6; i += 1) {
    await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: at(i * 5, 0) });
  }
  await expect(page.locator("[data-touch-aid]")).toHaveCount(1);
  const readout = page.locator("[data-touch-readout]");
  await expect(readout).toBeVisible();
  await expect(readout).toHaveText(/^[A-Z0-9 ,]+-?\d+\.\d, -?\d+\.\d$/);
  // The disc's centre is TOUCH_LIFT_PX above the finger.
  const now = await hit.boundingBox();
  expect(Math.abs((now?.y ?? 0) + (now?.height ?? 0) / 2 - (y - TOUCH_LIFT_PX))).toBeLessThan(3);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await cdp.detach();
  await expect(page.locator("[data-touch-aid]")).toHaveCount(0);
  await expect(readout).toHaveCount(0);
});

test("touch: callouts become numbers on the pitch and a numbered list under it", async ({
  page,
}) => {
  await page.goto("/learn/kick-off-and-dropped-ball?step=see-throw-in");
  const still = page.locator("main [data-scene-still]").first();
  await expect(still).toBeVisible();
  // The pitch is upright below 480 px of stage width (STYLE.md §6); only then do notes move.
  const vertical = (await still.getAttribute("data-orientation")) === "vertical";
  const list = still.locator("[data-scene-notes] li");
  if (!vertical) {
    await expect(list, "a wide pitch keeps its note chips").toHaveCount(0);
    return;
  }
  await expect(list).toHaveCount(1);
  await expect(list.first()).toHaveText("1Opponents stay 2 m away");
  await expect(still.locator('[data-layer="notes"]')).not.toContainText("Opponents");
});

test("touch: pitch handles and the playback controls are 44 px targets; a finger scrubs", async ({
  page,
}) => {
  await page.goto("/learn/fx-pitch-tools?step=touch-the-striker");
  const hits = page.locator('[data-interaction="drag-player"] [data-draggable] [data-hit]');
  await expect(hits.first()).toBeVisible();
  for (let i = 0; i < (await hits.count()); i += 1) {
    await expectTouchTarget(hits.nth(i), `drag handle ${i + 1}`);
  }

  await page.goto("/learn/kick-off-and-dropped-ball?step=do-kick-off-after-goal");
  const slot = page.locator('[data-interaction="scene-playback"]');
  const slider = slot.getByRole("slider", { name: "Sequence time" });
  await slider.scrollIntoViewIfNeeded();
  await expectTouchTarget(slider, "the Sequence time slider");
  for (const name of ["Previous frame", "Play sequence", "Next frame"]) {
    await expectTouchTarget(slot.getByRole("button", { name }), name);
  }
  // A finger drags the scrubber from its start to its end: the scene reaches its last frame.
  const box = await slider.boundingBox();
  if (!box) throw new Error("no slider box");
  const y = box.y + box.height / 2;
  await touchPath(page, [
    { x: box.x + 2, y },
    { x: box.x + box.width / 2, y },
    { x: box.x + box.width - 1, y },
  ]);
  await expect(slot.locator('[data-scene-playback][data-done="true"]')).toHaveCount(1);
});
