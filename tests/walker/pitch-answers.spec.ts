// arrange-shape beyond the oracle (06-09): what the walker's pointer pass and the text-version
// keyboard pass cannot reach. Tap then tap with no drag (WCAG 2.5.7), the disc handles by keyboard,
// "Check shape" before any move, and the numbered callouts never overlapping a disc, an answer glyph
// or another balloon at 375, 768 and 1440. Runs on the fixtures build on port 4174 only (never
// 5173), against the fx-pitch-answers lesson.
import { expect, type Page, test } from "@playwright/test";
import { placedLine, selectedLine } from "../../src/interactions/arrange-shape/ArrangeShape.tsx";
import { minSumAssignment } from "../../src/interactions/arrange-shape/match.ts";
import { cellName, cellOf } from "../../src/interactions/tap-pitch/cells.ts";
import type { ArrangeShapeItem } from "../../src/schemas/lesson.ts";
import { readManifest } from "./manifest.ts";
import { expectNoAxeViolations, KEYBOARD_VIEWPORTS } from "./passes.ts";

const LINE = "/learn/fx-pitch-answers?step=touch-the-line";
const ROOT = '[data-interaction="arrange-shape"] [data-arrange-shape]';
const BOARD = `${ROOT} [data-shape-board]`;

function itemOf(id: string): ArrangeShapeItem {
  for (const lesson of readManifest().lessons) {
    for (const q of lesson.quiz) {
      if (q.id === id && q.type === "arrange-shape" && "item" in q)
        return q.item as ArrangeShapeItem;
    }
  }
  throw new Error(`no arrange-shape item “${id}” in the manifest`);
}

interface Driver {
  answerState: string;
  positions: Record<string, { x: number; y: number }>;
}

async function driver(page: Page): Promise<Driver> {
  const text = await page.locator(ROOT).getAttribute("data-arrange-shape");
  return JSON.parse(text ?? "null") as Driver;
}

/** Canonical metres to client pixels through the pitch's own transform (either orientation). */
async function toClient(page: Page, p: { x: number; y: number }) {
  const client = await page.evaluate(({ x, y }) => {
    const g = document.querySelector<SVGGElement>(
      '[data-interaction="arrange-shape"] [data-canonical-root]',
    );
    const m = g?.getScreenCTM();
    if (!g || !m) return null;
    const q = new DOMPoint(x, y).matrixTransform(m);
    return { x: q.x, y: q.y };
  }, p);
  if (!client) throw new Error("the pitch has no canonical root");
  return client;
}

async function tapDisc(page: Page, id: string) {
  const hit = page.locator(`${BOARD} [data-draggable][data-entity="${id}"] [data-hit]`);
  const box = await hit.boundingBox();
  if (!box) throw new Error(`no box for the hit circle of “${id}”`);
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
}

async function tapPitch(page: Page, p: { x: number; y: number }) {
  const at = await toClient(page, p);
  await page.mouse.click(at.x, at.y);
}

/** Selects every disc and places it with taps only (no pointer drag anywhere). */
async function placeByTaps(page: Page, item: ArrangeShapeItem, spots: { x: number; y: number }[]) {
  const readout = page.locator(`${ROOT} [data-shape-readout]`);
  for (const [i, player] of item.players.entries()) {
    const spot = spots[i];
    if (!spot) continue;
    await tapDisc(page, player.id);
    await expect(readout).toHaveText(selectedLine(player.label));
    await tapPitch(page, spot);
    await expect(readout).toHaveText(
      placedLine(player.label, cellName(cellOf(spot, item.attack ?? "plus-x"))),
    );
  }
}

/** Where each player stands for the shape to be right: its pair in the minimum-total assignment. */
function rightSpots(item: ArrangeShapeItem) {
  const starts = item.players.map((p) => ({ x: p.x, y: p.y }));
  const targets = item.targets.map((t) => ({ x: t.x, y: t.y }));
  return minSumAssignment(starts, targets).map((spot) => targets[spot] ?? { x: 0, y: 0 });
}

