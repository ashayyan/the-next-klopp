// The Watch Gym player (08-08, UI-SPEC "Watch Gym player", E11, E12): open a mission, read its one
// question before play, play only its window, answer on the pitch panel, check, see the reveal. Runs
// on the fixtures build on port 4174 only (never 5173), against the fx-wg-tap fixture mission
// (window 8.5-18.97 s of the published Sané scene, tap-point answer at 99.5, 24.84, tolerance 4 m).
// The keyboard answer path arrives with the Text version (08-11), which adds its own walker case.
import { expect, type Page, test } from "@playwright/test";
import { cellCentre } from "../../src/interactions/tap-pitch/cells.ts";
import { installFrameCounter } from "./motion.ts";
import { expectCalm, expectNoAxeViolations, KEYBOARD_VIEWPORTS } from "./passes.ts";

const TAP = "/watch-gym/fx-wg-tap";
const ZONE = "/watch-gym/fx-wg-zone";
const CREDIT = "Data: Wyscout open data (Pappalardo et al. 2019), CC BY 4.0.";
const READOUT = '[data-clip-stage="ready"] output';
const PANEL = "[data-pitch-panel]";
const SPOT = { x: 99.5, y: 24.84 };
const THEMES = ["light", "dark"] as const;

/** Canonical metres to client pixels through the panel pitch's own transform (either orientation). */
async function panelPoint(page: Page, p: { x: number; y: number }) {
  const client = await page.evaluate(({ x, y }) => {
    const g = document.querySelector<SVGGElement>("[data-pitch-panel] [data-canonical-root]");
    const m = g?.getScreenCTM();
    if (!g || !m) return null;
    const q = new DOMPoint(x, y).matrixTransform(m);
    return { x: q.x, y: q.y };
  }, p);
  if (!client) throw new Error("the panel pitch has no canonical root");
  return client;
}

async function tapPanel(page: Page, p: { x: number; y: number }) {
  await page.locator(PANEL).scrollIntoViewIfNeeded();
  const at = await panelPoint(page, p);
  await page.mouse.click(at.x, at.y);
}

/** Open the mission and wait for the clip to be drawn. */
async function open(page: Page, path = TAP) {
  await page.goto(path);
  await expect(page.locator('[data-clip-stage="ready"]')).toBeVisible();
}

/** Press Play: the clip runs and the panel takes answers. */
async function play(page: Page) {
  await page.getByRole("button", { name: "Play sequence" }).click();
  await expect(page.locator(PANEL)).toHaveAttribute("data-panel-open", "true");
}

