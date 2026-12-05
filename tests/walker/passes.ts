// The walker's passes, as functions the spec loops over (no lesson name in here):
//   pointerPass      every screen with the mouse: copy, counts, focus, source chips, axe, oracles.
//   reducedMotionPass the pointer walk in a context that asks for reduced motion: nothing animates.
//   keyboardPass     every screen with Tab, Shift+Tab, Enter, Space and arrows only, on the text
//                    versions (`?fallback=1`), at one width; focus must follow visual order.
// The keyboard pass builds only a `KeyboardDriver`, which has no click, so no oracle can pass it by
// clicking (threat T-05-41).
import AxeBuilder from "@axe-core/playwright";
import { type Browser, expect, type Page, test } from "@playwright/test";
import { ctaLabel, screenAnnouncement, screenCount } from "../../src/content/runtime/stages.ts";
import type { LessonStage } from "../../src/schemas/lesson.ts";
import { ORACLES } from "../oracles/index.ts";
import { keyboardDriver, pointerDriver, type QuizKey, touchDriver, touchPath } from "./drivers.ts";
import type { WalkerLesson } from "./manifest.ts";
import {
  animationFramesDuring,
  FRAME_WINDOW_MS,
  installFrameCounter,
  MAX_IDLE_FRAMES,
  runningAnimationNames,
  runningAnimations,
} from "./motion.ts";
import { installPerfObservers, loadBudget, readInteractionLatency } from "./perf.ts";
import { expectStepWords } from "./words.ts";

export const AXE_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

/** The three widths of the keyboard pass, with a matching height. */
export const KEYBOARD_VIEWPORTS = [
  { width: 375, height: 812 },
  { width: 768, height: 1024 },
  { width: 1440, height: 900 },
] as const;

/** The answer keys of a lesson's choice items, from the manifest; pitch items are read by their own oracles. */
export function quizKeys(lesson: WalkerLesson): QuizKey[] {
  return lesson.quiz.flatMap((q) =>
    q.type === "choice"
      ? [{ id: q.id, answer: q.answer, answerLabel: q.answerLabel ?? q.answer }]
      : [],
  );
}

/**
 * A source chip that holds focus (its popover just closed and handed focus back) shows its name
 * tooltip, which can lie over the line below it (the rule card's "Read the official text" link).
 * That tooltip is not part of the resting screen. WCAG 1.4.13 asks a tooltip to be dismissible, so
 * Escape must close it, and this fails if it does not (08-26). Nothing is pressed while a dialog or
 * menu is open, because Escape would close the very popup a caller is measuring.
 */
async function dismissFocusTooltip(page: Page): Promise<void> {
  const open = () =>
    page.evaluate(() => {
      const holder = document.activeElement;
      return (
        holder?.hasAttribute("data-base-ui-tooltip-trigger") === true &&
        document.querySelector('[role="dialog"], [role="menu"]') === null &&
        document.querySelector("[data-side][data-open]") !== null
      );
    });
  if (!(await open())) return;
  await page.keyboard.press("Escape");
  await page.waitForFunction(
    () => document.querySelector("[data-side][data-open]") === null,
    null,
    {
      timeout: 2000,
    },
  );
}

/**
 * Axe reads the resting screen: the pointer parks in the corner (the primary button's hover look is
 * not a screen state; see deferred-items.md) and running CSS transitions finish first.
 *
 * A popup that has just opened has no transition yet: Base UI mounts it with `data-starting-style`
 * (opacity 0) and drops the attribute a frame later, and only then does the CSS transition exist.
 * An empty `getAnimations()` therefore does not mean "settled". Axe reads an opacity-0 dialog as
 * not visible, decides no modal is open, and reports the popup's `aria-hidden` focus guards as
 * `aria-hidden-focus` violations (06-05 glossary flake). So wait for the starting state to leave
 * first, then for the transition it starts.
 */
