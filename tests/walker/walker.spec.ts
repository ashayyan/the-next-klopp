// One spec for every lesson: reads content/lesson-manifest.json, so a lesson needs no test code.
// Pointer pass: open the route, and on each screen check the h2 against the manifest heading, run
// axe (zero violations), complete the step's interaction through its oracle, then press the primary
// button. The CTA copy, the screen count and Back are checked on every screen against the frame's
// own wording rules (src/content/runtime/stages.ts). Keyboard, reduced-motion and performance passes
// arrive in 05-14 and 05-15.
import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { ctaLabel, screenCount } from "../../src/content/runtime/stages.ts";
import type { LessonStage } from "../../src/schemas/lesson.ts";
import { ORACLES } from "../oracles/index.ts";
import { pointerDriver, type QuizKey } from "./drivers.ts";
import { walkedLessons } from "./manifest.ts";

const AXE_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const lessons = walkedLessons();

/**
 * Axe reads the resting screen: the pointer parks in the corner (the primary button's hover look is
 * not a screen state; see deferred-items.md) and running CSS transitions finish first.
 */
async function settle(page: Page): Promise<void> {
  await page.mouse.move(0, 0);
  await page.evaluate(() =>
    Promise.all(document.getAnimations().map((a) => a.finished.catch(() => undefined))),
  );
}

test("the manifest has lessons to walk", () => {
  expect(
    lessons.length,
    "no fixture or shippable lesson in content/lesson-manifest.json",
  ).toBeGreaterThan(0);
});

for (const lesson of lessons) {
  test.describe(lesson.id, () => {
    test("pointer pass", async ({ page }) => {
      const quiz: QuizKey[] = lesson.quiz.map((q) => ({
        id: q.id,
        answer: q.answer,
        answerLabel: q.answerLabel ?? q.answer,
      }));
      await page.goto(lesson.route);
      const stages = lesson.steps.map((s) => ({ stage: s.stage as LessonStage }));
      const nav = page.getByRole("navigation", { name: "Lesson screens" });

      for (const [index, step] of lesson.steps.entries()) {
        const where = `${lesson.id} step ${index + 1} (${step.id})`;
        const heading = page.locator("[data-lesson-step] h2").first();
        await expect(heading, `${where}: heading`).toBeVisible();
        if (step.heading !== null) {
          await expect(heading, `${where}: heading text`).toHaveText(step.heading);
        }

        await settle(page);
        const { violations } = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
        expect(
          violations.map(
            (v) =>
              `${v.id} (${v.nodes.length} nodes): ${v.nodes[0]?.target.join(" ")} ${JSON.stringify(v.nodes[0]?.any.map((a) => a.data))}`,
          ),
          `${where}: axe violations`,
        ).toEqual([]);

        if (step.interaction) {
          const oracle = ORACLES[step.interaction.id];
          if (!oracle) throw new Error(`no oracle for ${step.interaction.id}`);
          await oracle.complete(pointerDriver(page), step.interaction.props, { quiz });
          await oracle.assertDone(page, step.interaction.props);
        }

        await expect(nav.locator("[data-screen-count]"), `${where}: screen count`).toHaveText(
          screenCount(index, lesson.steps.length),
        );
        await expect(
          nav.getByRole("button", { name: "Back", exact: true }),
          `${where}: Back`,
        ).toHaveCount(index === 0 ? 0 : 1);
        const cta = page.locator('main [data-variant="primary"]');
        await expect(cta, `${where}: one primary action`).toHaveCount(1);
        await expect(cta, `${where}: CTA copy`).toHaveText(ctaLabel(stages, index));
        await cta.click();
      }

      await expect(
        page.locator("[data-lesson-complete]"),
        `${lesson.id}: finished state`,
      ).toBeVisible();
    });
  });
}
