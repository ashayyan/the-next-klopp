// Interaction drivers and the oracle contract (RESEARCH Pattern 6). An oracle completes one
// interaction twice: once with the pointer and once with the keyboard only. The keyboard driver has
// no click, so a keyboard pass cannot cheat; `tabTo` proves the target is reachable with Tab.
//
// A pointer driver is a mouse, or a finger when `touch` is set (the touch walk, PH-01): oracles go
// through `press`, `pressAt` and `dragPath`, which tap and drag with touch events on a touch driver
// and click and drag with the mouse otherwise, so one oracle serves both.
import type { Locator, Page } from "@playwright/test";
import { TOUCH_LIFT_PX } from "../../src/pitch/drag.ts";

export interface PointerDriver {
  kind: "pointer";
  page: Page;
  /** A finger on a touch screen: taps and touch drags, never mouse events. */
  touch?: boolean;
}

type Key =
  | "Enter"
  | "Space"
  | "ArrowUp"
  | "ArrowDown"
  | "ArrowLeft"
  | "ArrowRight"
  | "Home"
  | "End"
  | "Shift+Tab";

export interface KeyboardDriver {
  kind: "keyboard";
  /**
   * Presses Tab (Shift+Tab when `target` is above the focus) until `target` is `document.activeElement`;
   * fails after `max` presses (default 60).
   * Every focus move inside `<main>` is checked against visual order: the newly focused element may
   * not sit more than 1 px above the previous one, except at 1280 px and wider when focus changes
   * between the centre and reading columns.
   */
  tabTo(target: Locator, max?: number): Promise<void>;
  press(key: Key): Promise<void>;
  type(text: string): Promise<void>;
  /** Read-only queries; there is deliberately no `click`. */
  read: Pick<Page, "getByRole" | "getByText" | "locator">;
}

/** The answer key of one quiz item, from the manifest. */
export type QuizKey = { id: string; answer: string; answerLabel: string };

export interface Oracle<P> {
  complete(d: PointerDriver | KeyboardDriver, props: P, ctx: { quiz: QuizKey[] }): Promise<void>;
  /** `ctx` carries the quiz keys, so an oracle can check the graded result against them. */
  assertDone(page: Page, props: P, ctx?: { quiz: QuizKey[] }): Promise<void>;
}

export function pointerDriver(page: Page): PointerDriver {
  return { kind: "pointer", page };
}

/** A finger: the touch walk's driver (the context has `hasTouch`). */
export function touchDriver(page: Page): PointerDriver {
  return { kind: "pointer", page, touch: true };
}

/** Click with the mouse, or tap with a finger. */
export async function press(
  d: PointerDriver,
  target: Locator,
  options: { position?: { x: number; y: number } } = {},
): Promise<void> {
  if (d.touch) await target.tap(options);
  else await target.click(options);
}

/** Click or tap at a client point. */
export async function pressAt(d: PointerDriver, x: number, y: number): Promise<void> {
  if (d.touch) await d.page.touchscreen.tap(x, y);
  else await d.page.mouse.click(x, y);
}

type Point = { x: number; y: number };

/**
 * One finger on the screen through the Chrome DevTools protocol: touchStart, touchMove steps and
 * touchEnd, so the page sees real touch and pointer events with `pointerType: "touch"` and the
 * browser applies `touch-action` (Playwright's touchscreen API only taps).
 */
export async function touchPath(
  page: Page,
  points: readonly Point[],
  steps = 12,
  /** Hold the finger still this long after touchStart (a long-press that starts a list drag). */
  holdMs = 0,
): Promise<void> {
  const cdp = await page.context().newCDPSession(page);
  try {
    const [first, ...rest] = points;
    if (!first) return;
    const at = (p: Point) => [{ x: Math.round(p.x), y: Math.round(p.y), id: 1 }];
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: at(first) });
    if (holdMs > 0) await page.waitForTimeout(holdMs);
    let from = first;
    for (const to of rest) {
      for (let i = 1; i <= steps; i += 1) {
        const p = {
          x: from.x + ((to.x - from.x) * i) / steps,
          y: from.y + ((to.y - from.y) * i) / steps,
        };
        await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: at(p) });
      }
      from = to;
    }
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  } finally {
    await cdp.detach();
  }
}

/**
 * A drag of a pitch entity from its centre `from` to the client point `to`, where the entity should
 * land. The mouse goes from, a 4 px start move, then to. A finger does the same, but the disc rides
 * TOUCH_LIFT_PX above a finger (PH-03), so the finger ends that far below `to`; the page is first
 * scrolled so the whole finger path is on screen.
 */
