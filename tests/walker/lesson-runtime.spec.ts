// LRN-03 and LRN-01 on the lesson frame: Focus mode keeps only the current step and persists per
// device in IndexedDB `tnk` (settings key `focus`), and the top bar's time reads "About {n} min left".
// Runs on the fixtures build on port 4174 only (never 5173).
import { readFileSync } from "node:fs";
import { expect, type Page, test } from "@playwright/test";

const glossary = JSON.parse(readFileSync("content/glossary.json", "utf8")) as {
  entries: { id: string; definition: string }[];
};
const penaltyArea = glossary.entries.find((e) => e.id === "penalty-area");

const POOL = "/learn/fx-pitch-tools";
const SEE = `${POOL}?step=see-the-pitch`;
// fx-a-goal-in-ten-actions cites a dataset on this screen, so its source line is present.
const WITH_SOURCE = "/learn/fx-a-goal-in-ten-actions?step=see-the-chain";

const focusSwitch = (page: Page) => page.getByRole("switch", { name: "Focus mode" });
const confusionTriggers = (page: Page) => page.getByRole("button", { name: "I'm confused here" });

/** The stored value of a settings row in IndexedDB `tnk`, or null while it is absent. */
function storedSetting(page: Page, key: string): Promise<unknown> {
  return page.evaluate(
    (k) =>
      new Promise<unknown>((resolve) => {
        const open = indexedDB.open("tnk");
        open.onerror = () => resolve(null);
        open.onsuccess = () => {
          const db = open.result;
          if (!db.objectStoreNames.contains("settings")) {
            db.close();
            resolve(null);
            return;
          }
          const get = db.transaction("settings", "readonly").objectStore("settings").get(k);
          get.onsuccess = () => {
            db.close();
            resolve((get.result as { value?: unknown } | undefined)?.value ?? null);
          };
          get.onerror = () => {
            db.close();
            resolve(null);
          };
        };
      }),
    key,
  );
}

test.describe("focus mode", () => {
  test("focus: hides exactly the listed regions and keeps the rest", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(WITH_SOURCE);
    const h2 = page.locator("[data-lesson-step] h2").first();
    await expect(h2).toBeVisible();

    // Off: everything the mode hides is there.
    const shown = {
      rail: page.locator('[data-region="rail"] *').first(),
      time: page.locator("[data-lesson-time]"),
      source: page.locator("[data-source-line]"),
      theme: page.getByRole("button", { name: "Theme" }),
    };
    for (const [name, locator] of Object.entries(shown)) {
      await expect(locator, `${name} is shown with focus mode off`).toBeVisible();
    }
    const confusionBefore = await confusionTriggers(page).count();
    // Not vacuous: the lesson bar carries the button (06-04), so the unchanged-count check below counts a real one.
    expect(confusionBefore, "the lesson bar shows the confusion button").toBeGreaterThan(0);
    const ctaBefore = await page.locator('[data-step-nav] [data-variant="primary"]').count();
    await expect(focusSwitch(page)).toHaveAttribute("aria-checked", "false");

    await focusSwitch(page).click();
    await expect(focusSwitch(page)).toHaveAttribute("aria-checked", "true");

    // On: exactly those four are gone.
    await expect(page.locator('[data-region="rail"] *')).toHaveCount(0);
    await expect(page.locator("[data-lesson-time]")).toHaveCount(0);
    await expect(page.locator("[data-source-line]")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Theme" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "More options" })).toHaveCount(0);

    // On: everything else stays.
    await expect(page.getByRole("navigation", { name: "Breadcrumb" })).toBeVisible();
    await expect(page.locator("h1")).toBeVisible();
    await expect(h2).toBeVisible();
    await expect(page.locator("[data-step-nav]")).toBeVisible();
    // The CTA of a screen with an unanswered interaction is absent either way; the mode never changes it.
    await expect(page.locator('[data-step-nav] [data-variant="primary"]')).toHaveCount(ctaBefore);
    await expect(focusSwitch(page)).toBeVisible();
    // "I'm confused here" is neither added nor taken away by the mode.
    await expect(confusionTriggers(page)).toHaveCount(confusionBefore);

    // The polite region says so, with no single-key shortcut involved.
    await expect(page.locator("[data-screen-announcer]")).toHaveText(
      "Focus mode on. Only the current step is shown.",
    );
    await focusSwitch(page).click();
    await expect(page.locator("[data-screen-announcer]")).toHaveText("Focus mode off.");
    await expect(page.locator('[data-region="rail"] *').first()).toBeVisible();
    await expect(page.locator("[data-lesson-time]")).toBeVisible();
  });

  test("focus: persists after a reload with no rail on first paint", async ({ page }) => {
    await page.goto(SEE);
    await focusSwitch(page).click();
    await expect(focusSwitch(page)).toHaveAttribute("aria-checked", "true");
    await expect.poll(() => storedSetting(page, "focus")).toBe(true);

    // From the next document on, record whether the rail ever holds content (a flash of the
    // mode being off would put the step rail in the DOM for a frame).
    await page.addInitScript(() => {
      const w = window as unknown as { __railSeen: boolean };
      w.__railSeen = false;
      const check = () => {
        const rail = document.querySelector('[data-region="rail"]');
        if (rail && rail.childElementCount > 0) w.__railSeen = true;
      };
      new MutationObserver(check).observe(document, { childList: true, subtree: true });
    });
    await page.reload({ waitUntil: "domcontentloaded" });
    await expect(page.locator("[data-lesson-step] h2").first()).toBeVisible();
    await expect(focusSwitch(page)).toHaveAttribute("aria-checked", "true");
    await expect(page.locator("[data-focus]")).toHaveAttribute("data-focus", "on");
    // The nav with its CTA is part of what the mode keeps.
    await expect(page.locator('[data-step-nav] [data-variant="primary"]')).toBeVisible();
    expect(
      await page.evaluate(() => (window as unknown as { __railSeen: boolean }).__railSeen),
    ).toBe(false);
    await expect(page.locator('[data-region="rail"] *')).toHaveCount(0);

    // It applies to every lesson, not just this one.
    await page.goto("/learn/fx-a-goal-in-ten-actions");
    await expect(focusSwitch(page)).toHaveAttribute("aria-checked", "true");
    await expect(page.locator('[data-region="rail"] *')).toHaveCount(0);
  });

  test("focus: glossary cards still open with the mode on", async ({ page }) => {
    expect(penaltyArea, "seed entry penalty-area").toBeTruthy();
    await page.goto(`${POOL}?step=predict-the-area`);
    await focusSwitch(page).click();
    await expect(focusSwitch(page)).toHaveAttribute("aria-checked", "true");
    const term = page.locator("[data-glossary-term]").first();
    await expect(term).toBeVisible();
    await term.click();
    const card = page.locator("[data-glossary-card]");
    await expect(card).toBeVisible();
    await expect(card).toContainText(penaltyArea?.definition ?? "");
    await page.keyboard.press("Escape");
    await expect(card).toBeHidden();
    await expect(term).toBeFocused();
  });

  test("focus: at 1440 the visual keeps its place when the mode turns on", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(SEE);
    const visual = page.locator('[data-region="visual"]');
    await expect(visual).toBeVisible();
    const box = async () => {
      const b = await visual.boundingBox();
      return {
        x: Math.round(b?.x ?? -1),
        y: Math.round(b?.y ?? -1),
        w: Math.round(b?.width ?? -1),
      };
    };
    const before = await box();
    await focusSwitch(page).click();
    await expect(page.locator('[data-region="rail"] *')).toHaveCount(0);
    const after = await box();
    expect(after.x).toBe(before.x);
    expect(after.w).toBe(before.w);
    expect(Math.abs(after.y - before.y)).toBeLessThanOrEqual(1);
  });
});

