// Oracle for `pitch-size` (07 D-05): sets the pitch to the Premier League size, 105 m by 68 m, through
// the two steppers. Pointer: fill both. Keyboard: Tab to each stepper, type, Enter. assertDone:
// the readout heading and the K.17 line are exactly what the pure model says for that size, so the
// oracle and the component can never disagree about a threshold.
import { expect, type Page } from "@playwright/test";
import { k17Line, type PitchSize, sizeLabel } from "../../src/interactions/pitch-size/model.ts";
import type { PitchSizeProps } from "../../src/interactions/schemas.ts";
import type { KeyboardDriver, PointerDriver } from "../walker/drivers.ts";

const SLOT = '[data-interaction="pitch-size"]';
const TARGET: PitchSize = { length: 105, width: 68 };

export async function complete(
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

export async function assertDone(page: Page, _props: PitchSizeProps): Promise<void> {
  const root = page.locator(`${SLOT} [data-pitch-size]`);
  await expect(root, "pitch-size: the size was changed").toHaveAttribute("data-done", "true");
  const readout = root.locator("[data-interaction-readout]");
  await expect(readout, "pitch-size: the readout names the size").toContainText(sizeLabel(TARGET));
  await expect(readout, "pitch-size: the Premier League line").toContainText(k17Line(TARGET));
}