export async function settle(page: Page): Promise<void> {
  await page.mouse.move(0, 0);
  await dismissFocusTooltip(page);
  await page.waitForFunction(() => document.querySelector("[data-starting-style]") === null);
  await page.evaluate(() =>
    Promise.all(document.getAnimations().map((a) => a.finished.catch(() => undefined))),
  );
}

/**
 * Axe on the screen as it rests, with the WCAG 2.2 AA tags (the tags include the `color-contrast`
 * rule, QA-03). Three things fail: any violation (a contrast failure among them), a `color-contrast`
 * result axe could not decide for a node that holds text (it names the node, so a person can look),
 * and a run in which the contrast rule never ran at all. SVG text is exempt from the second check
 * (axe cannot resolve a background under SVG shapes); `npm run palette` gates those pairs.
 */
export async function expectNoAxeViolations(
  page: Page,
  where: string,
  options: { overlay?: boolean } = {},
): Promise<void> {
  await settle(page);
  const result = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
  expect(
    result.violations.map(
      (v) =>
        `${v.id} (${v.nodes.length} nodes): ${v.nodes[0]?.target.join(" ")} ${JSON.stringify(v.nodes[0]?.any.map((a) => a.data))}`,
    ),
    `${where}: axe violations`,
  ).toEqual([]);
  const contrastRan = [...result.passes, ...result.violations, ...result.incomplete].some(
    (rule) => rule.id === "color-contrast",
  );
  expect(contrastRan, `${where}: the color-contrast rule ran`).toBe(true);
  const undecided: string[] = [];
  for (const rule of result.incomplete.filter((r) => r.id === "color-contrast")) {
    for (const node of rule.nodes) {
      // A popover lies over page text, so axe cannot resolve what is behind it; the popover's own
      // text is measured by `expectDialogContrast` and the text under it was decided without it.
      if (options.overlay && /overlap/.test(node.any[0]?.message ?? "")) continue;
      const selector = node.target.join(" ");
      // A one-character node (a chip numeral) that lies under the popover reports "too short to
      // determine" with a ratio of 0 instead of "overlapped" (axe checks the length second). It is
      // the same case, so skip it only when its box meets the open popover's box (08-26).
      const data = node.any[0]?.data as { messageKey?: string; contrastRatio?: number } | undefined;
      if (
        options.overlay &&
        data?.messageKey === "shortTextContent" &&
        data.contrastRatio === 0 &&
        (await page.evaluate((sel) => {
          const el = document.querySelector(sel);
          const dialog = document.querySelector('[role="dialog"]');
          if (!el || !dialog) return false;
          const a = el.getBoundingClientRect();
          const b = dialog.getBoundingClientRect();
          return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
        }, selector))
      ) {
        continue;
      }
      const holdsText = await page.evaluate((sel) => {
        const el = document.querySelector(sel);
        if (!el) return true;
        // Text drawn inside an SVG (pitch glyph labels, jersey numerals) sits on fills axe cannot
        // resolve; the Phase 4 palette gate (`npm run palette`) decides those pairs from the tokens.
        if (el.closest("svg")) return false;
        return Array.from(el.childNodes).some(
          (c) => c.nodeType === Node.TEXT_NODE && (c.textContent ?? "").trim() !== "",
        );
      }, selector);
      if (!holdsText) continue;
      // axe's overlap heuristic uses bounding boxes, which ignore SVG viewport clipping: a cropped
      // pitch carries invisible clipped-away geometry whose boxes overlap the read-out below it,
      // so axe reports "overlapped" where nothing visible overlaps (08.1-10). Re-verify the claim
      // the way a person would: probe a grid of points over the element's own boxes and ask what a
      // pointer would hit. Anything genuinely covered keeps its undecided verdict.
      const shortSameCause = data?.messageKey === "shortTextContent" && data?.contrastRatio === 0;
      if (/overlap/.test(node.any[0]?.message ?? "") || shortSameCause) {
        const covered = await page.evaluate((sel) => {
          const el = document.querySelector(sel);
          if (!el) return true;
          const rects = Array.from(el.getClientRects());
          let visible = 0;
          for (const r of rects) {
            for (const fx of [0.08, 0.5, 0.92]) {
              for (const fy of [0.2, 0.5, 0.8]) {
                const x = r.x + r.width * fx;
                const y = r.y + r.height * fy;
                if (x < 0 || y < 0 || x > window.innerWidth || y > window.innerHeight) continue;
                visible += 1;
                const hit = document.elementFromPoint(x, y);
                if (hit === null) return true;
                if (hit !== el && !el.contains(hit) && !hit.contains(el)) return true;
              }
            }
          }
          // No visible probe points means the element is outside the viewport: not proven clear.
          return visible === 0 ? true : false;
        }, selector);
        if (!covered) continue;
      }
      if (holdsText) undecided.push(`${selector}: ${node.any[0]?.message ?? "undecided"}`);
    }
  }
  expect(undecided, `${where}: color-contrast could not be decided for text`).toEqual([]);
  if (options.overlay) await expectDialogContrast(page, where);
}

