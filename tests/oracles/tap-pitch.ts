// Oracle for `tap-pitch`. It reads the quiz item from content/lesson-manifest.json and answers it
// correctly with the same grade.ts and cells.ts the component imports, so the two cannot drift
// apart (T-06-26). Pointer, main version: convert the answer point (or the zone centre) to client
// pixels through the pitch's own canonical-root matrix, click it, press "Check answer". Text version
// (pointer or keyboard): choose the grid cell, or the named zone, that gradeCell / gradeZone accept.
// The keyboard driver has no click: it only uses Tab, arrows, Enter and typed keys (T-05-41).
// assertDone checks the graded result on screen, not only that a panel exists (WR-12).
import { expect, type Locator, type Page } from "@playwright/test";
import type { TapPitchProps } from "../../src/interactions/schemas.ts";
import {
  allCells,
  CELL_COLUMNS,
  CELL_ROWS,
  type Cell,
  cellCentre,
  cellOf,
  sameCell,
} from "../../src/interactions/tap-pitch/cells.ts";
import {
  answerCentre,
  attackOf,
  describeGap,
  gradeCell,
  gradeTap,
  gradeZone,
} from "../../src/interactions/tap-pitch/grade.ts";
import type { TapPitchItem } from "../../src/schemas/lesson.ts";
import { QUIZ_CORRECT } from "../../src/ui/lesson/QuizOption.tsx";
import { type KeyboardDriver, type PointerDriver, press, pressAt } from "../walker/drivers.ts";
import { readManifest } from "../walker/manifest.ts";

const SLOT = '[data-interaction="tap-pitch"]';
const ROOT = `${SLOT} [data-tap-pitch]`;

/** The item of the manifest's quiz entry; one id may not name two different items. */
function itemOf(props: TapPitchProps): TapPitchItem {
  const found = readManifest()
    .lessons.flatMap((lesson) => lesson.quiz)
    .filter((q) => q.id === props.itemId && q.type === "tap-pitch");
  const first = found[0];
  if (!first || !("item" in first)) {
    throw new Error(`tap-pitch: no tap-pitch quiz item “${props.itemId}” in the manifest`);
  }
  if (new Set(found.map((q) => JSON.stringify("item" in q ? q.item : null))).size > 1) {
    throw new Error(`tap-pitch: quiz item id “${props.itemId}” names different items`);
  }
  return first.item as TapPitchItem;
}

/** The grid cell the text version should choose: the one holding the answer, else the nearest correct. */
function correctCell(item: TapPitchItem): Cell {
  const attack = attackOf(item);
  const centre = answerCentre(item);
  const home = cellOf(centre, attack);
  const accepted = allCells().filter((cell) => gradeCell(item, cell).correct);
  if (accepted.some((cell) => sameCell(cell, home))) return home;
  const near = (cell: Cell) => {
    const c = cellCentre(cell, attack);
    return Math.hypot(c.x - centre.x, c.y - centre.y);
  };
  const best = [...accepted].sort((a, b) => near(a) - near(b))[0];
  if (!best) throw new Error(`tap-pitch: no grid cell is correct for “${item.id}”`);
  return best;
}

/**
 * Chooses the option labelled `label` of a Base UI Select with the keyboard alone: open it, step
 * down until the highlighted option is that one (read from the popup, so no arrow count to drift),
 * press Enter and check the trigger shows it.
 */
export async function pickWithKeyboard(
  d: KeyboardDriver,
  trigger: Locator,
  label: string,
  max: number,
) {
  // A list still closing from the previous pick keeps its highlighted option in the DOM, and the
  // `.first()` mark below would read that stale list (08-29 deferred item; more frequent once the
  // Section type made the lists taller). Open this one only when no list is open.
  await expect(d.read.getByRole("listbox"), "tap-pitch: no list is still open").toHaveCount(0);
  await d.tabTo(trigger);
  await d.press("Enter");
  await d.read.getByRole("option").first().waitFor();
  const highlighted = d.read.locator('[role="option"][data-highlighted]').first();
  // The popup marks its first option a moment after it opens, and moves the mark a moment after an
  // arrow key. Stepping on a stale or missing mark would skip an option, so the mark is read again
  // until it exists and, after a step, until it has moved (06-13).
  const read = async () =>
    ((await highlighted.textContent({ timeout: 500 }).catch(() => null)) ?? "").trim();
  let current = "";
  for (let i = 0; i < 40 && current === ""; i += 1) current = await read();
  for (let step = 0; step <= max && current !== label; step += 1) {
    const before = current;
    await d.press("ArrowDown");
    for (let i = 0; i < 40 && (current === before || current === ""); i += 1) {
      current = await read();
    }
  }
  await d.press("Enter");
  // The close is awaited first: asserting the trigger text while the popup is still unmounting raced
  // the list under load (08.1 carried item; own-clip and review-pitch keyboard-Select flakes).
  await expect(d.read.getByRole("listbox"), "tap-pitch: the list closed").toHaveCount(0);
  await expect(trigger, `tap-pitch: the list shows “${label}”`).toHaveText(label);
}