test.describe("arrange-shape tap then tap", () => {
  for (const viewport of [KEYBOARD_VIEWPORTS[0], KEYBOARD_VIEWPORTS[2]]) {
    test(`completes the shape with taps only at ${viewport.width} px`, async ({ page }) => {
      const item = itemOf("q-arrange-line");
      await page.setViewportSize(viewport);
      await page.goto(LINE);
      const root = page.locator(ROOT);
      await root.waitFor();
      await root.locator("[data-shape-board]").scrollIntoViewIfNeeded();
      await placeByTaps(page, item, rightSpots(item));
      expect((await driver(page)).answerState).toBe("moved");
      await root.getByRole("button", { name: "Check shape", exact: true }).click();
      await expect(root).toHaveAttribute("data-answer-state", "checked");
      await expect(root.locator("[data-quiz-feedback]")).toHaveText("Correct");
      await expect(root.locator("[data-shape-count]")).toHaveText(
        "4 of 4 players within 4 m of a spot.",
      );
      // A correct shape has no gap line and no callout, and the selection ring is gone.
      await expect(page.locator(`${BOARD} [data-glyph="gap"]`)).toHaveCount(0);
      await expect(page.locator(`${BOARD} [data-glyph="callout"]`)).toHaveCount(0);
      await expect(page.locator(`${BOARD} [data-glyph="highlight"]`)).toHaveCount(0);
      await expect(root.locator("[data-callouts]")).toHaveCount(0);
      await expectNoAxeViolations(page, `arrange-shape checked by taps at ${viewport.width}`);
    });
  }

  test("a second tap on the picked-up disc puts it down, and the ring never sits beside an answer ring", async ({
    page,
  }) => {
    const item = itemOf("q-arrange-line");
    await page.goto(LINE);
    const root = page.locator(ROOT);
    await root.waitFor();
    await root.locator("[data-shape-board]").scrollIntoViewIfNeeded();
    const first = item.players[0];
    if (!first) throw new Error("the item has no players");
    await tapDisc(page, first.id);
    await expect(page.locator(`${BOARD} [data-glyph="highlight"]`)).toHaveCount(1);
    await expect(page.locator(`${BOARD} [data-glyph="answer-yours"]`)).toHaveCount(0);
    await tapDisc(page, first.id);
    await expect(root.locator("[data-shape-readout]")).toHaveText(
      `Number ${first.label} deselected.`,
    );
    await expect(page.locator(`${BOARD} [data-glyph="highlight"]`)).toHaveCount(0);
    // With nothing picked up, a tap on the pitch moves nothing.
    const before = await driver(page);
    await tapPitch(page, { x: 20, y: 20 });
    expect(await driver(page)).toEqual(before);
    expect(before.answerState).toBe("start");
    await expectNoAxeViolations(page, "arrange-shape with a disc picked up");
  });
});

