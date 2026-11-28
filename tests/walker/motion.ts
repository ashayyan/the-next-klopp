// Motion probe for the reduced-motion pass (RESEARCH Code Example 4). Under `prefers-reduced-motion:
// reduce` the app's global rule sets every CSS transition and animation to 0 ms, so a lesson at rest
// has nothing running. `document.getAnimations()` returns CSS transitions, CSS animations and
// script animations (the Web Animations API), so one probe sees all three. It cannot see a
// requestAnimationFrame loop, so the reduced-motion pass also counts animation frames (WR-11).
import type { BrowserContext, Page } from "@playwright/test";

/**
 * `getAnimations()` cannot see a `requestAnimationFrame` loop (the scene clock, JS tweens), so the
 * reduced-motion context also counts frames (WR-11): this init script wraps rAF and records the
 * timestamp of every frame in which a callback ran.
 */
export async function installFrameCounter(context: BrowserContext): Promise<void> {
  await context.addInitScript(() => {
    const w = window as unknown as { __walkerFrames?: number; __walkerLastFrame?: number };
    w.__walkerFrames = 0;
    const native = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (callback: FrameRequestCallback) =>
      native((time) => {
        if (w.__walkerLastFrame !== time) {
          w.__walkerLastFrame = time;
          w.__walkerFrames = (w.__walkerFrames ?? 0) + 1;
        }
        callback(time);
      });
  });
}

const frameCount = (page: Page) =>
  page.evaluate(() => (window as unknown as { __walkerFrames?: number }).__walkerFrames ?? 0);

/** Window and limit for {@link animationFramesDuring}: a running loop gives about 18 frames. */
export const FRAME_WINDOW_MS = 300;
export const MAX_IDLE_FRAMES = 6;

/**
 * The number of distinct animation frames in which some callback ran during the next `ms`
 * milliseconds. A one-off rAF (focus, layout reads) counts once or twice; a loop counts every frame.
 */
export async function animationFramesDuring(page: Page, ms = FRAME_WINDOW_MS): Promise<number> {
  const start = await frameCount(page);
  await page.waitForTimeout(ms);
  return Math.max(0, (await frameCount(page)) - start);
}

/** The number of animations or transitions playing right now with a duration above 0 ms. */
export function runningAnimations(page: Page): Promise<number> {
  return page.evaluate(
    () =>
      document.getAnimations().filter((a) => {
        if (a.playState !== "running") return false;
        const duration = a.effect?.getComputedTiming().duration;
        return typeof duration === "number" && duration > 0;
      }).length,
  );
}

/** The names of those animations, for a failure message that says what moved. */
export function runningAnimationNames(page: Page): Promise<string[]> {
  return page.evaluate(() =>
    document
      .getAnimations()
      .filter((a) => {
        if (a.playState !== "running") return false;
        const duration = a.effect?.getComputedTiming().duration;
        return typeof duration === "number" && duration > 0;
      })
      .map((a) => {
        const target = a.effect instanceof KeyframeEffect ? a.effect.target : null;
        const label = target
          ? `${target.tagName.toLowerCase()}${target.id ? `#${target.id}` : ""}`
          : "?";
        const name = "animationName" in a ? String(a.animationName) : "transition";
        const property = "transitionProperty" in a ? String(a.transitionProperty) : "";
        return `${label} ${name}${property ? ` ${property}` : ""}`;
      }),
  );
}
