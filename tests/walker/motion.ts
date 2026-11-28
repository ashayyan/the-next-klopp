// Motion probe for the reduced-motion pass (RESEARCH Code Example 4). Under `prefers-reduced-motion:
// reduce` the app's global rule sets every CSS transition and animation to 0 ms, so a lesson at rest
// has nothing running. `document.getAnimations()` returns CSS transitions, CSS animations and
// script animations (the Web Animations API), so one probe sees all three.
import type { Page } from "@playwright/test";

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
