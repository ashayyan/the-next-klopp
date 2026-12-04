// The Watch Gym player (08-08, UI-SPEC "Watch Gym player", E11, E12): open a mission, read its one
// question before play, play only its window, answer on the pitch panel, check, see the reveal. Runs
// on the fixtures build on port 4174 only (never 5173), against the fx-wg-tap fixture mission
// (window 8.5-18.97 s of the published Sané scene, tap-point answer at 99.5, 24.84, tolerance 4 m).
// 08-11 adds the other Level 1 kinds: fx-wg-zone (pick-zone, the answer is the row right of centre)
// and fx-wg-player (pick-player, Mendy in the frozen frame at 18 s), the Text version with the
// keyboard only, Show the answer and the reveal trace on the clip.
import { expect, type Locator, type Page, test } from "@playwright/test";
import { cellCentre } from "../../src/interactions/tap-pitch/cells.ts";
import { installFrameCounter } from "./motion.ts";
import { expectCalm, expectNoAxeViolations, KEYBOARD_VIEWPORTS } from "./passes.ts";

const TAP = "/watch-gym/fx-wg-tap";
const ZONE = "/watch-gym/fx-wg-zone";
const PLAYER = "/watch-gym/fx-wg-player";
/** Mendy at his last touch before 18 s (his pass to Sané at 15.98 s). */
const MENDY = { x: 95.38, y: 13.84 };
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

interface StoredAttempt {
  kind: string;
  correct: boolean;
  choiceId?: string;
  payload: { clipId: string; tap?: unknown; errorM?: number };
}

/** The Watch Gym attempts stored in IndexedDB `tnk`. */
function watchGymAttempts(page: Page): Promise<StoredAttempt[]> {
  return page.evaluate(
    () =>
      new Promise<StoredAttempt[]>((resolve) => {
        const open = indexedDB.open("tnk");
        open.onerror = () => resolve([]);
        open.onsuccess = () => {
          const db = open.result;
          const all = db.transaction("attempts", "readonly").objectStore("attempts").getAll();
          all.onsuccess = () => {
            db.close();
            resolve((all.result as StoredAttempt[]).filter((r) => r.kind === "watch-gym"));
          };
          all.onerror = () => {
            db.close();
            resolve([]);
          };
        };
      }),
  );
}

