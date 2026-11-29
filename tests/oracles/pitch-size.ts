// Oracle for `pitch-size` (07 D-05): sets the pitch to the Premier League size, 105 m by 68 m.
// Pointer: drag the corner handle to the screen point of (105, 68), computed through the same view
// helpers the pitch uses. Keyboard: Tab to the handle and press the arrow keys, 15 steps along the
// touchline and 23 along the goal line, in the screen directions that grow each (they swap with the
// orientation). `completeWithSteppers` keeps the 07-01 path: type each length in its stepper.
// assertDone: the readout heading and the K.17 line are exactly what the pure model says for that
// size, so the oracle and the component can never disagree about a threshold.
import { expect, type Locator, type Page } from "@playwright/test";
import {
  FRAME,
  k17Line,
  type PitchSize,
  sizeLabel,
} from "../../src/interactions/pitch-size/model.ts";
import type { PitchSizeProps } from "../../src/interactions/schemas.ts";
import { canonicalToScreen, makeView, type Orientation } from "../../src/pitch/view.ts";
import type { KeyboardDriver, PointerDriver } from "../walker/drivers.ts";

const SLOT = '[data-interaction="pitch-size"]';
const TARGET: PitchSize = { length: 105, width: 68 };
const DEFAULT_START: PitchSize = { length: 90, width: 45 };
const RUNOFF = 3;

/** The size the interaction shows right now, read from its own data attributes. */
export async function currentSize(root: Locator): Promise<PitchSize> {
  const length = Number(await root.getAttribute("data-length"));
  const width = Number(await root.getAttribute("data-width"));
  return { length, width };
}

export async function orientationOf(root: Locator): Promise<Orientation> {
  return (await root.getAttribute("data-orientation")) === "vertical" ? "vertical" : "horizontal";
}

/** The screen point (page coordinates) of the corner (x, y) metres, through the pitch's own view. */
export async function cornerScreenPoint(
  root: Locator,
  at: { x: number; y: number },
): Promise<{ x: number; y: number }> {
  const board = root.locator("[data-pitch]");
  await board.scrollIntoViewIfNeeded();
  const box = await board.boundingBox();
  if (!box) throw new Error("pitch-size: the pitch has no box");
  const size = await currentSize(root);
  const view = makeView({
    length: size.length,
    width: size.width,
    runoff: RUNOFF,
    orientation: await orientationOf(root),
    cssWidth: box.width,
    frame: { length: FRAME.length, width: FRAME.width },
  });
  const p = canonicalToScreen(view, at);
  return { x: box.x + p.x, y: box.y + p.y };
}

/** Drags the corner handle to the screen point of the corner (x, y) metres. */
export async function dragCornerTo(
  page: Page,
  root: Locator,
  at: { x: number; y: number },
): Promise<void> {
  // The target first: it scrolls the pitch into view, so the handle box read after it is current.
  const target = await cornerScreenPoint(root, at);
  const box = await root.locator("[data-pitch-corner] [data-hit]").boundingBox();
  if (!box) throw new Error("pitch-size: the corner handle has no box");
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(target.x, target.y, { steps: 12 });
  await page.mouse.up();
}

export async function complete(
  d: PointerDriver | KeyboardDriver,
  props: PitchSizeProps,
): Promise<void> {
  const reader = d.kind === "pointer" ? d.page : d.read;
  const root = reader.locator(`${SLOT} [data-pitch-size]`);
  await root.waitFor();
  // Display mode (see steps) has nothing to do: it reports done on mount.
  if (props.mode === "display") return;
  const start = props.start ?? DEFAULT_START;
  if (d.kind === "pointer") {
    await dragCornerTo(d.page, root, { x: TARGET.length, y: TARGET.width });
    return;
  }
  await d.tabTo(root.locator("[data-pitch-corner]"));
  // Arrows follow the screen: right grows the touchline when the pitch lies down, up grows it when
  // the pitch stands (below 480 px); the goal line grows with down, or with right when standing.
  const lengthKey = (await orientationOf(root)) === "horizontal" ? "ArrowRight" : "ArrowUp";
  const widthKey = (await orientationOf(root)) === "horizontal" ? "ArrowDown" : "ArrowRight";
  for (let i = 0; i < TARGET.length - start.length; i++) await d.press(lengthKey);
  for (let i = 0; i < TARGET.width - start.width; i++) await d.press(widthKey);
}

/** The 07-01 path: type each length in its stepper and commit with Enter. */
export async function completeWithSteppers(
  d: PointerDriver | KeyboardDriver,
  _props: PitchSizeProps,
): Promise<void> {
  const reader = d.kind === "pointer" ? d.page : d.read;
  const root = reader.locator(`${SLOT} [data-pitch-size]`);
  await root.waitFor();
  const length = root.getByLabel("Touchline length (m)", { exact: true });
  const width = root.getByLabel("Goal line length (m)", { exact: true });
  if (d.kind === "pointer") {
    await length.fill(String(TARGET.length));
    await length.blur();
    await width.fill(String(TARGET.width));
    await width.blur();
    return;
  }
  await d.tabTo(length);
  await d.type(String(TARGET.length));
  await d.press("Enter");
  await d.tabTo(width);
  await d.type(String(TARGET.width));
  await d.press("Enter");
}

export async function assertDone(page: Page, props: PitchSizeProps): Promise<void> {
  const root = page.locator(`${SLOT} [data-pitch-size]`);
  await expect(root, "pitch-size: the size was changed").toHaveAttribute("data-done", "true");
  if (props.mode === "display") {
    await expect(root.locator("[data-glyph='corner-handle']"), "pitch-size: no handle").toHaveCount(
      0,
    );
    await expect(root.locator("[data-interaction-readout]"), "pitch-size: no readout").toHaveCount(
      0,
    );
    return;
  }
  const readout = root.locator("[data-interaction-readout]");
  await expect(readout, "pitch-size: the readout names the size").toContainText(sizeLabel(TARGET));
  await expect(readout, "pitch-size: the Premier League line").toContainText(k17Line(TARGET));
}
