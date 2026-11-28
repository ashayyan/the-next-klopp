// One spec for every lesson: reads content/lesson-manifest.json, so a lesson needs no test code.
// The passes live in passes.ts: the pointer pass (copy, counts, focus, source chips, axe, oracles),
// the keyboard-only pass with `?fallback=1` at 375, 768 and 1440 px (focus in visual order), and in
// 05-15 the performance pass. A deep-link pass opens the third screen by `?step=` and checks
// history replace.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "@playwright/test";
import { screenCount } from "../../src/content/runtime/stages.ts";
import { ORACLES } from "../oracles/index.ts";
import { pointerDriver } from "./drivers.ts";
import { walkedLessons } from "./manifest.ts";
import {
  focusedId,
  KEYBOARD_VIEWPORTS,
  keyboardPass,
  pointerPass,
  quizKeys,
  reducedMotionPass,
} from "./passes.ts";

const lessons = walkedLessons();

test("the manifest has lessons to walk", () => {
  expect(
    lessons.length,
    "no fixture or shippable lesson in content/lesson-manifest.json",
  ).toBeGreaterThan(0);
});

/** Every .ts file under tests/walker and tests/oracles, as text. */
function walkerSources(): { file: string; text: string }[] {
  return ["tests/walker", "tests/oracles"].flatMap((dir) =>
    readdirSync(dir)
      .filter((name) => name.endsWith(".ts"))
      .map((name) => ({ file: join(dir, name), text: readFileSync(join(dir, name), "utf8") })),
  );
}

// QA-03: contrast is checked by axe on every screen, so no walker file may switch the rule off,
// either through `disableRules` or through a `rules` option.
test("no walker or oracle source disables color-contrast", () => {
  const sources = walkerSources();
  expect(sources.length, "found the walker sources").toBeGreaterThan(5);
  const switchedOff = [
    /disableRules\s*\([^)]*color-contrast/s,
    /["']?color-contrast["']?\s*:\s*\{[^}]*enabled\s*:\s*false/s,
  ];
  for (const { file, text } of sources) {
    for (const pattern of switchedOff) {
      expect(pattern.test(text), `${file} must not disable color-contrast (${pattern})`).toBe(
        false,
      );
    }
  }
});

for (const lesson of lessons) {
  test.describe(lesson.id, () => {
    const total = lesson.steps.length;
    const quiz = quizKeys(lesson);

    test("pointer pass", async ({ page }) => {
      await pointerPass(page, lesson);
    });

    test("reduced-motion pass", async ({ browser }, testInfo) => {
      const baseURL = testInfo.project.use.baseURL;
      if (!baseURL) throw new Error("the walker config has no baseURL");
      await reducedMotionPass(browser, lesson, baseURL);
    });

    for (const viewport of KEYBOARD_VIEWPORTS) {
      test(`keyboard pass at ${viewport.width} px`, async ({ page }) => {
        await page.setViewportSize(viewport);
        await keyboardPass(page, lesson);
      });
    }

    test("deep link and history replace", async ({ page }) => {
      test.skip(total < 2, "a one-screen lesson has nothing to move to");
      const target = Math.min(2, total - 2);
      const step = lesson.steps[target];
      if (!step) throw new Error("no target step");
      await page.goto(lesson.route);
      await page.goto(`${lesson.route}?step=${step.id}`);
      const heading = page.locator("[data-lesson-step] h2").first();
      if (step.heading !== null) await expect(heading).toHaveText(step.heading);
      await expect(heading, "deep link: focus on the step heading").toBeFocused();
      await expect(page.locator("[data-screen-count]")).toHaveText(screenCount(target, total));

      const before = await page.evaluate(() => history.length);
      if (step.interaction) {
        const oracle = ORACLES[step.interaction.id];
        if (!oracle) throw new Error(`no oracle for ${step.interaction.id}`);
        await oracle.complete(pointerDriver(page), step.interaction.props, { quiz });
      }
      await page.locator('main [data-variant="primary"]').click();
      const next = lesson.steps[target + 1]?.id ?? "";
      await expect(page).toHaveURL(new RegExp(`[?&]step=${next}(&|$)`));
      expect(await page.evaluate(() => history.length), "history replaced, not pushed").toBe(
        before,
      );
      expect(await focusedId(page)).toBe(`step-heading-${next}`);

      await page.getByRole("button", { name: "Back", exact: true }).click();
      await expect(page).toHaveURL(new RegExp(`[?&]step=${step.id}(&|$)`));
      expect(await page.evaluate(() => history.length)).toBe(before);
    });
  });
}
