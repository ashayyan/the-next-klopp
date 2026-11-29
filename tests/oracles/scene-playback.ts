// Oracle for `scene-playback`. Main version (playback bar): pointer clicks the right end of the
// "Sequence time" track; keyboard Tabs to the slider and presses End. Text version (the event list,
// `?fallback=1`): every "Show on the pitch" button is pressed, by click or by Tab and Enter. The
// same assertDone ends both: the root carries `data-done`.
import { expect, type Page } from "@playwright/test";
import type { ScenePlaybackProps } from "../../src/interactions/schemas.ts";
import type { KeyboardDriver, PointerDriver } from "../walker/drivers.ts";

const SLOT = '[data-interaction="scene-playback"]';
const ROOT = `${SLOT} [data-scene-playback="ready"], ${SLOT} [data-scene-playback="text"]`;

export async function complete(
  d: PointerDriver | KeyboardDriver,
  _props: ScenePlaybackProps,
): Promise<void> {
  const reader = d.kind === "pointer" ? d.page : d.read;
  // The lazy chunk and the scene file may still be loading.
  const root = reader.locator(ROOT).first();
  await root.waitFor();
  const text = (await root.getAttribute("data-scene-playback")) === "text";
  if (text) {
    const buttons = reader.locator(`${SLOT} [data-show-event]`);
    const count = await buttons.count();
    for (let i = 0; i < count; i += 1) {
      if (d.kind === "pointer") {
        await buttons.nth(i).click();
      } else {
        await d.tabTo(buttons.nth(i));
        await d.press("Enter");
      }
    }
    return;
  }
  const slider = reader.locator(`${SLOT}`).getByRole("slider", { name: "Sequence time" });
  if (d.kind === "pointer") {
    await slider.scrollIntoViewIfNeeded();
    const box = await slider.boundingBox();
    if (!box) throw new Error("scene-playback: no box for the Sequence time slider");
    await slider.click({ position: { x: box.width - 1, y: box.height / 2 } });
    return;
  }
  await d.tabTo(slider);
  await d.press("End");
}

export async function assertDone(page: Page, _props: ScenePlaybackProps): Promise<void> {
  await expect(
    page.locator(`${SLOT} [data-scene-playback][data-done="true"]`),
    "scene-playback: the clock reached the last frame, or every event was shown",
  ).toHaveCount(1);
}