async function completeText(
  d: PointerDriver | KeyboardDriver,
  item: TapPitchItem,
  root: Locator,
): Promise<void> {
  const check = root.getByRole("button", { name: "Check answer", exact: true });
  if (item.zones) {
    const index = item.zones.findIndex((z) => gradeZone(item, z.id)?.correct);
    if (index < 0) throw new Error(`tap-pitch: no named zone is correct for “${item.id}”`);
    const radios = root.getByRole("radio");
    if (d.kind === "pointer") {
      await press(d, radios.nth(index));
      await press(d, check);
      return;
    }
    await d.tabTo(radios.first());
    if (index === 0) await d.press("Space");
    for (let i = 0; i < index; i += 1) await d.press("ArrowDown");
    await expect(radios.nth(index), "tap-pitch: the zone is chosen").toHaveAttribute(
      "aria-checked",
      "true",
    );
    await d.tabTo(check);
    await d.press("Enter");
    return;
  }
  const cell = correctCell(item);
  const area = root.getByRole("combobox", { name: "Area along the pitch", exact: true });
  const side = root.getByRole("combobox", { name: "Side", exact: true });
  if (d.kind === "pointer") {
    for (const [trigger, index] of [
      [area, cell.col],
      [side, cell.row],
    ] as const) {
      await press(d, trigger);
      await press(d, trigger.page().getByRole("option").nth(index));
    }
    await press(d, check);
    return;
  }
  await pickWithKeyboard(d, area, CELL_COLUMNS[cell.col] ?? "", CELL_COLUMNS.length);
  await pickWithKeyboard(d, side, CELL_ROWS[cell.row] ?? "", CELL_ROWS.length);
  await d.tabTo(check);
  await d.press("Enter");
}

export async function complete(
  d: PointerDriver | KeyboardDriver,
  props: TapPitchProps,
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
    throw new Error("tap-pitch: the keyboard pass runs on the text version (?fallback=1)");
  }
  const at = answerCentre(item);
  await root.locator("[data-tap-board]").scrollIntoViewIfNeeded();
  // Canonical metres to client pixels through the pitch's own transform (either orientation).
  const client = await d.page.evaluate(({ x, y }) => {
    const g = document.querySelector<SVGGElement>(
      '[data-interaction="tap-pitch"] [data-canonical-root]',
    );
    const m = g?.getScreenCTM();
    if (!g || !m) return null;
    const p = new DOMPoint(x, y).matrixTransform(m);
    return { x: p.x, y: p.y };
  }, at);
  if (!client) throw new Error("tap-pitch: the pitch has no canonical root");
  await pressAt(d, client.x, client.y);
  await expect(
    root.locator("[data-tap-readout]"),
    "tap-pitch: the tap placed your answer",
  ).toContainText("Your answer:");
  await press(d, root.getByRole("button", { name: "Check answer", exact: true }));
}

interface Driver {
  answerState: string;
  tap: { x: number; y: number } | null;
}

export async function assertDone(page: Page, props: TapPitchProps): Promise<void> {
  const item = itemOf(props);
  const root = page.locator(ROOT);
  await expect(root, "tap-pitch: the answer was checked").toHaveAttribute(
    "data-answer-state",
    "checked",
  );
  const panel = root.locator("[data-tap-feedback]");
  await expect(panel, "tap-pitch: feedback panel").toBeVisible();
  await expect(panel, "tap-pitch: focus on the feedback panel").toBeFocused();
  await expect(
    root.getByRole("button", { name: "Check answer", exact: true }),
    "tap-pitch: Check answer removed",
  ).toHaveCount(0);
  // The oracle answered correctly, so the component must grade it correct, in words.
  await expect(
    panel.locator("[data-quiz-feedback]"),
    "tap-pitch: the verdict is Correct",
  ).toHaveText(QUIZ_CORRECT);
  await expect(
    root.locator("[data-interaction-readout]"),
    "tap-pitch: the readout says the answer is correct",
  ).toHaveText(new RegExp(`^${QUIZ_CORRECT}[.]`));

  const driver = JSON.parse((await root.getAttribute("data-tap-pitch")) ?? "null") as Driver | null;
  if (!driver?.tap) throw new Error("tap-pitch: the driver value holds no tap after checking");
  const text = (await root.getAttribute("data-version")) === "text";
  const result = text
    ? item.zones
      ? null
      : gradeCell(item, cellOf(driver.tap, attackOf(item)))
    : gradeTap(item, driver.tap);
  if (result) {
    expect(result.correct, "tap-pitch: the recorded answer grades correct").toBe(true);
    await expect(
      root.locator("[data-tap-gap]"),
      "tap-pitch: the gap words are the shared ones",
    ).toHaveText(describeGap(result, item));
  }
  if (!text) {
    // The click path: the tap landed where the oracle clicked (a pixel is about 0.3 m at 375 px).
    const at = answerCentre(item);
    expect(
      Math.hypot(driver.tap.x - at.x, driver.tap.y - at.y),
      "tap-pitch: the click landed on the answer",
    ).toBeLessThan(1.5);
  }
}