test.describe("arrange-shape by keyboard (main version)", () => {
  test("each disc is a focusable handle: arrows move 1 m, Shift+arrow 5 m, the move is read out", async ({
    page,
  }) => {
    const item = itemOf("q-arrange-line");
    await page.goto(LINE);
    const root = page.locator(ROOT);
    await root.waitFor();
    const lb = item.players.find((p) => p.id === "lb");
    if (!lb) throw new Error("the item has no lb player");
    const handles = page.locator(`${BOARD} [data-draggable]`);
    await expect(handles, "one handle per player").toHaveCount(item.players.length);
    const handle = page.locator(`${BOARD} [data-draggable][data-entity="lb"]`);
    await handle.focus();
    await expect(handle).toHaveAttribute(
      "aria-label",
      `Team A, number ${lb.label}, x ${lb.x.toFixed(1)} metres, y ${lb.y.toFixed(1)} metres`,
    );
    await page.keyboard.press("ArrowRight");
    await expect(handle).toHaveAttribute(
      "aria-label",
      new RegExp(`x ${(lb.x + 1).toFixed(1)} metres, y ${lb.y.toFixed(1)} metres`),
    );
    await page.keyboard.press("Shift+ArrowDown");
    await expect(handle).toHaveAttribute(
      "aria-label",
      new RegExp(`x ${(lb.x + 1).toFixed(1)} metres, y ${(lb.y + 5).toFixed(1)} metres`),
    );
    // The run of arrows is read out once, after it settles.
    await expect(root.locator("[data-shape-readout]")).toHaveText(
      placedLine(lb.label, cellName(cellOf({ x: lb.x + 1, y: lb.y + 5 }, "plus-x"))),
    );
    expect((await driver(page)).positions.lb).toEqual({ x: lb.x + 1, y: lb.y + 5 });
    await expectNoAxeViolations(page, "arrange-shape handle focused");
  });

  test("Check shape before any move is allowed and says how many players are off", async ({
    page,
  }) => {
    await page.goto(LINE);
    const root = page.locator(ROOT);
    await root.waitFor();
    await expect(root).toHaveAttribute("data-answer-state", "start");
    await root.getByRole("button", { name: "Check shape", exact: true }).click();
    await expect(root.locator("[data-quiz-feedback]")).toHaveText("Not quite — here is the answer");
    await expect(root.locator("[data-shape-count]")).toHaveText(
      "0 of 4 players within 4 m of a spot.",
    );
    await expect(root.locator("[data-shape-feedback]")).toBeFocused();
    // Four players are off: three callouts, the three largest gaps, as an ordered list of words.
    await expect(root.locator("[data-callout-item]")).toHaveCount(3);
    await expect(page.locator(`${BOARD} [data-glyph="gap"]`)).toHaveCount(4);
    await expect(page.locator(`${BOARD} [data-glyph="callout"]`)).toHaveCount(3);
    await expectNoAxeViolations(page, "arrange-shape checked before any move");
  });
});

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** The client boxes of what a balloon may not touch, and of the balloons and the list. */
async function boxes(page: Page) {
  return page.evaluate(() => {
    const board = document.querySelector('[data-interaction="arrange-shape"] [data-shape-board]');
    const box = (el: Element): Box => {
      const r = el.getBoundingClientRect();
      return { x: r.x, y: r.y, w: r.width, h: r.height };
    };
    const all = (selector: string) => Array.from(board?.querySelectorAll(selector) ?? []).map(box);
    const svg = board?.querySelector("svg[aria-labelledby]");
    return {
      balloons: all('[data-glyph="callout"] [data-part="balloon"]'),
      discs: all('[data-glyph="player-a"]'),
      glyphs: [...all('[data-glyph="answer-yours"]'), ...all('[data-glyph="answer-key"]')],
      pitch: svg ? box(svg) : null,
    };
  });
}

const intersects = (a: Box, b: Box) =>
  a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

test.describe("arrange-shape callouts", () => {
  for (const viewport of KEYBOARD_VIEWPORTS) {
    test(`never overlap a disc, an answer glyph or each other at ${viewport.width} px`, async ({
      page,
    }) => {
      const item = itemOf("q-arrange-line");
      await page.setViewportSize(viewport);
      await page.goto(LINE);
      const root = page.locator(ROOT);
      await root.waitFor();
      await root.locator("[data-shape-board]").scrollIntoViewIfNeeded();
      // Every player 9 to 14 m short of its spot: four players are off, so only three are numbered.
      const back = [10, 12, 9, 14];
      const spots = item.targets.map((t, i) => ({ x: t.x - (back[i] ?? 10), y: t.y }));
      await placeByTaps(page, item, spots);
      await root.getByRole("button", { name: "Check shape", exact: true }).click();
      await expect(root).toHaveAttribute("data-answer-state", "checked");
      await expect(root.locator("[data-quiz-feedback]")).toHaveText(
        "Not quite — here is the answer",
      );
      await expect(root.locator("[data-shape-count]")).toHaveText(
        "0 of 4 players within 4 m of a spot.",
      );

      // Exactly three balloons and three list items, the largest gaps first, numbers only on the pitch.
      const list = root.locator("[data-callouts] [data-callout-item]");
      await expect(list).toHaveCount(3);
      await expect(list).toHaveText([
        "Number 2: about 14 m from the spot.",
        "Number 5: about 12 m from the spot.",
        "Number 3: about 10 m from the spot.",
      ]);
      await expect(page.locator(`${BOARD} [data-glyph="callout"]`)).toHaveCount(3);
      await expect(page.locator(`${BOARD} [data-glyph="callout"] text`)).toHaveText([
        "1",
        "2",
        "3",
      ]);

      // Geometry in the browser: no balloon meets a disc, an answer glyph or another balloon.
      await page.mouse.move(0, 0);
      await page.evaluate(() =>
        Promise.all(document.getAnimations().map((a) => a.finished.catch(() => undefined))),
      );
      const found = await boxes(page);
      expect(found.balloons).toHaveLength(3);
      expect(found.discs).toHaveLength(4);
      expect(found.glyphs.length).toBeGreaterThanOrEqual(8);
      const pitch = found.pitch;
      for (const [i, balloon] of found.balloons.entries()) {
        for (const [j, disc] of found.discs.entries()) {
          expect(intersects(balloon, disc), `balloon ${i + 1} meets disc ${j + 1}`).toBe(false);
        }
        for (const [j, glyph] of found.glyphs.entries()) {
          expect(intersects(balloon, glyph), `balloon ${i + 1} meets answer glyph ${j + 1}`).toBe(
            false,
          );
        }
        for (const [j, other] of found.balloons.entries()) {
          if (j > i) {
            expect(intersects(balloon, other), `balloon ${i + 1} meets balloon ${j + 1}`).toBe(
              false,
            );
          }
        }
        if (pitch) {
          expect(balloon.x, `balloon ${i + 1} left of the pitch`).toBeGreaterThanOrEqual(
            pitch.x - 0.5,
          );
          expect(balloon.y, `balloon ${i + 1} above the pitch`).toBeGreaterThanOrEqual(
            pitch.y - 0.5,
          );
          expect(balloon.x + balloon.w, `balloon ${i + 1} right of the pitch`).toBeLessThanOrEqual(
            pitch.x + pitch.w + 0.5,
          );
          expect(balloon.y + balloon.h, `balloon ${i + 1} below the pitch`).toBeLessThanOrEqual(
            pitch.y + pitch.h + 0.5,
          );
        }
      }
      await expectNoAxeViolations(page, `arrange-shape callouts at ${viewport.width}`);
    });
  }
});