test.describe("Watch Gym player", () => {
  test("opens a mission with its scoreline, question and credit, and plays only the window", async ({
    page,
  }) => {
    await page.goto(TAP);
    const h1 = page.locator("h1");
    await expect(h1).toHaveText("Manchester City 5–0 Liverpool");
    await expect(h1).toBeFocused();
    await expect(page).toHaveTitle("Manchester City 5–0 Liverpool – The Next Klopp");
    await expect(page.locator("[data-clip-context]")).toHaveText(
      "Premier League 2017/18, 9 September 2017. Reconstruction from Wyscout event data.",
    );
    await expect(page.locator("[data-mission-question]")).toHaveText(
      "Where is Sané when he takes the shot?",
    );
    await expect(page.getByText("While it plays, watch:")).toBeVisible();
    await expect(page.locator("[data-clip-credit]")).toHaveText(CREDIT);

    // Nothing plays before Play: the readout rests on the window start.
    const readout = page.locator(READOUT);
    await expect(readout).toHaveText("8.5 s / 19.0 s");
    await page.waitForTimeout(400);
    await expect(readout).toHaveText("8.5 s / 19.0 s");

    await page.getByRole("button", { name: "Play sequence" }).click();
    await expect(readout).not.toHaveText("8.5 s / 19.0 s");
    await expect(readout).toHaveText("19.0 s / 19.0 s", { timeout: 20_000 });
    await expect(page.getByRole("button", { name: "Replay sequence" })).toBeVisible();
  });

  test("the panel is inert before Play; a tap inside the tolerance checks as Correct", async ({
    page,
  }) => {
    await open(page);
    await expect(page.locator("[data-panel-inert]")).toHaveText(
      "Play the clip first. You can answer while it plays.",
    );
    await expect(page.locator("[data-primary]")).toHaveCount(0);
    // A tap on the inert panel places nothing.
    await tapPanel(page, SPOT);
    await expect(page.locator(PANEL)).toHaveAttribute("data-answer-state", "empty");
    await expect(page.locator("[data-primary]")).toHaveCount(0);

    await play(page);
    await expect(page.locator("[data-panel-inert]")).toHaveCount(0);
    await tapPanel(page, { x: 98.5, y: 26 });
    await expect(page.locator(PANEL)).toHaveAttribute("data-answer-state", "placed");
    const primary = page.locator("[data-primary]");
    await expect(primary).toHaveCount(1);
    await expect(primary).toHaveText("Check answer");
    await primary.click();

    const reveal = page.locator("[data-reveal]");
    await expect(reveal).toHaveAttribute("data-reveal", "correct");
    await expect(reveal.locator("[data-reveal-verdict]")).toHaveText("Correct");
    await expect(reveal.locator("[data-reveal-gap]")).toHaveCount(0);
    await expect(reveal).toBeFocused();
    await expect(reveal.locator("[data-source-chip]")).toHaveCount(1);
    await expect(page.locator("[data-primary]")).toHaveCount(0);
    await expect(page.locator(`${PANEL} [data-legend-entry="answer-key"]`)).toHaveCount(1);
    await expect(page.locator("[data-save-error]")).toHaveCount(0);
  });

  test("a tap far from the spot reads as a common mix-up with the gap in metres, never in danger red", async ({
    page,
  }) => {
    await open(page);
    await play(page);
    await tapPanel(page, { x: 60, y: 34 });
    await page.locator("[data-primary]").click();
    const reveal = page.locator("[data-reveal]");
    await expect(reveal.locator("[data-reveal-verdict]")).toHaveText(
      "Common mix-up — here is the answer",
    );
    await expect(reveal.locator("[data-reveal-gap]")).toHaveText(/^About \d+ m from the spot\.$/);
    await expect(page.locator(`${PANEL} [data-legend-entry="gap"]`)).toHaveCount(1);
    expect(
      await page.locator("[data-reveal] .text-danger, [data-pitch-panel] .text-danger").count(),
    ).toBe(0);
    await expect(page.locator("[data-save-error]")).toHaveCount(0);
  });

  test("fx-wg-zone: a tap on a cell of the answer row is Correct and names the zone; another row is a common mix-up", async ({
    page,
  }) => {
    await open(page, ZONE);
    await expect(page.locator(PANEL)).toHaveAttribute("data-answer-kind", "pick-zone");
    await play(page);
    // The answer is the row "right of centre" (row 2) in City's frame (attack plus-x).
    await tapPanel(page, cellCentre({ col: 1, row: 2 }, "plus-x"));
    await expect(page.locator(PANEL)).toHaveAttribute("data-answer-state", "placed");
    await expect(page.locator(`${PANEL} [data-part="picked-cell"]`)).toHaveCount(1);
    await expect(page.locator(`${PANEL} [data-legend-entry="answer-yours"]`)).toHaveCount(1);
    await page.locator("[data-primary]").click();
    const reveal = page.locator("[data-reveal]");
    await expect(reveal).toHaveAttribute("data-reveal", "correct");
    await expect(reveal.locator("[data-reveal-verdict]")).toHaveText("Correct");
    await expect(reveal.locator("[data-reveal-detail]")).toHaveText(
      "The answer is the right of centre.",
    );
    await expect(reveal).toBeFocused();
    await expect(page.locator(`${PANEL} [data-glyph="answer-key"][data-kind="zone"]`)).toHaveCount(
      6,
    );

    await page.reload();
    await expect(page.locator('[data-clip-stage="ready"]')).toBeVisible();
    await play(page);
    await tapPanel(page, cellCentre({ col: 3, row: 0 }, "plus-x"));
    await page.locator("[data-primary]").click();
    await expect(reveal).toHaveAttribute("data-reveal", "miss");
    await expect(reveal.locator("[data-reveal-verdict]")).toHaveText(
      "Common mix-up — here is the answer",
    );
    await expect(reveal.locator("[data-reveal-detail]")).toHaveText(
      "The answer is the right of centre.",
    );
    expect(
      await page.locator("[data-reveal] .text-danger, [data-pitch-panel] .text-danger").count(),
    ).toBe(0);
    await expect(page.locator("[data-save-error]")).toHaveCount(0);
  });

  test("keyboard only: Tab reaches Play, and the bar keys step and scrub inside the window", async ({
    page,
  }) => {
    await open(page);
    const play = page.getByRole("button", { name: "Play sequence" });
    let reached = false;
    for (let i = 0; i < 40 && !reached; i += 1) {
      await page.keyboard.press("Tab");
      reached = await play.evaluate((el) => el === document.activeElement);
    }
    expect(reached, "Tab reaches Play").toBe(true);
    const readout = page.locator(READOUT);
    // The bar's order: Previous frame, Play, Next frame, the time slider.
    await page.keyboard.press("Tab");
    await expect(page.getByRole("button", { name: "Next frame" })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(readout).not.toHaveText("8.5 s / 19.0 s");
    await expect(page.locator(PANEL)).toHaveAttribute("data-panel-open", "true");
    await page.keyboard.press("Tab");
    const slider = page.getByRole("slider", { name: "Sequence time" });
    await expect(slider).toBeFocused();
    // The slider steps 0.04 s from the window start, so its right end is within one step of 18.97 s.
    await page.keyboard.press("End");
    await expect(readout).toHaveText(/^(18\.9|19\.0) s \/ 19\.0 s$/);
    await page.keyboard.press("Home");
    await expect(readout).toHaveText("8.5 s / 19.0 s");
    await page.keyboard.press("ArrowLeft");
    await expect(readout).toHaveText("8.5 s / 19.0 s");
  });

  test("reduced motion: nothing moves before Play and the clock starts Stepped", async ({
    browser,
    baseURL,
  }) => {
    const context = await browser.newContext({ baseURL, reducedMotion: "reduce" });
    await installFrameCounter(context);
    try {
      const page = await context.newPage();
      await open(page);
      await expect(page.locator('[data-clip-stage="ready"]')).toHaveAttribute(
        "data-motion",
        "stepped",
      );
      await expectCalm(page, "fx-wg-tap before Play");
      await expect(page.locator(READOUT)).toHaveText("8.5 s / 19.0 s");
    } finally {
      await context.close();
    }
  });

  for (const theme of THEMES) {
    test.describe(theme, () => {
      test.use({ colorScheme: theme });
      for (const viewport of KEYBOARD_VIEWPORTS) {
        test(`a11y: axe before Play and after a miss at ${viewport.width} px, ${theme} theme`, async ({
          page,
        }) => {
          await page.setViewportSize(viewport);
          await open(page);
          const where = (state: string) => `fx-wg-tap ${state} at ${viewport.width} (${theme})`;
          await expectNoAxeViolations(page, where("before Play"));
          await play(page);
          await page.getByRole("button", { name: "Pause sequence" }).click();
          await tapPanel(page, { x: 60, y: 34 });
          await expect(page.locator("[data-primary]")).toHaveCount(1);
          await expectNoAxeViolations(page, where("with an answer placed"));
          await page.locator("[data-primary]").click();
          await expect(page.locator("[data-reveal]")).toBeVisible();
          await expectNoAxeViolations(page, where("after the reveal"));
          // No sideways scroll at any width.
          const overflow = await page.evaluate(
            () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
          );
          expect(overflow, where("sideways scroll")).toBeLessThanOrEqual(0);
        });
      }
    });
  }
});
