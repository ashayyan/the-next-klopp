// Duration guard (DESIGN.md §3.6, STYLE.md §5 and §9): motion durations and easings are tokens. No
// millisecond or second literal may appear in a CSS `transition` or `animation`, a Tailwind duration,
// delay or arbitrary animation, or a motion `duration`/`delay` in code, outside the generated token
// files. Code that needs a number reads the token through src/ui/motion.ts. Zero is allowed: it is
// the reduced-motion rule ("every duration is 0 ms") and a `var(--x, 0ms)` fallback.
//
// Timers that are not motion (an announcement debounce, an autosave delay, the scene clock's frame
// clamp) are logic, not a transition, and are outside this guard.
import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

const root = join(import.meta.dirname, "..", "..");
const SRC = join(root, "src");

/** Files the guard skips, each with its reason. */
const EXEMPT: Record<string, string> = {
  "src/styles/tokens.css":
    "generated from the DESIGN.md tokens block: the one place durations live",
  "src/routes/dev-review-fixture.tsx":
    "a deliberate anti-pattern page that the review:screens checks must catch (transition: all 200ms)",
};
const EXEMPT_DIRS = [
  // Generated scoped token files of the Phase 10 directions (build-tokens output).
  "src/routes/dev-directions/tokens/",
];

/** A non-zero duration: 160ms, 0.2s, .5s (not 0ms, 0s or a bare number). */
const NONZERO = String.raw`(?<![A-Za-z0-9.#-])(?:0*[1-9]\d*(?:\.\d+)?|0*\.\d*[1-9]\d*|0+\.\d*[1-9]\d*)m?s(?![A-Za-z0-9])`;

const RULES: { id: string; re: RegExp }[] = [
  // transition: opacity 200ms … / animation-duration: 1s / style={{ transition: "… 160ms" }}
  {
    id: "css-transition-or-animation",
    re: new RegExp(
      String.raw`\b(?:transition|animation)(?:-duration|-delay)?\s*:\s*[^;{}\n]*?${NONZERO}`,
      "i",
    ),
  },
  // Tailwind: duration-300, delay-150, duration-[200ms], animate-[spin_1s_linear]
  { id: "tailwind-duration", re: /\b(?:duration|delay)-(?:\d+\b|\[[^\]]*\d)/ },
  {
    id: "tailwind-arbitrary-motion",
    re: new RegExp(String.raw`\b(?:animate|transition)-\[[^\]]*?${NONZERO}`),
  },
  // motion/react, dnd-kit or WAAPI options: { duration: 0.3 } / { delay: 120 }
  { id: "motion-option", re: /\b(?:duration|delay)\s*:\s*0*(?:[1-9]\d*(?:\.\d+)?|\.\d*[1-9])\b/ },
  // A literal easing curve in code or CSS instead of --ease-ui / --ease-morph.
  { id: "easing-literal", re: /cubic-bezier\(\s*-?\d/ },
];

function walk(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else if (/\.(?:ts|tsx|css)$/.test(entry.name) && !/\.test\.tsx?$/.test(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

const posix = (p: string): string => p.replaceAll("\\", "/");

/** Every rule hit in one file's text, as "line: rule: text". Comments are not code and are skipped. */
function durationLiterals(text: string): string[] {
  const hits: string[] = [];
  let inBlock = false;
  text.split("\n").forEach((raw, i) => {
    let line = raw;
    if (inBlock) {
      const end = line.indexOf("*/");
      if (end < 0) return;
      line = line.slice(end + 2);
      inBlock = false;
    }
    line = line.replace(/\/\*.*?\*\//g, "");
    const open = line.indexOf("/*");
    if (open >= 0) {
      line = line.slice(0, open);
      inBlock = true;
    }
    line = line.replace(/(^|[^:"'`])\/\/.*$/, "$1");
    for (const rule of RULES) {
      if (rule.re.test(line)) hits.push(`${i + 1}: ${rule.id}: ${raw.trim()}`);
    }
  });
  return hits;
}

describe("the duration guard's rules", () => {
  it("catches literal durations and easings in CSS, Tailwind and code", () => {
    for (const bad of [
      "  transition: opacity 200ms ease;",
      "  animation: spin 1s linear infinite;",
      "  transition-duration: .3s;",
      'style={{ transition: "transform 160ms" }}',
      'className="transition-opacity duration-300"',
      'className="delay-150"',
      'className="duration-[250ms]"',
      'className="animate-[draw-in_400ms_ease_both]"',
      "transition: { duration: 0.3 }",
      "{ duration: 160, easing }",
      'const e = "cubic-bezier(0.2, 0, 0, 1)";',
    ]) {
      expect(durationLiterals(bad), bad).not.toEqual([]);
    }
  });

  it("passes token references, zero and comments", () => {
    for (const ok of [
      "  transition-duration: 0ms !important;",
      "  animation-delay: var(--rb-delay, 0ms);",
      "  animation: rb-draw var(--duration-morph) var(--ease-ui) both;",
      'className="transition-opacity duration-(--duration-ui) ease-(--ease-ui)"',
      'className="animate-[draw-in_var(--duration-draw)_var(--ease-ui)_both]"',
      'transition: "transform var(--duration-ui) var(--ease-ui)",',
      '{ duration: durationMs("ui"), easing: easing("ui") }',
      "duration: number;",
      "// a 160 ms slide, documented",
      "/* transition: opacity 200ms */",
      "const m = /cubic-bezier\\(([^)]*)\\)/.exec(value);",
    ]) {
      expect(durationLiterals(ok), ok).toEqual([]);
    }
  });
});

describe("no duration literal outside the tokens (DESIGN.md §3.6)", () => {
  it("finds none in src/", () => {
    const offenders: string[] = [];
    for (const file of walk(SRC)) {
      const rel = posix(relative(root, file));
      if (EXEMPT[rel] !== undefined || EXEMPT_DIRS.some((d) => rel.startsWith(d))) continue;
      for (const hit of durationLiterals(readFileSync(file, "utf8").replaceAll("\r\n", "\n"))) {
        offenders.push(`${rel}:${hit}`);
      }
    }
    expect(offenders).toEqual([]);
  });

  it("names a reason for every exempt file", () => {
    for (const [file, reason] of Object.entries(EXEMPT)) {
      expect(reason.length, file).toBeGreaterThan(20);
    }
  });
});