test.describe("the zone item's text version (08.1-15)", () => {
  const ZONES_TEXT = "/learn/fx-pitch-answers?step=touch-the-zones&fallback=1";

  async function pickZone(page: Page, row: string, label: string) {
    const trigger = page
      .locator(`[data-shape-row="${row}"]`)
      .getByRole("combobox", { name: "Zone", exact: true });
    await trigger.click();
    // The select popup never goes stable for the actionability check (anchored positioning
    // repaints every frame), so the honest pointer path is a real mouse click at the option's box.
    const option = page.getByRole("option", { name: label, exact: true });
    await option.waitFor();
    const box = await option.boundingBox();
    if (!box) throw new Error(`no box for the “${label}” option`);
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  }

  test("one wrong zone gives a not-within row, then all correct passes", async ({ page }) => {
    await page.goto(ZONES_TEXT);
    const root = page.locator(ROOT);
    await root.waitFor();
    // Every player in his zone but the goalkeeper, who wrongly joins the centre-backs.
    await pickZone(page, "gk", "Centre-back");
    await pickZone(page, "lcb", "Centre-back");
    await pickZone(page, "rcb", "Centre-back");
    await pickZone(page, "lb", "Full-back, left");
    await root.getByRole("button", { name: "Check shape", exact: true }).click();
    const panel = root.locator("[data-shape-feedback]");
    await expect(panel, "the zone feedback panel").toBeVisible();
    await expect(
      root.locator("[data-shape-count]"),
      "three of four players in their zone",
    ).toHaveText("3 of 4 players in their zone");
    await expect(
      panel.locator("[data-callout-item]").first(),
      "the wrong player is named as not within",
    ).toContainText("1");

    // The first check is the answer (D-41), so the all-correct pass starts fresh.
    await page.goto(ZONES_TEXT);
    await root.waitFor();
    await pickZone(page, "gk", "Goalkeeper");
    await pickZone(page, "lcb", "Centre-back");
    await pickZone(page, "rcb", "Centre-back");
    await pickZone(page, "lb", "Full-back, left");
    await root.getByRole("button", { name: "Check shape", exact: true }).click();
    await expect(panel.locator("[data-quiz-feedback]"), "the verdict is Correct").toHaveText(
      "Correct",
    );
    await expect(root.locator("[data-shape-count]")).toHaveText("4 of 4 players in their zone");
    await expectNoAxeViolations(page, "arrange-shape zone text version");
  });
});
