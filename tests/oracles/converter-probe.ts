// Oracle for `converter-probe`: types a valid point (25, 25 is inside every provider's range and is
// not the centre-spot worked example the step opens on, so it is a real edit) into
// "Provider x" and "Provider y". Pointer: fill both fields. Keyboard: Tab to each field and type
// (Tab focus selects the text, so the typing replaces it). assertDone: the probe shows a converted
// value and no field is invalid.
import { expect, type Page } from "@playwright/test";
import type { ConverterProbeProps } from "../../src/interactions/schemas.ts";
import type { KeyboardDriver, PointerDriver } from "../walker/drivers.ts";

const SLOT = '[data-interaction="converter-probe"]';
const VALUE = "25";

export async function complete(
  d: PointerDriver | KeyboardDriver,
  _props: ConverterProbeProps,
): Promise<void> {
  const reader = d.kind === "pointer" ? d.page : d.read;
  const root = reader.locator(`${SLOT} [data-converter-probe]`);
  await root.waitFor();
  const x = root.getByLabel("Provider x", { exact: true });
  const y = root.getByLabel("Provider y", { exact: true });
  if (d.kind === "pointer") {
    await x.fill(VALUE);
    await y.fill(VALUE);
    return;
  }
  await d.tabTo(x);
  await d.type(VALUE);
  await d.tabTo(y);
  await d.type(VALUE);
}

export async function assertDone(page: Page, _props: ConverterProbeProps): Promise<void> {
  const root = page.locator(`${SLOT} [data-converter-probe]`);
  await expect(root, "converter-probe: a value was converted").toHaveAttribute("data-done", "true");
  await expect(
    root.locator('[data-readout="probe"]'),
    "converter-probe: the canonical point is shown",
  ).toContainText("Canonical x");
  await expect(
    root.locator('[aria-invalid="true"]'),
    "converter-probe: no range error",
  ).toHaveCount(0);
}
