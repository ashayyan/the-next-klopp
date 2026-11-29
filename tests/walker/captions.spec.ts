// Captions on moving visuals (06-11, D-43, ADR 0012 rules 1 and 3): the visible line changes only
// when an event passes, the separate polite region stays silent while the scene plays and speaks
// after a step or a pause, and the Captions setting removes both. Runs on the fixtures build on
// port 4174 only (never 5173).
import { expect, type Page, test } from "@playwright/test";

const SEE = "/learn/fx-a-goal-in-ten-actions?step=see-the-chain";
const CAPTION = '[data-interaction="scene-playback"] [data-caption]';
const LIVE = '[data-interaction="scene-playback"] [data-caption-live]';

async function openScene(page: Page, url = SEE): Promise<void> {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(url);
  await page.locator('[data-scene-playback="ready"]').waitFor();
}

/** Samples both texts every 100 ms for `ms` in the page itself, so the timing is the page's own. */
function sample(page: Page, ms: number): Promise<{ caption: string[]; live: string[] }> {
  return page.evaluate(
    ({ caption, live, ms }) =>
      new Promise<{ caption: string[]; live: string[] }>((resolve) => {
        const out = { caption: [] as string[], live: [] as string[] };
        const read = (sel: string) => document.querySelector(sel)?.textContent ?? "";
        const timer = setInterval(() => {
          out.caption.push(read(caption));
          out.live.push(read(live));
        }, 100);
        setTimeout(() => {
          clearInterval(timer);
          resolve(out);
        }, ms);
      }),
    { caption: CAPTION, live: LIVE, ms },
  );
}

/** The rendered lines of the visible caption: its text height over its line height. */
function lineCount(page: Page): Promise<number> {
  return page.evaluate((sel) => {
    const el = document.querySelector(sel);
    if (!el) return 0;
    const range = document.createRange();
    range.selectNodeContents(el);
    const lineHeight = Number.parseFloat(getComputedStyle(el).lineHeight);
    return Math.round(range.getBoundingClientRect().height / lineHeight);
  }, CAPTION);
}

test.describe("captions", () => {
  test("captions: change only at event boundaries and stay silent during play", async ({
    page,
  }) => {
    await openScene(page);
    const caption = page.locator(CAPTION);
    const live = page.locator(LIVE);
    // This scene has an event at 0 s, so the first line is already that event; nothing is spoken.
    await expect(caption).toHaveText(/^Eliaquim Mangala passes to/);
    await expect(live).toHaveText("");

    await page.getByRole("button", { name: "Play sequence" }).click();
    const { caption: seen, live: spoken } = await sample(page, 3000);
    const distinct = new Set(seen);
    // Events at 0, 1.33 and 3.69 s: within 3 s of play two of them pass, so at most two lines show.
    expect(distinct.size).toBeGreaterThanOrEqual(1);
    expect(distinct.size).toBeLessThanOrEqual(2);
    // Silent during play: the live region never held a word.
    expect(new Set(spoken)).toEqual(new Set([""]));

    // Pause speaks the line the learner is looking at.
    await page.getByRole("button", { name: "Pause sequence" }).click();
    await expect(live).not.toHaveText("");
    await expect(live).toHaveText((await caption.textContent()) ?? "");
  });

  test("captions: step forward speaks the line on show", async ({ page }) => {
    await openScene(page);
    const caption = page.locator(CAPTION);
    const live = page.locator(LIVE);
    await expect(live).toHaveText("");
    await page.getByRole("button", { name: "Next frame" }).click();
    await expect(live).not.toHaveText("");
    const visible = (await caption.textContent()) ?? "";
    await expect(live).toHaveText(visible);
    // The words are the text version's words: "{who} passes to {receiver}".
    expect(visible).toMatch(/passes|carries|shoots|presses|makes a run/);
    expect(visible.trim().split(/s+/).length).toBeLessThanOrEqual(20);
    // One line at 1440 px, at most two at 375 px (the box is at least its own height tall).
    expect(await lineCount(page)).toBe(1);
    await page.setViewportSize({ width: 375, height: 812 });
    await expect(caption).toBeVisible();
    expect(await lineCount(page)).toBeLessThanOrEqual(2);
  });

  test("captions: the setting turns them off and the text version still lists every event", async ({
    page,
  }) => {
    // The profile stores Captions as off; it is read before the first render, so no line ever flashes.
    await page.goto("/?tnk-profile=captions-off");
    await page.waitForFunction(() => document.documentElement.dataset.walkerReady === "true");
    await openScene(page);
    await expect(page.getByRole("button", { name: "Play sequence" })).toBeVisible();
    await expect(page.locator(CAPTION)).toHaveCount(0);
    await expect(page.locator(LIVE)).toHaveCount(0);
    await page.getByRole("button", { name: "Next frame" }).click();
    await expect(page.locator(CAPTION)).toHaveCount(0);

    // The text version of the same screen still has every event in words.
    await page.goto(`${SEE}&fallback=1`);
    const events = page.locator("[data-scene-event-list] li");
    await expect(events.first()).toBeVisible();
    await expect(events).toHaveCount(10);
    await expect(page.locator(CAPTION)).toHaveCount(0);
  });
});
