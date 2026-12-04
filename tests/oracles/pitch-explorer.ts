// Oracle for `pitch-explorer` (08-09): selects every marking.
// Pointer: tap each marking on the pitch at its probe point (model.probe, an unambiguous spot on the
// right-hand end), computed through the same view helpers the pitch uses, so a tap that misses its
// marking fails here. Keyboard: on the text version (?fallback=1) Tab to the checked radio and walk the
// list with the arrow keys down to the last marking and back up to the first; on the main version Tab
// to the "Marking" slider and press End, ArrowLeft down the list, then Home. Either way every marking
// has been selected once.
// assertDone: the root is done, and the readout shows exactly what the pure model says for the marking
// the explorer ends on: its name and each "{measure}: {value} m" line.
import { expect, type Locator, type Page } from "@playwright/test";
import {
  MARKING_IDS,
  MARKING_NAMES,
  type MarkingId,
  measureLine,
  probe,
  readout,
  STAGE,
} from "../../src/interactions/pitch-explorer/model.ts";
import type { PitchExplorerProps } from "../../src/interactions/schemas.ts";
import { canonicalToScreen, makeView, type Orientation } from "../../src/pitch/view.ts";
import { type KeyboardDriver, type PointerDriver, press } from "../walker/drivers.ts";

const SLOT = '[data-interaction="pitch-explorer"]';
const RUNOFF = 3;

function orderOf(props: PitchExplorerProps): readonly MarkingId[] {
  return props.markings ?? MARKING_IDS;
}

/** The marking the explorer shows right now, read from its own data attribute. */
export async function currentMarking(root: Locator): Promise<MarkingId> {
  const id = await root.getAttribute("data-marking");
  const found = MARKING_IDS.find((m) => m === id);
  if (!found) throw new Error(`pitch-explorer: data-marking is “${id}”`);
  return found;
}

/** Taps a marking on the pitch at its probe point, through the pitch's own view. */
export async function tapMarking(
  root: Locator,
  id: MarkingId,
  d: PointerDriver = { kind: "pointer", page: root.page() },
): Promise<void> {
  const board = root.locator("[data-pitch]");
  await board.scrollIntoViewIfNeeded();
  const box = await board.boundingBox();
  if (!box) throw new Error("pitch-explorer: the pitch has no box");
  const orientation: Orientation =
    (await root.getAttribute("data-orientation")) === "vertical" ? "vertical" : "horizontal";
  const view = makeView({
    length: STAGE.length,
    width: STAGE.width,
    runoff: RUNOFF,
    orientation,
    cssWidth: box.width,
  });
  const p = canonicalToScreen(view, probe(id));
  await press(d, board, { position: { x: p.x, y: p.y } });
  await expect(
    root,
    `pitch-explorer: a tap on the ${MARKING_NAMES[id]} selects it`,
  ).toHaveAttribute("data-marking", id);
}

export async function complete(
  d: PointerDriver | KeyboardDriver,
  props: PitchExplorerProps,
): Promise<void> {
  const reader = d.kind === "pointer" ? d.page : d.read;
  const root = reader.locator(`${SLOT} [data-pitch-explorer]`);
  await root.waitFor();
  const order = orderOf(props);
  if (d.kind === "pointer") {
    for (const id of order) await tapMarking(root, id, d);
    return;
  }
  const radios = root.getByRole("radio");
  if ((await radios.count()) > 0) {
    await d.tabTo(root.getByRole("radio", { checked: true }));
    const at = order.indexOf(await currentMarking(root));
    for (let i = at; i < order.length - 1; i += 1) await d.press("ArrowDown");
    for (let i = order.length - 1; i > 0; i -= 1) await d.press("ArrowUp");
    return;
  }
  await d.tabTo(root.getByRole("slider", { name: "Marking" }));
  await d.press("End");
  for (let i = order.length - 1; i > 0; i -= 1) await d.press("ArrowLeft");
  await d.press("Home");
}

export async function assertDone(page: Page, props: PitchExplorerProps): Promise<void> {
  const root = page.locator(`${SLOT} [data-pitch-explorer]`);
  await expect(root, "pitch-explorer: every marking was selected").toHaveAttribute(
    "data-done",
    "true",
  );
  const id = await currentMarking(root);
  expect(orderOf(props), "pitch-explorer: the marking is one of the stops").toContain(id);
  const r = readout(id);
  const out = root.locator("[data-interaction-readout]");
  await expect(
    out.locator("[data-readout-name]"),
    "pitch-explorer: the readout names the marking",
  ).toHaveText(r.name);
  const lines = out.locator("[data-readout-line]");
  await expect(lines, "pitch-explorer: one line per measurement").toHaveCount(r.measures.length);
  for (const [i, m] of r.measures.entries()) {
    await expect(lines.nth(i), "pitch-explorer: the line is the Law 1 figure").toHaveText(
      measureLine(m),
    );
  }
}