/**
 * Contrast of the open popover's own text, measured from computed colours (a canvas turns any CSS
 * colour into sRGB): every element in the dialog that holds text must reach 4.5:1 (3:1 for large
 * text) against the first opaque background at or above it.
 */
async function expectDialogContrast(page: Page, where: string): Promise<void> {
  const failures = await page.evaluate(() => {
    const dialog = document.querySelector('[role="dialog"]');
    if (!dialog) return ["no dialog is open"];
    const ctx = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
    if (!ctx) return ["no canvas"];
    const rgba = (css: string): [number, number, number, number] => {
      ctx.clearRect(0, 0, 1, 1);
      ctx.fillStyle = "#000";
      ctx.fillStyle = css;
      ctx.fillRect(0, 0, 1, 1);
      const [r = 0, g = 0, b = 0, a = 0] = ctx.getImageData(0, 0, 1, 1).data;
      return [r, g, b, a];
    };
    const lum = ([r, g, b]: number[]) => {
      const f = (c: number) => {
        const v = c / 255;
        return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
      };
      return 0.2126 * f(r ?? 0) + 0.7152 * f(g ?? 0) + 0.0722 * f(b ?? 0);
    };
    const backdrop = (el: Element): [number, number, number, number] => {
      for (let node: Element | null = el; node; node = node.parentElement) {
        const c = rgba(getComputedStyle(node).backgroundColor);
        if (c[3] === 255) return c;
      }
      return rgba(getComputedStyle(document.body).backgroundColor);
    };
    const out: string[] = [];
    for (const el of [dialog, ...Array.from(dialog.querySelectorAll("*"))]) {
      const holdsText = Array.from(el.childNodes).some(
        (c) => c.nodeType === Node.TEXT_NODE && (c.textContent ?? "").trim() !== "",
      );
      if (!holdsText) continue;
      const style = getComputedStyle(el);
      const fg = rgba(style.color);
      const bg = backdrop(el);
      const [a, b] = [lum(fg), lum(bg)];
      const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
      const px = Number.parseFloat(style.fontSize);
      const large = px >= 24 || (px >= 18.66 && Number.parseInt(style.fontWeight, 10) >= 700);
      if (ratio < (large ? 3 : 4.5)) {
        out.push(
          `<${el.tagName.toLowerCase()}> ${(el.textContent ?? "").trim().slice(0, 30)}: ${ratio.toFixed(2)}:1`,
        );
      }
    }
    return out;
  });
  expect(failures, `${where}: popover text contrast`).toEqual([]);
}

/**
 * Source chips (05-09, generic for every lesson): the source line numbers its items 1..n, every
 * chip k names the same source as item k, and each chip opens a dialog with "Open the source"
 * that Escape closes, handing focus back to the chip. Axe runs once with a popover open.
 */
