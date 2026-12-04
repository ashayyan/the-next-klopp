// Oracle for `predict-then-reveal`. Any guess is valid, so the predict screen locks in the first
// option: pointer clicks its zone on a pitch target (main version) or its radio, then "Lock in my
// guess"; keyboard Tabs to the first radio, presses Space, Tabs to "Lock in my guess" and presses
// Enter. The reveal screen needs nothing done. assertDone expects "Your guess" on the predict
// screen and "What happened:" on the reveal screen, in either version.
import { expect, type Page } from "@playwright/test";
import type { PredictThenRevealProps } from "../../src/interactions/schemas.ts";
import { type KeyboardDriver, type PointerDriver, press } from "../walker/drivers.ts";

const SLOT = '[data-interaction="predict-then-reveal"]';
const LOCK_IN = "Lock in my guess";

export async function complete(
  d: PointerDriver | KeyboardDriver,
  props: PredictThenRevealProps,
): Promise<void> {
  if (props.phase === "reveal") return;
  const first = props.options[0];
  if (!first) throw new Error("predict-then-reveal: no options");
  if (d.kind === "pointer") {
    const slot = d.page.locator(SLOT);
    // The zone shape itself: the group also holds the label chip, which can reach past the pitch.
    const zone = slot.locator(`[data-zone-option="${first.id}"] polygon`);
    if ((await zone.count()) > 0) {
      await press(d, zone);
    } else {
      await press(d, slot.getByRole("radio", { name: first.label, exact: true }));
    }
    await expect(
      slot.getByRole("radio", { name: first.label, exact: true }),
      "predict-then-reveal: guess chosen",
    ).toHaveAttribute("aria-checked", "true");
    await press(d, slot.getByRole("button", { name: LOCK_IN, exact: true }));
    return;
  }
  const slot = d.read.locator(SLOT);
  const radio = slot.getByRole("radio").first();
  await d.tabTo(radio);
  await d.press("Space");
  await expect(radio, "predict-then-reveal: guess chosen").toHaveAttribute("aria-checked", "true");
  await d.tabTo(slot.getByRole("button", { name: LOCK_IN, exact: true }));
  await d.press("Enter");
}

export async function assertDone(page: Page, props: PredictThenRevealProps): Promise<void> {
  const slot = page.locator(SLOT);
  if (props.phase === "reveal") {
    await expect(
      slot.locator('[data-reveal-row="answer"]'),
      "predict-then-reveal: the answer is shown",
    ).toContainText("What happened:");
    return;
  }
  await expect(
    slot.locator("[data-your-guess]"),
    "predict-then-reveal: guess locked in",
  ).toHaveText("Your guess");
  await expect(
    slot.getByRole("button", { name: LOCK_IN, exact: true }),
    "predict-then-reveal: Lock in my guess removed",
  ).toHaveCount(0);
}