/** Presses Tab until `target` has focus; fails after `max` presses. */
async function tabTo(page: Page, target: Locator, max = 60) {
  for (let i = 0; i < max; i += 1) {
    if (await target.evaluate((el) => el === document.activeElement)) return;
    await page.keyboard.press("Tab");
  }
  throw new Error("Tab never reached the target");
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

  test("the clip's text alternative names only the events inside the mission window (08-13)", async ({
    page,
  }) => {
    await open(page);
    // The published scene has 9 passes and 1 shot; the window 8.5 to 18.97 s holds 4 passes and the shot.
    const desc = page.locator('[data-clip-stage="ready"] svg desc');
    await expect(desc).toHaveText(/^7 players, 1 ball, 4 passes, 1 shot./);
    await expect(desc).not.toContainText("9 passes");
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
    // After the reveal the one primary is "Next clip" (item 7), never "Check answer" again.
    await expect(page.locator("[data-primary]")).toHaveCount(1);
    await expect(page.locator("[data-primary]")).toHaveText("Next clip");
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
    // Paused, so axe reads a still clip.
    await page.getByRole("button", { name: "Pause sequence" }).click();
    // The answer is the row "right of centre" (row 2) in City's frame (attack plus-x).
    await tapPanel(page, cellCentre({ col: 1, row: 2 }, "plus-x"));
    await expect(page.locator(PANEL)).toHaveAttribute("data-answer-state", "placed");
    await expect(page.locator(`${PANEL} [data-part="picked-cell"]`)).toHaveCount(1);
    await expectNoAxeViolations(page, "fx-wg-zone with a cell picked");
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

  test("fx-wg-player by pointer: the frozen frame, a tap on Mendy, Correct, and the reveal trace on the clip", async ({
    page,
  }) => {
    await open(page, PLAYER);
    await expect(page.locator(PANEL)).toHaveAttribute("data-answer-kind", "pick-player");
    await expect(page.locator(`${PANEL} [data-part="frozen-chip"]`)).toHaveText("Frozen at 18.0 s");
    await expect(page.locator("[data-frozen-label]")).toHaveText("Positions at their last touch");
    // Seven City players have touched the ball by 18 s; Sané stands where he passed to Mendy.
    await expect(page.locator(`${PANEL} [data-frozen-entity]`)).toHaveCount(7);
    await play(page);
    await tapPanel(page, MENDY);
    await expect(page.locator(PANEL)).toHaveAttribute("data-answer-state", "placed");
    await expect(
      page.locator(`${PANEL} [data-glyph="answer-yours"][data-variant="placed"]`),
    ).toHaveCount(1);
    await page.locator("[data-primary]").click();
    const reveal = page.locator("[data-reveal]");
    await expect(reveal).toHaveAttribute("data-reveal", "correct");
    await expect(reveal.locator("[data-reveal-detail]")).toHaveText(
      "The answer is Benjamin Mendy.",
    );
    // The clock moves to the question moment and the key event (Mendy's pass) is traced.
    await expect(page.locator(READOUT)).toHaveText("18.0 s / 19.0 s");
    await expect(page.locator('[data-reveal-trace="ev-185704192"] [data-ink-trace]')).toHaveCount(
      1,
    );
    await expect(
      page.locator(`${PANEL} [data-player-board] [data-glyph="answer-key"]`),
    ).toHaveCount(1);
    await expectNoAxeViolations(page, "fx-wg-player after the reveal");
    await expect.poll(async () => (await watchGymAttempts(page)).length).toBe(1);
    const [row] = await watchGymAttempts(page);
    expect(row).toMatchObject({
      correct: true,
      choiceId: "mendy",
      payload: { clipId: "fx-wg-player" },
    });
  });

  test("fx-wg-player with the keyboard only: Play, the Text version, the player list, Check answer", async ({
    page,
  }) => {
    await open(page, PLAYER);
    await tabTo(page, page.getByRole("button", { name: "Play sequence" }));
    await page.keyboard.press("Enter");
    await expect(page.locator(PANEL)).toHaveAttribute("data-panel-open", "true");
    await tabTo(page, page.getByRole("switch", { name: "Text version" }));
    await page.keyboard.press("Space");
    await expect(page.locator(PANEL)).toHaveAttribute("data-text-version", "true");
    const radios = page.locator(`${PANEL} [data-text-answer="pick-player"]`).getByRole("radio");
    await expect(radios).toHaveCount(7);
    await expect(radios.nth(6)).toHaveText("Manchester City, Benjamin Mendy");
    await tabTo(page, radios.first());
    for (let i = 0; i < 6; i += 1) await page.keyboard.press("ArrowDown");
    await expect(radios.nth(6)).toHaveAttribute("aria-checked", "true");
    await tabTo(page, page.getByRole("button", { name: "Check answer", exact: true }));
    await page.keyboard.press("Enter");
    const reveal = page.locator("[data-reveal]");
    await expect(reveal).toHaveAttribute("data-reveal", "correct");
    await expect(reveal).toBeFocused();
    await expect(reveal.locator("[data-reveal-detail]")).toHaveText(
      "The answer is Benjamin Mendy.",
    );
  });

  test("Show the answer on fx-wg-tap: Here is the answer, and a shown attempt with no tap", async ({
    page,
  }) => {
    await open(page);
    // Not before Play: the panel is inert and has no answer actions.
    await expect(page.locator("[data-show-answer]")).toHaveCount(0);
    await play(page);
    await page.getByRole("button", { name: "Show the answer" }).click();
    const reveal = page.locator("[data-reveal]");
    await expect(reveal).toHaveAttribute("data-reveal", "shown");
    await expect(reveal.locator("[data-reveal-verdict]")).toHaveText("Here is the answer.");
    await expect(reveal.locator("[data-reveal-detail]")).toHaveCount(0);
    await expect(reveal).toBeFocused();
    await expect(page.locator(`${PANEL} [data-tap-board] [data-glyph="answer-key"]`)).toHaveCount(
      1,
    );
    await expect(page.locator(`${PANEL} [data-tap-board] [data-glyph="answer-yours"]`)).toHaveCount(
      0,
    );
    // The shot is the key event: the clock rests on it.
    await expect(page.locator('[data-reveal-trace="ev-185704194"]')).toHaveCount(1);
    await expect.poll(async () => (await watchGymAttempts(page)).length).toBe(1);
    const [row] = await watchGymAttempts(page);
    expect(row).toMatchObject({ correct: false, payload: { clipId: "fx-wg-tap" } });
    expect(row?.choiceId).toBeUndefined();
    expect(row?.payload.tap).toBeUndefined();
    expect(row?.payload.errorM).toBeUndefined();
  });

  test("the 400 px panel at 1440 keeps the frozen-frame chip and the answer glyphs inside its SVG", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await open(page, PLAYER);
    await play(page);
    await tapPanel(page, MENDY);
    await page.locator("[data-primary]").click();
    await expect(page.locator("[data-reveal]")).toBeVisible();
    const outside = await page.evaluate(() => {
      const board = document.querySelector(
        "[data-pitch-panel] [data-player-board] svg:has([data-frozen-chip])",
      );
      if (!board) return ["no board"];
      const box = board.getBoundingClientRect();
      const marks = board.querySelectorAll(
        '[data-frozen-chip], [data-glyph="answer-yours"], [data-glyph="answer-key"]',
      );
      const out: string[] = [];
      for (const m of marks) {
        const r = m.getBoundingClientRect();
        const inside =
          r.left >= box.left - 0.5 &&
          r.right <= box.right + 0.5 &&
          r.top >= box.top - 0.5 &&
          r.bottom <= box.bottom + 0.5;
        if (!inside) out.push(m.getAttribute("data-glyph") ?? "frozen chip");
      }
      return marks.length >= 3 ? out : [`only ${marks.length} marks`];
    });
    expect(outside).toEqual([]);
  });

  test("after each reveal: Next clip opens the next unplayed clip, and the last one leads Back to Watch Gym", async ({
    page,
  }) => {
    // The fixtures build lists six Level 1 missions (08-23, 08-25): shot-spot, then scorer (it ends the
    // second chapter), then the fixtures player, tap, zone (they sort by id), then the real flank
    // mission. Start at tap; each Next clip is the first clip in that order not played yet:
    // shot-spot, scorer, player, zone, flank.
    const order = [
      "wg1-city-liverpool-shot-spot",
      "wg1-city-liverpool-scorer",
      "fx-wg-player",
      "fx-wg-tap",
      "fx-wg-zone",
      "wg1-city-liverpool-flank",
    ];
    const walked = [order[3], order[0], order[1], order[2], order[4], order[5]];
    await open(page, `/watch-gym/${order[3]}`);
    for (const [i, id] of walked.entries()) {
      await expect(page).toHaveURL(new RegExp(`/watch-gym/${id}$`));
      await expect(page.locator('[data-clip-stage="ready"]')).toBeVisible();
      await expect(page.locator("[data-reveal]")).toHaveCount(0);
      await play(page);
      await page.getByRole("button", { name: "Show the answer" }).click();
      await expect(page.locator("[data-reveal]")).toBeFocused();
      const primary = page.locator("[data-primary]");
      await expect(primary, "one primary after the reveal").toHaveCount(1);
      await expect(page.getByRole("button", { name: "Watch it again" })).toBeVisible();
      if (i < walked.length - 1) {
        // Not the clip in order after this one: the first clip not played yet.
        const next = walked[i + 1];
        await expect(primary).toHaveText("Next clip");
        await expect(primary).toHaveAttribute("data-next-clip", next ?? "");
        await expect(page.getByRole("link", { name: "That’s enough" })).toHaveAttribute(
          "href",
          "/watch-gym",
        );
        await expect(page.locator("[data-every-clip-played]")).toHaveCount(0);
        await primary.click();
      } else {
        await expect(primary).toHaveText("Back to Watch Gym");
        await expect(page.locator("[data-every-clip-played]")).toHaveText(
          "You’ve played every Level 1 clip. Play any of them again from the list.",
        );
        await expect(page.getByRole("link", { name: "That’s enough" })).toHaveCount(0);
      }
    }
  });

  test("Watch it again replays the window from its start and lifts the reveal trace", async ({
    page,
  }) => {
    await open(page);
    await play(page);
    await tapPanel(page, SPOT);
    await page.locator("[data-primary]").click();
    const readout = page.locator(READOUT);
    await expect(readout).toHaveText("18.4 s / 19.0 s");
    await expect(page.locator("[data-reveal-trace]")).toHaveCount(1);
    await page.getByRole("button", { name: "Watch it again" }).click();
    await expect(page.locator("[data-reveal-trace]")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Pause sequence" })).toBeVisible();
    await expect(readout).toHaveText("19.0 s / 19.0 s", { timeout: 20_000 });
    // The reveal stays: the answer is not asked again.
    await expect(page.locator("[data-reveal]")).toHaveAttribute("data-reveal", "correct");
  });

  test("inside a lesson step, a later frame change does not pull focus back to the reveal", async ({
    page,
  }) => {
    await page.goto("/learn/fx-pitch-tools?step=do-watch-a-clip");
    await expect(page.locator('[data-clip-stage="ready"]')).toBeVisible();
    await play(page);
    await page.getByRole("button", { name: "Show the answer" }).click();
    await expect(page.locator("[data-reveal]")).toBeFocused();
    // The frame re-renders when Focus mode flips; the switch keeps focus (WR-02).
    const focusMode = page.getByRole("switch", { name: "Focus mode" });
    await focusMode.click();
    await page.waitForTimeout(400);
    await expect(focusMode).toBeFocused();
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