export async function checkSourceChips(page: Page, where: string): Promise<void> {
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
    // The chip before this one still holds focus and shows its name tooltip, which can lie over this
    // chip when it wraps to the next line; Escape closes the tooltip, as a person would.
    await dismissFocusTooltip(page);
    await chip.click();
    const dialog = page.getByRole("dialog");
    await expect(dialog, `${where}: chip ${k} opens its source`).toContainText("Open the source");
    await expect(chip, `${where}: chip ${k} expanded`).toHaveAttribute("aria-expanded", "true");
    if (i === 0) {
      await expectNoAxeViolations(page, `${where} with a source popover open`, { overlay: true });
    }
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
export function focusedId(page: Page): Promise<string> {
  return page.evaluate(() => {
    const el = document.activeElement;
    return el ? el.id || el.tagName.toLowerCase() : "";
  });
}

/** A lesson route with one query parameter added. */
function withQuery(route: string, query: string): string {
  return `${route}${route.includes("?") ? "&" : "?"}${query}`;
}

/** The checks both passes make once the last screen is done: the complete view. */
async function expectCompleteView(page: Page, lesson: WalkerLesson): Promise<void> {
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
}

export async function pointerPass(page: Page, lesson: WalkerLesson): Promise<void> {
  const stages = lesson.steps.map((s) => ({ stage: s.stage as LessonStage }));
  const total = lesson.steps.length;
  const quiz = quizKeys(lesson);
  await installPerfObservers(page);
  await page.goto(lesson.route);
  await expect(page, `${lesson.id}: page title`).toHaveTitle(`${lesson.title} – The Next Klopp`);
  await expect(page.locator("h1"), `${lesson.id}: h1 focused on load`).toBeFocused();
  const nav = page.getByRole("navigation", { name: "Lesson screens" });
  const announcer = page.locator("[data-screen-announcer]");
  await expect(announcer, `${lesson.id}: one polite region`).toHaveAttribute("aria-live", "polite");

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
      expect(await page.evaluate(() => window.scrollY), `${where}: scrolled to the top`).toBe(0);
    }

    await expectStepWords(page, step, where);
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
      await oracle.assertDone(page, step.interaction.props, { quiz });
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

  await expectCompleteView(page, lesson);
  await reportInteractionLatency(page, lesson);
}

/**
 * The whole lesson with a finger on a phone (PH-01): the context of the touch projects has
 * `hasTouch` and `isMobile` at 320, 375 or 430 px wide or in landscape. Each screen: the heading,
 * no sideways scroll, axe, the 44 px rule for the step's own controls, a one-finger swipe that
 * starts on a pitch still scrolls the page (a pitch never traps the scroll), the interaction through
 * the oracle with taps and touch drags, and a tap on the primary action.
 */
export async function touchPass(page: Page, lesson: WalkerLesson): Promise<void> {
  const total = lesson.steps.length;
  const quiz = quizKeys(lesson);
  const d = touchDriver(page);
  await page.goto(lesson.route);
  await expect(page.locator("h1"), `${lesson.id}: h1 focused on load`).toBeFocused();

  for (const [index, step] of lesson.steps.entries()) {
    const where = `${lesson.id} touch step ${index + 1} (${step.id})`;
    const heading = page.locator("[data-lesson-step] h2").first();
    await expect(heading, `${where}: heading`).toBeVisible();
    if (index > 0) await expect(heading, `${where}: focus on the step heading`).toBeFocused();
    await expectNoSidewaysScroll(page, where);
    await expectNoAxeViolations(page, where);
    await expectPitchScrolls(page, where);

    if (step.interaction) {
      const oracle = ORACLES[step.interaction.id];
      if (!oracle) throw new Error(`no oracle for ${step.interaction.id}`);
      await oracle.complete(d, step.interaction.props, { quiz });
      await oracle.assertDone(page, step.interaction.props, { quiz });
      await expectNoSidewaysScroll(page, `${where} after the interaction`);
    }

    await expect(page.locator("[data-screen-count]"), `${where}: screen count`).toHaveText(
      screenCount(index, total),
    );
    const cta = page.locator('main [data-variant="primary"]');
    await expect(cta, `${where}: one primary action`).toHaveCount(1);
    await expectTouchTarget(cta, `${where}: the primary action`);
    await cta.tap();
  }

  await expectCompleteView(page, lesson);
}

