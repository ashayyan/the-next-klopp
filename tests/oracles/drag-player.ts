// Oracle for `drag-player`. Pointer, main version: press the target player's hit circle and drag it
// to the zone centre with the mouse (one real drag). Keyboard, text version (the table, Tab and
// type): Tab to the target's x input, type the zone's centre x, Tab to its y input, type the
// centre y, Enter. Keyboard on the main version nudges the player with the arrow keys instead.
// assertDone reads `data-done`.
import { expect, type Page } from "@playwright/test";
import type { DragPlayerProps } from "../../src/interactions/schemas.ts";
import type { KeyboardDriver, PointerDriver } from "../walker/drivers.ts";

const SLOT = '[data-interaction="drag-player"]';

function centre(props: DragPlayerProps): { x: number; y: number } {
  const [x0, y0, x1, y1] = props.target.zone;
  return { x: (x0 + x1) / 2, y: (y0 + y1) / 2 };
}

function labelOf(props: DragPlayerProps): string {
  const mover = props.players.find((p) => p.id === props.target.player);
  if (!mover) throw new Error(`drag-player: no player “${props.target.player}”`);
  return mover.label;
}

export async function complete(
  d: PointerDriver | KeyboardDriver,
  props: DragPlayerProps,
): Promise<void> {
  const reader = d.kind === "pointer" ? d.page : d.read;
  const root = reader.locator(`${SLOT} [data-drag-player]`);
  // The lazy chunk may still be loading.
  await root.waitFor();
  const table = (await root.locator("[data-drag-table]").count()) > 0;
  const to = centre(props);
  const name = labelOf(props);

  if (table) {
    const x = root.getByRole("textbox", { name: `${name}, x in metres`, exact: true });
    const y = root.getByRole("textbox", { name: `${name}, y in metres`, exact: true });
    if (d.kind === "pointer") {
      await x.fill(String(to.x));
      await y.fill(String(to.y));
      await y.press("Enter");
      return;
    }
    await d.tabTo(x);
    await d.type(String(to.x));
    await d.tabTo(y);
    await d.type(String(to.y));
    await d.press("Enter");
    return;
  }

  const handle = reader.locator(`${SLOT} [data-draggable][data-entity="${props.target.player}"]`);
  if (d.kind === "pointer") {
    const hit = handle.locator("[data-hit]");
    await hit.scrollIntoViewIfNeeded();
    const from = await hit.boundingBox();
    if (!from) throw new Error("drag-player: no box for the player's hit circle");
    // Canonical metres to client pixels through the pitch's own transform.
    const goal = await d.page.evaluate(({ x, y }) => {
      const g = document.querySelector<SVGGElement>(
        '[data-interaction="drag-player"] [data-canonical-root]',
      );
      const m = g?.getScreenCTM();
      if (!g || !m) return null;
      const p = new DOMPoint(x, y).matrixTransform(m);
      return { x: p.x, y: p.y };
    }, to);
    if (!goal) throw new Error("drag-player: the pitch has no canonical root");
    const sx = from.x + from.width / 2;
    const sy = from.y + from.height / 2;
    await d.page.mouse.move(sx, sy);
    await d.page.mouse.down();
    await d.page.mouse.move(sx + 4, sy + 4, { steps: 3 });
    await d.page.mouse.move(goal.x, goal.y, { steps: 15 });
    await d.page.mouse.up();
    return;
  }

  // Main version with the keyboard: arrows nudge 1 m each; the pitch is horizontal at this width.
  await d.tabTo(handle);
  const position = async () => {
    const text = (await handle.getAttribute("aria-label")) ?? "";
    const m = /x (-?[\d.]+) metres, y (-?[\d.]+) metres/.exec(text);
    if (!m) throw new Error(`drag-player: cannot read the position from “${text}”`);
    return { x: Number(m[1]), y: Number(m[2]) };
  };
  for (let guard = 0; guard < 200; guard += 1) {
    const at = await position();
    if (Math.abs(at.x - to.x) <= 0.5 && Math.abs(at.y - to.y) <= 0.5) break;
    if (Math.abs(at.x - to.x) > 0.5) await d.press(at.x < to.x ? "ArrowRight" : "ArrowLeft");
    else await d.press(at.y < to.y ? "ArrowDown" : "ArrowUp");
  }
}

export async function assertDone(page: Page, props: DragPlayerProps): Promise<void> {
  const root = page.locator(`${SLOT} [data-drag-player]`);
  await expect(
    root,
    `drag-player: ${labelOf(props)} is inside “${props.target.label}”`,
  ).toHaveAttribute("data-done", "true");
  await expect(
    root.locator("[data-interaction-readout]"),
    "drag-player: the move was announced",
  ).toContainText(`${labelOf(props)} is in ${props.target.label}.`);
}
