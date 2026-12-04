// Motion tokens for code that needs a number (DESIGN.md §3.6, STYLE.md §5). CSS reads the variables
// directly (`duration-(--duration-ui)`, `var(--ease-ui)`); a library that animates through the Web
// Animations API (dnd-kit) or a clock that steps in JavaScript cannot read `var()`, so it asks here.
// The values come from the generated tokens on the document, never from a literal in code: the
// duration guard (src/styles/motion.test.ts) fails on a millisecond literal in motion code.

export type DurationToken = "press" | "ui" | "panel" | "draw" | "morph" | "scene" | "stagger-line";
export type EaseToken = "ui" | "morph";

/** The CSS custom property that holds a duration token. */
export function durationVar(name: DurationToken): string {
  return name === "stagger-line" ? "--stagger-line" : `--duration-${name}`;
}

/** Reads a CSS duration ("640ms" or "0.64s") as milliseconds; anything unreadable gives `fallback`. */
export function parseDurationMs(value: string, fallback = 0): number {
  const v = value.trim();
  const n = Number.parseFloat(v);
  if (!Number.isFinite(n)) return fallback;
  return v.endsWith("ms") ? n : v.endsWith("s") ? n * 1000 : n;
}

function rootValue(property: string, el?: Element): string {
  if (typeof window === "undefined" || typeof window.getComputedStyle !== "function") return "";
  const target = el ?? (typeof document === "undefined" ? undefined : document.documentElement);
  return target === undefined ? "" : window.getComputedStyle(target).getPropertyValue(property);
}

/**
 * A duration token in milliseconds, read from the element (default: the document root). Without a
 * DOM or the tokens stylesheet it is 0 ms: motion is then instant, which is also the reduced-motion
 * end state, so nothing waits on an animation that never runs.
 */
export function durationMs(name: DurationToken, el?: Element): number {
  return parseDurationMs(rootValue(durationVar(name), el), 0);
}

/** An easing token as a CSS timing function (`cubic-bezier(...)`); `linear` without the tokens. */
export function easing(name: EaseToken, el?: Element): string {
  const v = rootValue(`--ease-${name}`, el).trim();
  return v === "" ? "linear" : v;
}
