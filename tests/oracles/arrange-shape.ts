// Oracle for `arrange-shape`. It reads the quiz item from content/lesson-manifest.json and answers it
// correctly with the same match.ts, grade.ts and cells.ts the component imports, so the two cannot
// drift apart (T-06-26). Pointer, main version: drag every disc to its spot (the minimum-total-distance
// pairing of start positions to targets) with the mouse through the pitch's own canonical-root matrix,
// then press "Check shape". Text version (pointer or keyboard): choose, for each player, the grid cell
// that holds the spot it is paired with, then press "Check shape". The keyboard driver has no click:
// it only uses Tab, arrows, Enter and typed keys (T-05-41). assertDone checks the graded result on
// screen, not only that a panel exists (WR-12).
import { expect, type Locator, type Page } from "@playwright/test";
import {
  attackOf,
  countLine,
  gradeShape,
  gradeShapeCells,
  positionsOf,
  TEXT_VERSION_NOTE,
} from "../../src/interactions/arrange-shape/grade.ts";
import { minSumAssignment } from "../../src/interactions/arrange-shape/match.ts";
import type { ArrangeShapeProps } from "../../src/interactions/schemas.ts";
import {
  CELL_COLUMNS,
  CELL_ROWS,
  type Cell,
  cellName,
  cellOf,
} from "../../src/interactions/tap-pitch/cells.ts";
import type { ArrangeShapeItem } from "../../src/schemas/lesson.ts";
import { QUIZ_CORRECT } from "../../src/ui/lesson/QuizOption.tsx";
import type { KeyboardDriver, PointerDriver } from "../walker/drivers.ts";
import { readManifest } from "../walker/manifest.ts";
import { pickWithKeyboard } from "./tap-pitch.ts";

const SLOT = '[data-interaction="arrange-shape"]';
const ROOT = `${SLOT} [data-arrange-shape]`;
const CHECK = "Check shape";

/** The item of the manifest's quiz entry; one id may not name two different items. */
function itemOf(props: ArrangeShapeProps): ArrangeShapeItem {
  const found = readManifest()
    .lessons.flatMap((lesson) => lesson.quiz)
    .filter((q) => q.id === props.itemId && q.type === "arrange-shape");
  const first = found[0];
  if (!first || !("item" in first)) {
    throw new Error(`arrange-shape: no arrange-shape quiz item “${props.itemId}” in the manifest`);
  }
  if (new Set(found.map((q) => JSON.stringify("item" in q ? q.item : null))).size > 1) {
    throw new Error(`arrange-shape: quiz item id “${props.itemId}” names different items`);
  }
  return first.item as ArrangeShapeItem;
}

/** The spot each player is paired with, in player order, for the start positions. */
function pairedTargets(item: ArrangeShapeItem) {
  const starts = item.players.map((p) => ({ x: p.x, y: p.y }));
  const targets = item.targets.map((t) => ({ x: t.x, y: t.y }));
  return minSumAssignment(starts, targets).map((spot) => targets[spot] ?? { x: 0, y: 0 });
}

async function completeText(
  d: PointerDriver | KeyboardDriver,
  item: ArrangeShapeItem,
  root: Locator,
): Promise<void> {
  const attack = attackOf(item);
  const spots = pairedTargets(item);
  const cells = new Map<string, Cell>(
    item.players.map((p, i) => [p.id, cellOf(spots[i] ?? { x: p.x, y: p.y }, attack)]),
  );
  // The cells the oracle picks must grade correct with the shared text-version function.
  const check = gradeShapeCells(item, Object.fromEntries(cells));
  if (!check.correct) {
    throw new Error(`arrange-shape: the chosen cells do not grade correct for “${item.id}”`);
  }
  for (const player of item.players) {
    const cell = cells.get(player.id) as Cell;
    const trigger = root.getByRole("combobox", { name: `${player.label}, grid cell`, exact: true });
    if (d.kind === "pointer") {
      await trigger.click();
      await trigger
        .page()
        .getByRole("option", { name: cellName(cell), exact: true })
        .click();
    } else {
      await pickWithKeyboard(d, trigger, cellName(cell), CELL_COLUMNS.length * CELL_ROWS.length);
    }
  }
  const button = root.getByRole("button", { name: CHECK, exact: true });
  if (d.kind === "pointer") {
    await button.click();
    return;
  }
  await d.tabTo(button);
  await d.press("Enter");
}

