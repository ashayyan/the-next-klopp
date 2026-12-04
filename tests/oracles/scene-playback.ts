// Oracle for `scene-playback`. Main version (playback bar): pointer clicks the right end of the
// "Sequence time" track; keyboard Tabs to the slider and presses End. Text version (the event list,
// `?fallback=1`): every "Show on the pitch" button is pressed, by click or by Tab and Enter. The
// same assertDone ends both: the root carries `data-done`. With a `window` prop the bar spans only
// that part: the readout must open on `from` and, after the right end is reached, stand on `to`.
import { expect, type Page } from "@playwright/test";
import type { ScenePlaybackProps } from "../../src/interactions/schemas.ts";
import { type KeyboardDriver, type PointerDriver, press } from "../walker/drivers.ts";

const SLOT = '[data-interaction="scene-playback"]';
/** The "{t} s / {end} s" readout of the playback bar. */
const READOUT = `${SLOT} output`;
const READOUT_PATTERN = /^(\d+\.\d) s \/ (\d+\.\d) s$/;
/** The readout shows one decimal and the scrubber steps by 0.04 s: within 0.1 s is the same time. */
const READOUT_TOLERANCE_S = 0.1;

const ROOT = `${SLOT} [data-scene-playback="ready"], ${SLOT} [data-scene-playback="text"]`;

/** The time the readout shows now and the end it shows after the slash. */
async function readClock(reader: Pick<Page, "locator">): Promise<{ shown: number; end: number }> {
  const readout = reader.locator(READOUT).filter({ hasText: READOUT_PATTERN }).first();
  const match = READOUT_PATTERN.exec((await readout.textContent())?.trim() ?? "");
  if (!match) throw new Error('scene-playback: no "{t} s / {end} s" readout on the playback bar');
  return { shown: Number(match[1]), end: Number(match[2]) };
}

export async function complete(
  d: PointerDriver | KeyboardDriver,
  props: ScenePlaybackProps,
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
        await press(d, buttons.nth(i));
      } else {
        await d.tabTo(buttons.nth(i));
        await d.press("Enter");
      }
    }
    return;
  }
  const slider = reader.locator(`${SLOT}`).getByRole("slider", { name: "Sequence time" });
  const played = props.window;
  if (played) {
    const [from] = played;
    const start = await readClock(reader);
    expect(
      start.shown,
      `scene-playback: the readout opens on the window start ${from.toFixed(1)} s`,
    ).toBe(Number(from.toFixed(1)));
  }
  if (d.kind === "pointer") {
    await slider.scrollIntoViewIfNeeded();
    const box = await slider.boundingBox();
    if (!box) throw new Error("scene-playback: no box for the Sequence time slider");
    await press(d, slider, { position: { x: box.width - 1, y: box.height / 2 } });
  } else {
    await d.tabTo(slider);
    await d.press("End");
  }
  if (played) {
    const [, to] = played;
    const end = await readClock(reader);
    expect(
      Math.abs(end.shown - to),
      `scene-playback: the right end of the bar is the window end ${to.toFixed(1)} s, shows ${end.shown} s`,
    ).toBeLessThanOrEqual(READOUT_TOLERANCE_S);
  }
}

export async function assertDone(page: Page, _props: ScenePlaybackProps): Promise<void> {
  await expect(
    page.locator(`${SLOT} [data-scene-playback][data-done="true"]`),
    "scene-playback: the clock reached the last frame, or every event was shown",
  ).toHaveCount(1);
}