/** Nothing on the page is wider than the screen (STYLE.md §6 "Widths": no sideways scroll). */
export async function expectNoSidewaysScroll(page: Page, where: string): Promise<void> {
  const wide = await page.evaluate(() => ({
    scroll: document.documentElement.scrollWidth,
    width: window.innerWidth,
  }));
  expect(
    wide.scroll,
    `${where}: page ${wide.scroll} px wide on a ${wide.width} px screen`,
  ).toBeLessThanOrEqual(wide.width);
}

/** A control outside running text is at least 44 by 44 CSS pixels (STYLE.md §6 "Targets"). */
export async function expectTouchTarget(
  target: ReturnType<Page["locator"]>,
  where: string,
): Promise<void> {
  const box = await target.boundingBox();
  if (!box) throw new Error(`${where}: no box`);
  expect(
    Math.round(Math.min(box.width, box.height)),
    `${where}: ${Math.round(box.width)} by ${Math.round(box.height)} px`,
  ).toBeGreaterThanOrEqual(44);
}

/**
 * A one-finger swipe that starts on a pitch, away from every draggable disc, scrolls the page
 * (PH-01: a pitch never traps the scroll). The swipe is real touch input (`touchPath`, through the
 * DevTools protocol), so the page's `touch-action` and touch listeners decide. Skipped when the screen
 * has no pitch in view or the page cannot scroll at all.
 */
export async function expectPitchScrolls(page: Page, where: string): Promise<void> {
  const pitch = page.locator("main [data-pitch]").first();
  if ((await pitch.count()) === 0 || !(await pitch.isVisible())) return;
  await pitch.scrollIntoViewIfNeeded();
  const room = await page.evaluate(() => ({
    down: document.documentElement.scrollHeight - window.innerHeight - window.scrollY,
    up: window.scrollY,
  }));
  if (room.down < 40 && room.up < 40) return;
  // The finger moves up to scroll the page down, or down to scroll it up. The whole finger path
  // stays on screen (a touch point off screen is dropped), so a finger that moves down starts high
  // on the pitch and one that moves up starts low.
  const fingerDown = room.down < 40;
  const want = Math.min(160, fingerDown ? room.up : room.down);
  const spot = await pitch.evaluate(
    (el, { fingerDown, want }) => {
      const box = el.getBoundingClientRect();
      const top = Math.max(box.top, 0);
      const bottom = Math.min(box.bottom, window.innerHeight);
      const rows = fingerDown ? [0.15, 0.3, 0.5, 0.7] : [0.85, 0.7, 0.5, 0.3];
      // A grid of candidate points on the visible part of the pitch; the first not on a
      // draggable thing, a button or a link, with room on screen for the finger's path.
      for (const fy of rows) {
        for (const fx of [0.5, 0.25, 0.75, 0.1, 0.9]) {
          const x = box.left + box.width * fx;
          const y = top + (bottom - top) * fy;
          const hit = document.elementFromPoint(x, y);
          if (!hit || !el.contains(hit)) continue;
          if (hit.closest("[data-draggable], button, a, [role='slider']")) continue;
          const space = fingerDown ? window.innerHeight - 4 - y : y - 4;
          const travel = Math.min(want, space);
          if (travel < 40) continue;
          return { x: Math.round(x), y: Math.round(y), travel: Math.round(travel) };
        }
      }
      return null;
    },
    { fingerDown, want },
  );
  if (!spot) return;
  const distance = fingerDown ? spot.travel : -spot.travel;
  const before = await page.evaluate(() => window.scrollY);
  await touchPath(page, [spot, { x: spot.x, y: spot.y + distance }], 10);
  // Under load the browser may apply the scroll a few frames after the last touch event: wait for
  // it to start (or the timeout), then for it to stop.
  await expect
    .poll(() => page.evaluate(() => window.scrollY), { timeout: 3000 })
    .not.toBe(before)
    .catch(() => undefined);
  await settleScroll(page);
  const after = await page.evaluate(() => window.scrollY);
  expect(
    Math.abs(after - before),
    `${where}: a swipe on the pitch scrolled the page (${before} to ${after})`,
  ).toBeGreaterThan(20);
  // Back to where the screen started, so the walk goes on as before.
  await page.evaluate((y) => window.scrollTo(0, y), before);
}