export async function complete(
  d: PointerDriver | KeyboardDriver,
  props: ArrangeShapeProps,
): Promise<void> {
  const item = itemOf(props);
  const reader = d.kind === "pointer" ? d.page : d.read;
  const root = reader.locator(ROOT);
  // The lazy chunk may still be loading.
  await root.waitFor();
  if ((await root.getAttribute("data-version")) === "text") {
    await completeText(d, item, root);
    return;
  }
  if (d.kind !== "pointer") {
    throw new Error("arrange-shape: the keyboard pass runs on the text version (?fallback=1)");
  }
  const spots = pairedTargets(item);
  await root.locator("[data-shape-board]").scrollIntoViewIfNeeded();
  for (const [i, player] of item.players.entries()) {
    const spot = spots[i];
    if (!spot) continue;
    const hit = d.page.locator(`${SLOT} [data-draggable][data-entity="${player.id}"] [data-hit]`);
    const from = await hit.boundingBox();
    if (!from) throw new Error(`arrange-shape: no box for the hit circle of “${player.label}”`);
    // Canonical metres to client pixels through the pitch's own transform (either orientation).
    const goal = await d.page.evaluate(({ x, y }) => {
      const g = document.querySelector<SVGGElement>(
        '[data-interaction="arrange-shape"] [data-canonical-root]',
      );
      const m = g?.getScreenCTM();
      if (!g || !m) return null;
      const p = new DOMPoint(x, y).matrixTransform(m);
      return { x: p.x, y: p.y };
    }, spot);
    if (!goal) throw new Error("arrange-shape: the pitch has no canonical root");
    const sx = from.x + from.width / 2;
    const sy = from.y + from.height / 2;
    await d.page.mouse.move(sx, sy);
    await d.page.mouse.down();
    await d.page.mouse.move(sx + 4, sy + 4, { steps: 3 });
    await d.page.mouse.move(goal.x, goal.y, { steps: 12 });
    await d.page.mouse.up();
  }
  await expect(root, "arrange-shape: the discs moved").toHaveAttribute(
    "data-answer-state",
    "moved",
  );
  await root.getByRole("button", { name: CHECK, exact: true }).click();
}

interface Driver {
  answerState: string;
  positions: Record<string, { x: number; y: number }>;
}

export async function assertDone(page: Page, props: ArrangeShapeProps): Promise<void> {
  const item = itemOf(props);
  const root = page.locator(ROOT);
  await expect(root, "arrange-shape: the shape was checked").toHaveAttribute(
    "data-answer-state",
    "checked",
  );
  const panel = root.locator("[data-shape-feedback]");
  await expect(panel, "arrange-shape: feedback panel").toBeVisible();
  await expect(panel, "arrange-shape: focus on the feedback panel").toBeFocused();
  await expect(
    root.getByRole("button", { name: CHECK, exact: true }),
    "arrange-shape: Check shape removed",
  ).toHaveCount(0);
  // The oracle answered correctly, so the component must grade it correct, in words.
  await expect(
    panel.locator("[data-quiz-feedback]"),
    "arrange-shape: the verdict is Correct",
  ).toHaveText(QUIZ_CORRECT);
  await expect(
    root.locator("[data-interaction-readout]"),
    "arrange-shape: the readout says the shape is correct",
  ).toHaveText(new RegExp(`^${QUIZ_CORRECT}[.]`));

  const driver = JSON.parse(
    (await root.getAttribute("data-arrange-shape")) ?? "null",
  ) as Driver | null;
  if (!driver) throw new Error("arrange-shape: the root holds no driver value");
  const text = (await root.getAttribute("data-version")) === "text";
  const by = driver.positions;
  const attack = attackOf(item);
  const result = text
    ? gradeShapeCells(
        item,
        Object.fromEntries(item.players.map((p) => [p.id, cellOf(by[p.id] ?? p, attack)])),
      )
    : gradeShape(item, by);
  expect(positionsOf(item, by).length, "arrange-shape: a position for every player").toBe(
    item.players.length,
  );
  expect(result.correct, "arrange-shape: the recorded shape grades correct").toBe(true);
  await expect(
    root.locator("[data-shape-count]"),
    "arrange-shape: the count words are the shared ones",
  ).toHaveText(countLine(result));
  // Only the text version says that a grid cell counts if the spot is inside it.
  const note = root.locator("[data-shape-note]");
  if (text) {
    await expect(note, "arrange-shape: the text version says how it counts").toHaveText(
      TEXT_VERSION_NOTE,
    );
  } else {
    await expect(note, "arrange-shape: the main version has no text-version note").toHaveCount(0);
  }
}