export async function dragPath(
  d: PointerDriver,
  from: Point,
  to: Point,
  steps = 12,
): Promise<void> {
  const page = d.page;
  if (!d.touch) {
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(from.x + 4, from.y + 4, { steps: 3 });
    await page.mouse.move(to.x, to.y, { steps });
    await page.mouse.up();
    return;
  }
  const finger = { x: to.x, y: to.y + TOUCH_LIFT_PX };
  const height = page.viewportSize()?.height ?? 0;
  const top = Math.min(from.y, finger.y);
  const bottom = Math.max(from.y, finger.y);
  const margin = 8;
  let dy = 0;
  if (bottom > height - margin) dy = bottom - (height - margin);
  if (top - dy < margin) dy = top - margin;
  if (dy !== 0) {
    // The page may not scroll the whole way (its end): shift by what it really scrolled.
    dy = await page.evaluate(async (by) => {
      const before = window.scrollY;
      window.scrollBy(0, by);
      await new Promise((r) => requestAnimationFrame(() => r(null)));
      return window.scrollY - before;
    }, dy);
  }
  const shift = (p: Point) => ({ x: p.x, y: p.y - dy });
  await touchPath(page, [shift(from), { x: from.x + 4, y: from.y - dy + 4 }, shift(finger)], steps);
}

/** Where the focused element sits: document-relative top, its layout column and a name for errors. */
interface FocusSpot {
  top: number;
  column: "centre" | "reading" | "other";
  name: string;
}

/** The focused element inside `<main>`, or null when focus is elsewhere (top bar, body). */
function focusSpot(page: Page): Promise<FocusSpot | null> {
  return page.evaluate(() => {
    const el = document.activeElement;
    const main = document.querySelector("main");
    if (!el || !main?.contains(el) || el === main) return null;
    const region = el.closest("[data-region]")?.getAttribute("data-region");
    let column: "centre" | "reading" | "other" = "other";
    if (region === "visual") column = "centre";
    else if (
      region === "reading" ||
      region === "tail" ||
      region === "source" ||
      region === "legend"
    )
      column = "reading";
    // A text-only screen puts the step text in the centre columns; its source line and nav stay right.
    const textOnly =
      document.querySelector("[data-screen-kind]")?.getAttribute("data-screen-kind") ===
      "text-only";
    if (textOnly && el.closest("[data-lesson-step]")) column = "centre";
    const label = el.getAttribute("aria-label") ?? el.textContent ?? "";
    return {
      // Document-relative, so scrolling a focused control into view does not read as a jump.
      top: el.getBoundingClientRect().top + window.scrollY,
      column,
      name: `<${el.tagName.toLowerCase()}> ${label.trim().slice(0, 40)}`,
    };
  });
}

/** True when focus crosses between the centre and the reading column (the 1440 two-column layout). */
function columnChange(prev: FocusSpot, next: FocusSpot): boolean {
  const pair = [prev.column, next.column];
  return pair.includes("centre") && pair.includes("reading");
}

/**
 * Visual-order rule for one Tab or Shift+Tab press (05-UI-SPEC "Screen change behaviour"). Forward,
 * the new element may not be more than 1 px above the previous one; backward, not more than 1 px
 * below it. At 1280 px and wider the one allowed jump is between the centre and reading columns.
 */
function orderProblem(
  prev: FocusSpot,
  next: FocusSpot,
  viewportWidth: number,
  backward: boolean,
): string | null {
  const wide = viewportWidth >= 1280;
  if (backward) {
    if (next.top <= prev.top + 1) return null;
    if (wide && columnChange(prev, next)) return null;
    return `Shift+Tab moved down the page: ${prev.name} (top ${Math.round(prev.top)}) to ${next.name} (top ${Math.round(next.top)})`;
  }
  if (next.top >= prev.top - 1) return null;
  if (wide && columnChange(prev, next)) return null;
  return `Tab moved up the page: ${prev.name} (top ${Math.round(prev.top)}) to ${next.name} (top ${Math.round(next.top)})`;
}

/** True when `target` comes before the focused element in the document (so Shift+Tab reaches it). */
function isBefore(target: Locator): Promise<boolean> {
  return target
    .evaluate((el) => {
      const active = document.activeElement;
      if (!active || active === document.body) return false;
      return Boolean(active.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_PRECEDING);
    })
    .catch(() => false);
}

export function keyboardDriver(page: Page): KeyboardDriver {
  const isFocused = (target: Locator) =>
    target.evaluate((el) => el === document.activeElement).catch(() => false);
  return {
    kind: "keyboard",
    async tabTo(target, max = 60) {
      let previous = await focusSpot(page);
      for (let i = 0; i < max; i += 1) {
        if (await isFocused(target)) return;
        // The step heading takes focus after a screen change and sits after the interaction in the
        // document, so a target above the focus is reached with Shift+Tab, never by wrapping round.
        const backward = await isBefore(target);
        await page.keyboard.press(backward ? "Shift+Tab" : "Tab");
        const current = await focusSpot(page);
        if (previous && current) {
          const width = page.viewportSize()?.width ?? 0;
          const problem = orderProblem(previous, current, width, backward);
          if (problem) throw new Error(`keyboard order at ${width} px: ${problem}`);
        }
        previous = current ?? previous;
      }
      if (!(await isFocused(target))) {
        throw new Error(`keyboard: target not reached with Tab after ${max} presses`);
      }
    },
    async press(key) {
      await page.keyboard.press(key);
    },
    async type(text) {
      await page.keyboard.type(text);
    },
    read: {
      getByRole: page.getByRole.bind(page),
      getByText: page.getByText.bind(page),
      locator: page.locator.bind(page),
    },
  };
}