/** Waits until the page's scroll position stops changing (a touch scroll may glide on). */
async function settleScroll(page: Page): Promise<void> {
  let last = -1;
  for (let i = 0; i < 40; i += 1) {
    const now = await page.evaluate(
      () => new Promise<number>((r) => setTimeout(() => r(window.scrollY), 50)),
    );
    if (now === last) return;
    last = now;
  }
}

/**
 * Interaction latency: the slowest input event of the pointer pass. Warn only in Phase 5 (a
 * Playwright annotation and a console line); the budget file says when it starts to fail.
 */
async function reportInteractionLatency(page: Page, lesson: WalkerLesson): Promise<void> {
  const budget = loadBudget();
  const slowest = await readInteractionLatency(page);
  const line = `${lesson.id}: slowest input event ${Math.round(slowest)} ms (budget ${budget.interactionLatencyMs} ms)`;
  console.log(line);
  if (slowest <= budget.interactionLatencyMs) return;
  if (budget.interactionLatency === "fail") {
    expect(slowest, line).toBeLessThanOrEqual(budget.interactionLatencyMs);
    return;
  }
  test.info().annotations.push({ type: "warning", description: line });
  console.warn(`WARN ${line}`);
}

/**
 * The whole lesson with the keyboard alone, on the text versions (`?fallback=1`), at the viewport the
 * page already has. Each screen: finish its interaction through the oracle's keyboard branch, run
 * axe, Tab to the primary action and press Enter. Every Tab inside `<main>` is checked against
 * visual order by `tabTo`.
 */
export async function keyboardPass(page: Page, lesson: WalkerLesson): Promise<void> {
  const total = lesson.steps.length;
  const quiz = quizKeys(lesson);
  const d = keyboardDriver(page);
  await page.goto(withQuery(lesson.route, "fallback=1"));
  await expect(page.locator("h1"), `${lesson.id}: h1 focused on load`).toBeFocused();

  for (const [index, step] of lesson.steps.entries()) {
    const where = `${lesson.id} keyboard step ${index + 1} (${step.id})`;
    const heading = page.locator("[data-lesson-step] h2").first();
    await expect(heading, `${where}: heading`).toBeVisible();
    if (index > 0) {
      await expect(heading, `${where}: focus on the step heading`).toBeFocused();
      expect(await page.evaluate(() => window.scrollY), `${where}: scrolled to the top`).toBe(0);
    }
    await expectNoAxeViolations(page, where);

    if (step.interaction) {
      const oracle = ORACLES[step.interaction.id];
      if (!oracle) throw new Error(`no oracle for ${step.interaction.id}`);
      await oracle.complete(d, step.interaction.props, { quiz });
      await oracle.assertDone(page, step.interaction.props, { quiz });
      await expectNoAxeViolations(page, `${where} after the interaction`);
    }

    const cta = page.locator('main [data-variant="primary"]');
    await expect(cta, `${where}: one primary action`).toHaveCount(1);
    await expect(page.locator("[data-screen-count]"), `${where}: screen count`).toHaveText(
      screenCount(index, total),
    );
    await d.tabTo(cta);
    await d.press("Enter");
  }

  await expectCompleteView(page, lesson);
}