test.describe("time left", () => {
  test("time left: first and last screen", async ({ page }) => {
    // fx-pitch-tools is 6 min over 8 screens: ceil(6 x 8 / 8) = 6 on the first, ceil(6 x 1 / 8) = 1 on the last.
    await page.setViewportSize({ width: 1024, height: 800 });
    await page.goto(`${POOL}?step=hook-the-grid`);
    const time = page.locator("[data-lesson-time]");
    await expect(time).toHaveText("About 6 min left");
    // It never ticks: still the same after a while, and no seconds anywhere in the bar.
    await page.waitForTimeout(1200);
    await expect(time).toHaveText("About 6 min left");
    await expect(page.locator("[data-shell-bar]")).not.toContainText(/\d\s*sec|\d:\d\d/);

    await page.goto(`${POOL}?step=connect-the-grid`);
    await expect(page.locator("[data-lesson-step] h2").first()).toBeVisible();
    await expect(time).toHaveText("About 1 min left");

    // Below 768 px the line sits in the More options menu, not in the bar.
    await page.setViewportSize({ width: 375, height: 800 });
    await expect(time).toBeHidden();
    await page.getByRole("button", { name: "More options" }).click();
    await expect(page.getByRole("menu", { name: "More options" })).toContainText(
      "About 1 min left",
    );
    await page.keyboard.press("Escape");

    await page.goto(`${POOL}?step=hook-the-grid`);
    await page.getByRole("button", { name: "More options" }).click();
    await expect(page.getByRole("menu", { name: "More options" })).toContainText(
      "About 6 min left",
    );
  });

  test("time left: the lesson bar fits at 320", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto(`${POOL}?step=hook-the-grid`);
    await expect(page.locator("[data-shell-bar]")).toBeVisible();
    const fit = await page.evaluate(() => {
      const root = document.scrollingElement;
      return { scrollWidth: root?.scrollWidth ?? 0, clientWidth: root?.clientWidth ?? 0 };
    });
    expect(fit.scrollWidth).toBeLessThanOrEqual(fit.clientWidth);
    // Visible controls only: the Theme menu is hidden below 768 px (More options holds it).
    const controls = page
      .locator('[data-shell-bar] a, [data-shell-bar] button, [data-shell-bar] [role="switch"]')
      .filter({ visible: true });
    const count = await controls.count();
    expect(count).toBeGreaterThanOrEqual(3);
    for (let i = 0; i < count; i++) {
      const box = await controls.nth(i).boundingBox();
      const name = await controls
        .nth(i)
        .evaluate((el) => el.textContent || el.getAttribute("aria-label"));
      expect(
        box?.height ?? 0,
        `bar control ${i} (${name}) is at least 44 px tall`,
      ).toBeGreaterThanOrEqual(44);
      expect(
        box?.width ?? 0,
        `bar control ${i} (${name}) is at least 44 px wide`,
      ).toBeGreaterThanOrEqual(44);
      expect(
        (box?.x ?? 0) + (box?.width ?? 0),
        `bar control ${i} stays inside 320 px`,
      ).toBeLessThanOrEqual(320);
    }
    // The switch keeps its full accessible name with only the track showing.
    await expect(focusSwitch(page)).toBeVisible();
  });
});
