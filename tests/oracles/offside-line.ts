// Oracle for `offside-line` position mode: the expected verdict is computed from model.ts, never
// copied here. Pointer completion drags the attacker farther ahead of the line; keyboard completion
// uses End, the fast path to the far clamp, after tabbing to the attacker.
import { expect, type Locator, type Page } from "@playwright/test";
import {
  clampAttacker,
  lineX,
  PRESETS,
  positionVerdict,
  toDm,
} from "../../src/interactions/offside-line/model.ts";
import type { OffsideLineProps } from "../../src/interactions/schemas.ts";
import { canonicalToScreen, makeView, type Orientation } from "../../src/pitch/view.ts";
import { dragPath, type KeyboardDriver, type PointerDriver } from "../walker/drivers.ts";

const SLOT = '[data-interaction="offside-line"]';

function stateFromProps(props: OffsideLineProps) {
  const preset = PRESETS[props.preset ?? "ahead"];
  return {
    attackerDm: props.start === undefined ? preset.attackerDm : toDm(props.start),
    defenderDm: props.defenderX === undefined ? preset.opponentsDm[1] : toDm(props.defenderX),
    ballDm: props.ballX === undefined ? preset.ballDm : toDm(props.ballX),
    restart: preset.restart ?? null,
  };
}

function verdictFor(props: OffsideLineProps, attackerDm: number) {
  const s = stateFromProps(props);
  return positionVerdict({
    attackerDm,
    ballDm: s.ballDm,
    opponentsDm: [1040, s.defenderDm],
    restart: s.restart,
  });
}

async function orientationOf(root: Locator): Promise<Orientation> {
  return (await root.getAttribute("data-orientation")) === "vertical" ? "vertical" : "horizontal";
}

async function screenPoint(root: Locator, at: { x: number; y: number }) {
  const board = root.locator("[data-pitch]");
  await board.scrollIntoViewIfNeeded();
  const box = await board.boundingBox();
  if (!box) throw new Error("offside-line: the pitch has no box");
  const view = makeView({
    length: 105,
    width: 68,
    runoff: 3,
    orientation: await orientationOf(root),
    cssWidth: box.width,
    crop: { from: 40, to: 105 },
  });
  const p = canonicalToScreen(view, at);
  return { x: box.x + p.x, y: box.y + p.y };
}

async function completeWithStepper(
  d: PointerDriver | KeyboardDriver,
  root: Locator,
  targetDm: number,
  lineDm: number,
): Promise<void> {
  const field = root.getByLabel("Metres ahead of the offside line", { exact: true });
  const value = ((targetDm - lineDm) / 10).toFixed(1);
  if (d.kind === "pointer") {
    await field.fill(value);
    await field.blur();
    return;
  }
  await d.tabTo(field);
  await d.type(value);
  await d.press("Enter");
}

export async function complete(
  d: PointerDriver | KeyboardDriver,
  props: OffsideLineProps,
): Promise<void> {
  const reader = d.kind === "pointer" ? d.page : d.read;
  const root = reader.locator(`${SLOT} [data-offside-line]`);
  await root.waitFor();
  const start = stateFromProps(props).attackerDm;
  const line = lineX({
    ballDm: stateFromProps(props).ballDm,
    opponentsDm: [1040, stateFromProps(props).defenderDm],
  });
  const target = clampAttacker(Math.max(start + 10, line + 30));
  const handle = root.locator("[data-offside-draggable='attacker']");
  if ((await handle.count()) === 0) {
    await completeWithStepper(d, root, target, line);
    return;
  }
  if (d.kind === "keyboard") {
    await d.tabTo(handle);
    await d.press("End");
    return;
  }
  // The target first: it scrolls the pitch into view, so the hit box read after it is current.
  const targetPoint = await screenPoint(root, { x: target / 10, y: 34 });
  const hit = root.locator("[data-offside-draggable='attacker'] [data-hit]");
  const box = await hit.boundingBox();
  if (!box) throw new Error("offside-line: the attacker has no box");
  await dragPath(
    { kind: "pointer", page: d.page, touch: d.touch },
    { x: box.x + box.width / 2, y: box.y + box.height / 2 },
    targetPoint,
    12,
  );
}

export async function assertDone(page: Page, props: OffsideLineProps): Promise<void> {
  const root = page.locator(`${SLOT} [data-offside-line]`);
  await expect(root, "offside-line: the attacker moved").toHaveAttribute("data-done", "true");
  const attackerDm = Number(await root.getAttribute("data-attacker-dm"));
  const expected = verdictFor(props, attackerDm);
  await expect(root, "offside-line: data-verdict comes from the model").toHaveAttribute(
    "data-verdict",
    expected,
  );
}
