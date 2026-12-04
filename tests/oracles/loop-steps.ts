// Oracle for `loop-steps`: shows all eight stages. Pointer: press "Next stage" seven times. Keyboard:
// Tab to the "Stage" slider, press End (Connect it), walk back with ArrowLeft to Hook's neighbour and
// press End again, so every stage was on show and the slider rests at Connect it. assertDone checks
// that the current stage name reads "Connect it" (the last entry of the runtime's stage list) and that
// the root is done.
import { expect, type Page } from "@playwright/test";
import { LAST_STAGE, STAGE_NAMES } from "../../src/interactions/loop-steps/model.ts";
import type { LoopStepsProps } from "../../src/interactions/schemas.ts";
import { type KeyboardDriver, type PointerDriver, press } from "../walker/drivers.ts";

const SLOT = '[data-interaction="loop-steps"]';

export async function complete(
  d: PointerDriver | KeyboardDriver,
  _props: LoopStepsProps,
): Promise<void> {
  const reader = d.kind === "pointer" ? d.page : d.read;
  const root = reader.locator(`${SLOT} [data-loop-steps]`);
  await root.waitFor();
  if (d.kind === "pointer") {
    const next = root.getByRole("button", { name: "Next stage", exact: true });
    for (let i = 0; i < LAST_STAGE; i += 1) await press(d, next);
    return;
  }
  const slider = root.getByRole("slider", { name: "Stage" });
  await d.tabTo(slider);
  await d.press("End");
  for (let i = LAST_STAGE - 1; i >= 1; i -= 1) await d.press("ArrowLeft");
  await d.press("End");
}

export async function assertDone(page: Page, _props: LoopStepsProps): Promise<void> {
  const root = page.locator(`${SLOT} [data-loop-steps]`);
  await expect(root, "loop-steps: every stage was shown").toHaveAttribute("data-done", "true");
  await expect(
    root.locator('[data-loop-stage-name="current"]'),
    "loop-steps: the current stage name reads Connect it",
  ).toHaveText(STAGE_NAMES[LAST_STAGE] ?? "Connect it");
}
