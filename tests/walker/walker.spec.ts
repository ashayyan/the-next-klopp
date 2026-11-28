// One spec for every lesson: reads content/lesson-manifest.json, so a lesson needs no test code.
// Pointer pass: open the route, and on each screen check the h2 against the manifest heading, run
// axe (zero violations), complete the step's interaction through its oracle, then press the primary
// button. The CTA copy, the screen count and Back are checked on every screen against the frame's
// own wording rules (src/content/runtime/stages.ts); after each screen change focus is on the new
// step heading and the polite region announces the screen. The complete view is checked with axe.
// A deep-link pass opens the third screen by `?step=` and checks history replace.
// Keyboard, reduced-motion and performance passes arrive in 05-14 and 05-15.
import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { ctaLabel, screenAnnouncement, screenCount } from "../../src/content/runtime/stages.ts";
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

async function expectNoAxeViolations(page: Page, where: string): Promise<void> {
  await settle(page);
  const { violations } = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
  expect(
    violations.map(
      (v) =>
        `${v.id} (${v.nodes.length} nodes): ${v.nodes[0]?.target.join(" ")} ${JSON.stringify(v.nodes[0]?.any.map((a) => a.data))}`,
    ),
    `${where}: axe violations`,
  ).toEqual([]);
}

/**
 * Source chips (05-09, generic for every lesson): the source line numbers its items 1..n, every
 * chip k names the same source as item k, and each chip opens a dialog with "Open the source"
 * that Escape closes, handing focus back to the chip. Axe runs once with a popover open.
 */
async function checkSourceChips(page: Page, where: string): Promise<void> {
  // Data-bound stats and scene stills settle to their data: the walked build ships public/data.
  await expect(
    page.locator('[data-stat]:not([data-status="ready"])'),
    `${where}: every data-bound stat shows its value`,
  ).toHaveCount(0);
  await expect(
    page.locator('[data-scene-still="loading"], [data-scene-still="error"]'),
    `${where}: every scene still is drawn`,
  ).toHaveCount(0);
  const items = await page.locator("[data-source-line] li").evaluateAll((els) =>
    els.map((el) => ({
      n: el.getAttribute("data-source-item"),
      cite: el.getAttribute("data-cite"),
    })),
  );
  expect(
    items.map((item) => item.n),
    `${where}: source line numbered in order`,
  ).toEqual(items.map((_, i) => String(i + 1)));
  const chips = page.locator("[data-source-chip]");
  const total = await chips.count();
  for (let i = 0; i < total; i++) {
    const chip = chips.nth(i);
    const k = Number(await chip.getAttribute("data-source-chip"));
    const item = items[k - 1];
    expect(item, `${where}: chip ${i + 1} (number ${k}) has a source-line item`).toBeDefined();
    expect(await chip.getAttribute("data-cite"), `${where}: chip ${k} names item ${k}`).toBe(
      item?.cite,
    );
    await expect(chip, `${where}: chip ${i + 1} numeral`).toHaveText(String(k));
    await chip.click();
    const dialog = page.getByRole("dialog");
    await expect(dialog, `${where}: chip ${k} opens its source`).toContainText("Open the source");
    await expect(chip, `${where}: chip ${k} expanded`).toHaveAttribute("aria-expanded", "true");
    if (i === 0) await expectNoAxeViolations(page, `${where} with a source popover open`);
    await page.keyboard.press("Escape");
    await expect(dialog, `${where}: Escape closes chip ${k}`).toHaveCount(0);
    await expect(chip, `${where}: focus back on chip ${k}`).toBeFocused();
  }
}

/** The number of visible primary buttons on the page. */
function visiblePrimaries(page: Page): Promise<number> {
  return page.locator('[data-variant="primary"]:visible').count();
}

/** The `id` of the focused element, or its tag name when it has none. */
function focusedId(page: Page): Promise<string> {
  return page.evaluate(() => {
    const el = document.activeElement;
    return el ? el.id || el.tagName.toLowerCase() : "";
  });
}

test("the manifest has lessons to walk", () => {
  expect(
    lessons.length,
    "no fixture or shippable lesson in content/lesson-manifest.json",
  ).toBeGreaterThan(0);
});

for (const lesson of lessons) {
  test.describe(lesson.id, () => {
    const stages = lesson.steps.map((s) => ({ stage: s.stage as LessonStage }));
    const total = lesson.steps.length;
    const quiz: QuizKey[] = lesson.quiz.map((q) => ({
      id: q.id,
      answer: q.answer,
      answerLabel: q.answerLabel ?? q.answer,
    }));

    test("pointer pass", async ({ page }) => {
      await page.goto(lesson.route);
      await expect(page, `${lesson.id}: page title`).toHaveTitle(
        `${lesson.title} – The Next Klopp`,
      );
      await expect(page.locator("h1"), `${lesson.id}: h1 focused on load`).toBeFocused();
      const nav = page.getByRole("navigation", { name: "Lesson screens" });
      const announcer = page.locator("[data-screen-announcer]");
      await expect(announcer, `${lesson.id}: one polite region`).toHaveAttribute(
        "aria-live",
        "polite",
      );

      for (const [index, step] of lesson.steps.entries()) {
        const where = `${lesson.id} step ${index + 1} (${step.id})`;
        const heading = page.locator("[data-lesson-step] h2").first();
        await expect(heading, `${where}: heading`).toBeVisible();
        if (step.heading !== null) {
          await expect(heading, `${where}: heading text`).toHaveText(step.heading);
        }
        if (index > 0) {
          await expect(heading, `${where}: focus on the step heading`).toBeFocused();
          const text = (await heading.textContent()) ?? "";
          await expect(announcer, `${where}: announcement`).toHaveText(
            screenAnnouncement(step.stage as LessonStage, index, total, text),
          );
          expect(await page.evaluate(() => window.scrollY), `${where}: scrolled to the top`).toBe(
            0,
          );
        }

        await expectNoAxeViolations(page, where);
        await checkSourceChips(page, where);

        if (step.interaction) {
          const oracle = ORACLES[step.interaction.id];
          if (!oracle) throw new Error(`no oracle for ${step.interaction.id}`);
          // One accent fill at a time: the interaction's commit button, or the step CTA, never both.
          expect(
            await visiblePrimaries(page),
            `${where}: at most one primary before the answer`,
          ).toBeLessThanOrEqual(1);
          await oracle.complete(pointerDriver(page), step.interaction.props, { quiz });
          await oracle.assertDone(page, step.interaction.props);
          expect(await visiblePrimaries(page), `${where}: one primary after the answer`).toBe(1);
          await expectNoAxeViolations(page, `${where} after the interaction`);
        }

        await expect(nav.locator("[data-screen-count]"), `${where}: screen count`).toHaveText(
          screenCount(index, total),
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

      const complete = page.locator("[data-lesson-complete]");
      await expect(complete, `${lesson.id}: finished state`).toBeVisible();
      const finished = complete.getByRole("heading", { level: 2, name: "Lesson finished" });
      await expect(finished, `${lesson.id}: complete heading focused`).toBeFocused();
      await expect(complete, `${lesson.id}: finished line`).toContainText(
        `You finished “${lesson.title}”.`,
      );
      await expect(
        page.locator('[data-step-rail] li[data-status="complete"]'),
        `${lesson.id}: all seven rail positions complete`,
      ).toHaveCount(7);
      await expect(
        page.locator('main [data-variant="primary"]'),
        `${lesson.id}: one next action`,
      ).toHaveCount(1);
      await expectNoAxeViolations(page, `${lesson.id} complete view`);
    });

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
