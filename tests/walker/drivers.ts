// Interaction drivers and the oracle contract (RESEARCH Pattern 6). An oracle completes one
// interaction twice: once with the pointer and once with the keyboard only. The keyboard driver has
// no click, so a keyboard pass cannot cheat; `tabTo` proves the target is reachable with Tab.
import type { Locator, Page } from "@playwright/test";

export interface PointerDriver {
  kind: "pointer";
  page: Page;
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
