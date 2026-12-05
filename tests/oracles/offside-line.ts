// Oracle for `offside-line` position mode: the expected verdict is computed from model.ts, never
// copied here. Pointer completion drags the attacker farther ahead of the line; keyboard completion
// uses End, the fast path to the far clamp, after tabbing to the attacker.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, type Locator, type Page } from "@playwright/test";
import {
  clampAttacker,
  judgeVerdict,
  lineX,
  OFFENCE_CHOICES,
  offenceOf,
  PRESETS,
  positionVerdict,
  toDm,
} from "../../src/interactions/offside-line/model.ts";
import { caseAtEvent, caseAtTime } from "../../src/interactions/offside-line/sceneCase.ts";
import type { OffsideLineProps } from "../../src/interactions/schemas.ts";
import { canonicalToScreen, makeView, type Orientation } from "../../src/pitch/view.ts";
import { parseScene } from "../../src/scene/validate.ts";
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

function loadScene(ref: string) {
  const id = ref.replace(/^authored:/, "");
  const json = JSON.parse(readFileSync(join("content", "scenes", `${id}.json`), "utf8"));
  const parsed = parseScene(json);
  if (!parsed.ok) throw new Error(`offside-line oracle: scene ${id} does not parse`);
  return parsed.scene;
}

async function completeOffence(
  d: PointerDriver | KeyboardDriver,
  props: OffsideLineProps,
): Promise<void> {
  const reader = d.kind === "pointer" ? d.page : d.read;
  const root = reader.locator(`${SLOT} [data-offside-line][data-mode="offence"]`);
  await root.waitFor();
  for (const choice of OFFENCE_CHOICES) {
    const radio = root.locator(`[data-offence-choice="${choice.involvement}"]`);
    if ((await radio.count()) === 0) continue;
    await radio.click();
    const variant = props.variants?.find((v) => v.involvement === choice.involvement);
    const scene = variant ? loadScene(variant.scene) : null;
    const decisive = scene?.events.find((e) => e.id === variant?.decisive);
    if (!scene || !decisive) continue;
    // Step the clock forward; the read-out appears only once t passes the decisive event.
    const next = root.getByLabel("Next frame", { exact: true });
    for (let guard = 0; guard < 40; guard++) {
      if ((await root.locator("[data-offence-readout]").count()) > 0) break;
      await next.click();
    }
    await root.locator("[data-offence-readout]").waitFor();
  }
}

async function assertDoneOffence(page: Page, props: OffsideLineProps): Promise<void> {
  const root = page.locator(`${SLOT} [data-offside-line][data-mode="offence"]`);
  const selected = await root
    .locator("[data-offence-choice][aria-checked='true']")
    .first()
    .getAttribute("data-offence-choice");
  const variant =
    props.variants?.find((v) => v.involvement === selected) ??
    props.variants?.[props.variants.length - 1];
  if (!variant || !props.attacker) throw new Error("offside-line oracle: no offence variant");
  const scene = loadScene(variant.scene);
  const input = caseAtEvent(scene, props.attacker, variant.ballPlayed);
  if (!input) throw new Error("offside-line oracle: the scene cannot answer");
  const expected = offenceOf(positionVerdict(input), variant.involvement);
  await expect(
    root.locator("[data-offence-readout] h3"),
    "offside-line offence: the heading is the model verdict",
  ).toContainText(expected.offence ? "Offside offence" : "No offence");
}

async function completeJudge(
  d: PointerDriver | KeyboardDriver,
  props: OffsideLineProps,
): Promise<void> {
  const reader = d.kind === "pointer" ? d.page : d.read;
  const root = reader.locator(`${SLOT} [data-offside-line][data-mode="judge"]`);
  await root.waitFor();
  const frames = props.frames ?? [];
  for (const [index, frame] of frames.entries()) {
    const scene = loadScene(frame.scene);
    const input = caseAtTime(scene, props.attacker ?? "attacking-9", frame.t);
    if (!input) throw new Error(`offside-line oracle: judge frame ${frame.itemId} cannot answer`);
    const expected = judgeVerdict(positionVerdict(input), frame.involvement);
    await root.locator(`[data-judge-option="${expected}"]`).click();
    await root.getByRole("button", { name: "Check answer", exact: true }).click();
    await root.locator("[data-judge-feedback]").waitFor();
    if (index < frames.length - 1) {
      await root.getByRole("button", { name: "Next frame", exact: true }).click();
    }
  }
}

async function assertDoneJudge(page: Page): Promise<void> {
  const root = page.locator(`${SLOT} [data-offside-line][data-mode="judge"]`);
  await expect(
    root.locator("[data-judge-summary]"),
    "offside-line judge: the summary shows",
  ).toContainText("4 of 4 match the Law.");
  await expect(
    root.locator('[data-judge-mark="matched"]'),
    "offside-line judge: the oracle answered every frame with the model verdict",
  ).toHaveCount(4);
}

export async function complete(
  d: PointerDriver | KeyboardDriver,
  props: OffsideLineProps,
): Promise<void> {
  if (props.mode === "offence") return completeOffence(d, props);
  if (props.mode === "judge") return completeJudge(d, props);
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
  if (props.mode === "offence") return assertDoneOffence(page, props);
  if (props.mode === "judge") return assertDoneJudge(page);
  const root = page.locator(`${SLOT} [data-offside-line]`);
  await expect(root, "offside-line: the attacker moved").toHaveAttribute("data-done", "true");
  const attackerDm = Number(await root.getAttribute("data-attacker-dm"));
  const expected = verdictFor(props, attackerDm);
  await expect(root, "offside-line: data-verdict comes from the model").toHaveAttribute(
    "data-verdict",
    expected,
  );
}