/**
 * Fails when anything with a duration above 0 ms is running, naming what moved, or when a
 * requestAnimationFrame loop keeps running while nothing plays (WR-11; frames are counted only in
 * the reduced-motion context, which installs the counter).
 */
export async function expectCalm(page: Page, where: string): Promise<void> {
  expect(await runningAnimations(page), `${where}: running animations under reduced motion`).toBe(
    0,
  );
  expect(await runningAnimationNames(page), `${where}: nothing moves`).toEqual([]);
  const frames = await animationFramesDuring(page);
  expect(
    frames,
    `${where}: ${frames} animation frames ran in ${FRAME_WINDOW_MS} ms under reduced motion; a JS animation loop is still running`,
  ).toBeLessThanOrEqual(MAX_IDLE_FRAMES);
}

/**
 * The lesson walked with the pointer in a context that asks for reduced motion. Nothing may run
 * with a duration above 0 ms on load, after each interaction, and with a source popover open; a
 * scene-playback clock starts Stepped. Axe runs on every screen too. `baseURL` is the walker server
 * (a context made by `browser.newContext` does not inherit it).
 */
export async function reducedMotionPass(
  browser: Browser,
  lesson: WalkerLesson,
  baseURL: string,
): Promise<void> {
  const context = await browser.newContext({ baseURL, reducedMotion: "reduce" });
  await installFrameCounter(context);
  try {
    const page = await context.newPage();
    const quiz = quizKeys(lesson);
    await page.goto(lesson.route);
    await expect(page.locator("h1"), `${lesson.id}: h1 focused on load`).toBeFocused();
    await expectCalm(page, `${lesson.id} on load`);

    for (const [index, step] of lesson.steps.entries()) {
      const where = `${lesson.id} reduced motion, step ${index + 1} (${step.id})`;
      await expect(
        page.locator("[data-lesson-step] h2").first(),
        `${where}: heading`,
      ).toBeVisible();
      await expectCalm(page, where);
      await expectNoAxeViolations(page, where);

      const chip = page.locator("[data-source-chip]").first();
      if ((await chip.count()) > 0) {
        await chip.click();
        const dialog = page.getByRole("dialog");
        await expect(dialog, `${where}: a source popover opens`).toContainText("Open the source");
        await expectCalm(page, `${where} with a source popover open`);
        await expectNoAxeViolations(page, `${where} with a source popover open`, { overlay: true });
        await page.keyboard.press("Escape");
        await expect(dialog, `${where}: Escape closes the popover`).toHaveCount(0);
        await expectCalm(page, `${where} after the popover closes`);
      }

      if (step.interaction) {
        const oracle = ORACLES[step.interaction.id];
        if (!oracle) throw new Error(`no oracle for ${step.interaction.id}`);
        if (step.interaction.id === "scene-playback") {
          await expect(
            page.locator('[data-interaction="scene-playback"] [data-scene-playback="ready"]'),
            `${where}: playback starts Stepped`,
          ).toHaveAttribute("data-motion", "stepped");
        }
        await oracle.complete(pointerDriver(page), step.interaction.props, { quiz });
        await oracle.assertDone(page, step.interaction.props, { quiz });
        await expectCalm(page, `${where} after the interaction`);
        await expectNoAxeViolations(page, `${where} after the interaction`);
      }
      await page.locator('main [data-variant="primary"]').click();
    }
    await expect(page.locator("[data-lesson-complete]"), `${lesson.id}: finished`).toBeVisible();
    await expectCalm(page, `${lesson.id} complete view`);
  } finally {
    await context.close();
  }
}
