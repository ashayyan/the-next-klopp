// @vitest-environment node
// D-40 copy lint (PROG-05): no learner-facing string of the app's own shell, progress, review and
// lesson-runtime code may frame progress as a streak, a missed day, something overdue, behind, a
// backlog or something to catch up on. Repo-owned and run by `npm test`; nothing else enforces it.
//
// Scope (06-RESEARCH Q6, orchestrator resolution 6): `src/routes` (outside the dev-only `dev*`
// routes, whose gallery demos hold football prose such as "a missed step"), `src/ui`,
// `src/progress`, `src/content/runtime` and `src/interactions`. Lesson content under `content/` is
// not scanned: "missed" and "behind" are legitimate football words there. Test files are skipped
// because they assert on these words, and `src/progress/no-streak.ts` is skipped because it is the
// key collector of the no-streak model test and holds the pattern itself.
//
// The scan reads three kinds of text after comments are removed: string literals, template literal
// text and JSX text between tags. Identifiers are not text, so `missedCount` is not a hit.
import { readdirSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { describe, expect, it } from "vitest";

/** The eight banned phrases of UI-SPEC "Copywriting Contract" (D-40), matched case-insensitively. */
const BANNED_PHRASES: readonly { phrase: string; pattern: RegExp }[] = [
  { phrase: "missed", pattern: /\bmissed\b/i },
  { phrase: "streak", pattern: /\bstreaks?\b/i },
  { phrase: "overdue", pattern: /\boverdue\b/i },
  { phrase: "behind", pattern: /\bbehind\b/i },
  { phrase: "in a row", pattern: /\bin\s+a\s+row\b/i },
  // Both apostrophe forms: the straight one and the typographic one the app uses in copy.
  { phrase: "you haven't", pattern: /\byou\s+haven['’]t\b/i },
  { phrase: "backlog", pattern: /\bbacklog\b/i },
  { phrase: "catch up", pattern: /\bcatch\s+up\b/i },
];

interface CopyHit {
  phrase: string;
  file: string;
  line: number;
}

/** The terminal line of one hit (UI-SPEC "Terminal copy"). */
const copyLintLine = (hit: CopyHit): string =>
  `copy-lint: “${hit.phrase}” in ${hit.file}:${hit.line} is a banned progress phrase. Say what the learner can do next instead.`;

interface TextToken {
  text: string;
  /** 1-based line of the first character of `text`. */
  line: number;
}

const newlines = (s: string): number => (s.match(/\n/g) ?? []).length;
const blank = (s: string): string => s.replace(/[^\n]/g, " ");
/** A `/` after one of these starts a regular expression, not a division. */
const REGEX_BEFORE = /[(,=:[!&|?{};]$|(?:^|[^\w$.])return$/;

/**
 * String literal text, template literal text and JSX text of a TypeScript or TSX source, with the
 * comments left out. A small scanner, not a parser: enough for this repo's code, and the
 * self-tests below pin the cases it must get right.
 */
function textTokens(source: string): TextToken[] {
  const tokens: TextToken[] = [];
  /** The code outside strings and comments, strings blanked to spaces, so JSX text can be found. */
  let residual = "";
  let line = 1;
  let i = 0;
  let depth = 0;
  /** Brace depths at which a `${` opened inside a template literal. */
  const templates: number[] = [];

  // Called with `i` just after the opening backtick or the closing brace of a `${}`.
  const readTemplate = () => {
    const startLine = line;
    let text = "";
    while (i < source.length) {
      const c = source[i] as string;
      if (c === "\\") {
        text += source.slice(i, i + 2);
        i += 2;
        continue;
      }
      if (c === "`") {
        tokens.push({ text, line: startLine });
        residual += blank(`${text}\``);
        i += 1;
        line += newlines(text);
        return;
      }
      if (c === "$" && source[i + 1] === "{") {
        tokens.push({ text, line: startLine });
        residual += blank(`${text}\${`);
        line += newlines(text);
        templates.push(depth);
        depth += 1;
        i += 2;
        return;
      }
      text += c;
      i += 1;
    }
    tokens.push({ text, line: startLine });
    line += newlines(text);
  };

  while (i < source.length) {
    const c = source[i] as string;
    const next = source[i + 1];
    if (c === "/" && next === "/") {
      const end = source.indexOf("\n", i);
      i = end === -1 ? source.length : end;
      continue;
    }
    if (c === "/" && next === "*") {
      const end = source.indexOf("*/", i + 2);
      const stop = end === -1 ? source.length : end + 2;
      const comment = source.slice(i, stop);
      residual += blank(comment);
      line += newlines(comment);
      i = stop;
      continue;
    }
    if (c === '"' || c === "'") {
      // A string ends on its own line. An apostrophe with no partner is JSX text ("Don't ..."), not a string.
      let j = i + 1;
      while (j < source.length && source[j] !== c && source[j] !== "\n") {
        j += source[j] === "\\" ? 2 : 1;
      }
      if (source[j] === c) {
        tokens.push({ text: source.slice(i + 1, j), line });
        residual += blank(source.slice(i, j + 1));
        i = j + 1;
        continue;
      }
    }
    if (c === "`") {
      i += 1;
      readTemplate();
      continue;
    }
    if (c === "/" && REGEX_BEFORE.test(residual.replace(/\s+$/, "").slice(-8))) {
      let j = i + 1;
      let inClass = false;
      while (j < source.length && source[j] !== "\n") {
        const d = source[j] as string;
        if (d === "\\") j += 1;
        else if (d === "[") inClass = true;
        else if (d === "]") inClass = false;
        else if (d === "/" && !inClass) break;
        j += 1;
      }
      if (source[j] === "/") {
        residual += blank(source.slice(i, j + 1));
        i = j + 1;
        continue;
      }
    }
    if (c === "{") depth += 1;
    if (c === "}") {
      if (templates.length > 0 && templates[templates.length - 1] === depth - 1) {
        templates.pop();
        depth -= 1;
        residual += " ";
        i += 1;
        readTemplate();
        continue;
      }
      depth -= 1;
    }
    if (c === "\n") line += 1;
    residual += c;
    i += 1;
  }

  // JSX text: what sits between `>` and `<` with no braces, in the code that is left.
  const jsx = /(?<=>)[^<>{}]+(?=<)/g;
  for (let m = jsx.exec(residual); m !== null; m = jsx.exec(residual)) {
    if (m[0].trim() === "") continue;
    tokens.push({ text: m[0], line: 1 + newlines(residual.slice(0, m.index)) });
  }
  return tokens;
}

/** Every banned phrase in the learner-facing text of one source file. */
function scanSource(file: string, source: string): CopyHit[] {
  const hits: CopyHit[] = [];
  for (const token of textTokens(source)) {
    for (const { phrase, pattern } of BANNED_PHRASES) {
      const match = pattern.exec(token.text);
      if (!match) continue;
      hits.push({ phrase, file, line: token.line + newlines(token.text.slice(0, match.index)) });
    }
  }
  return hits.sort((a, b) => a.line - b.line);
}

/** The folders of the scan, relative to the repo root. */
const SCANNED = [
  "src/routes",
  "src/ui",
  "src/progress",
  "src/content/runtime",
  "src/interactions",
  // The Watch Gym player and its copy (08-08, UI-SPEC Copywriting "Decided").
  "src/watch-gym",
] as const;

const SKIPPED_FILES = new Set(["src/progress/no-streak.ts"]);

/** True for a file the scan reads: app source, not a test, not dev-only, not the key collector. */
function isScanned(path: string): boolean {
  const p = path.split(sep).join("/");
  if (!/\.(ts|tsx)$/.test(p) || /\.test\.(ts|tsx)$/.test(p) || p.endsWith(".d.ts")) return false;
  if (SKIPPED_FILES.has(p)) return false;
  return !/^src\/routes\/dev[^/]*(\/|\.tsx?$)/.test(p);
}

function walk(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    return entry.isDirectory() ? walk(path) : [path];
  });
}

/** The banned phrases in the real folders. */
function scanRepo(root = process.cwd()): CopyHit[] {
  return SCANNED.flatMap((dir) => walk(join(root, dir)))
    .map((path) => relative(root, path).split(sep).join("/"))
    .filter(isScanned)
    .flatMap((file) => scanSource(file, readFileSync(join(root, file), "utf8")));
}

describe("copy-lint scanner", () => {
  it("reports a planted string literal with the exact line and its file:line", () => {
    const hits = scanSource("src/routes/planted.tsx", 'export const note = "You missed 3 days";\n');
    expect(hits).toEqual([{ phrase: "missed", file: "src/routes/planted.tsx", line: 1 }]);
    expect(hits.map(copyLintLine)).toEqual([
      "copy-lint: “missed” in src/routes/planted.tsx:1 is a banned progress phrase. Say what the learner can do next instead.",
    ]);
  });

  it("does not report the same words inside // and /* */ comments", () => {
    const source = [
      "// You missed 3 days, keep your streak",
      "/* overdue backlog",
      "   catch up */",
      "export const ok = 1; // behind schedule",
      "const x = {/* in a row */ 1};",
    ].join("\n");
    expect(scanSource("a.tsx", source)).toEqual([]);
  });

  it("reports JSX text, case-insensitively, with its line", () => {
    const source = "export const A = () => (\n  <p>\n    Catch up now\n  </p>\n);\n";
    expect(scanSource("a.tsx", source)).toEqual([{ phrase: "catch up", file: "a.tsx", line: 3 }]);
  });

  it("reports an apostrophe in JSX text and both apostrophe forms of you haven't", () => {
    expect(scanSource("a.tsx", "<p>Don't break your streak</p>").map((h) => h.phrase)).toEqual([
      "streak",
    ]);
    expect(scanSource("a.ts", 'const a = "You haven\'t started";').map((h) => h.phrase)).toEqual([
      "you haven't",
    ]);
    expect(scanSource("a.ts", "const a = `You haven’t started`;").map((h) => h.phrase)).toEqual([
      "you haven't",
    ]);
  });

  it("reads the text parts of template literals, including nested ones", () => {
    // biome-ignore lint/suspicious/noTemplateCurlyInString: the source under test is a template literal
    const source = "const a = `${count} days in a row ${b ? `behind` : 'ok'}`;";
    expect(scanSource("a.ts", source).map((h) => h.phrase)).toEqual(["in a row", "behind"]);
  });

  it("reports each of the eight phrases", () => {
    const words = [
      "missed",
      "streak",
      "overdue",
      "behind",
      "in a row",
      "you haven't",
      "backlog",
      "catch up",
    ];
    for (const word of words) {
      const hits = scanSource("a.ts", `const a = "x ${word} y";`.replace("'", "’"));
      expect(
        hits.map((h) => h.phrase),
        word,
      ).toEqual([word]);
    }
  });

  it("does not read identifiers, regular expressions or whole other words", () => {
    const source = [
      "const missedCount = 1;",
      "const rows = a.replace(/missed|streak/g, 'x');",
      'const s = "a streaky pitch is not a phrase";',
      'const t = "backlogged";',
    ].join("\n");
    expect(scanSource("a.ts", source)).toEqual([]);
  });

  it("skips tests, dev routes and the key collector, and reads the real folders", () => {
    expect(isScanned("src/routes/home.tsx")).toBe(true);
    expect(isScanned("src/progress/queue.ts")).toBe(true);
    expect(isScanned("src/routes/home.test.tsx")).toBe(false);
    expect(isScanned("src/routes/dev-gallery/demos/lesson.tsx")).toBe(false);
    expect(isScanned("src/routes/dev.tsx")).toBe(false);
    expect(isScanned("src/progress/no-streak.ts")).toBe(false);
  });
});

describe("copy-lint", () => {
  it("finds no guilt or streak phrase in the app's own strings", () => {
    const files = SCANNED.flatMap((dir) => walk(join(process.cwd(), dir)));
    expect(files.length, "the scan found source files").toBeGreaterThan(50);
    expect(scanRepo().map(copyLintLine).join("\n")).toBe("");
  });
});

// ---- Start Here placement (07-05, D-21) -------------------------------------------------------------
// A second banned list for the placement screens and their questions: the intro, the parts and the map
// say what the learner knows, never how many answers were right. The one allowed phrase is "no score"
// (the intro promises it). Import paths are not copy, so module specifiers are left out of the scan.

const PLACEMENT_BANNED: readonly { phrase: string; pattern: RegExp }[] = [
  { phrase: "score", pattern: /\bscores?\b/i },
  { phrase: "%", pattern: /%/ },
  { phrase: "grade", pattern: /\bgrad(?:e|es|ed|ing)\b/i },
  { phrase: "passed", pattern: /\bpassed\b/i },
  { phrase: "failed", pattern: /\bfailed\b/i },
  { phrase: "wrong answers", pattern: /\bwrong\s+answers?\b/i },
];

/** The folders of the placement scan, and the content file whose strings are read too. */
const PLACEMENT_SCANNED = ["src/placement", "src/routes/start"] as const;
const PLACEMENT_CONTENT = "content/placement/placement.json";

/** The terminal line of one placement hit (UI-SPEC "Terminal copy"). */
const placementLintLine = (hit: CopyHit): string =>
  `copy-lint: “${hit.phrase}” in ${hit.file}:${hit.line} is a banned placement phrase. Describe what the learner knows, never a score.`;

/** Replaces module specifiers with spaces, so a path such as `grade.ts` is not read as copy. */
function withoutSpecifiers(source: string): string {
  return source.replace(
    /((?:\bfrom|\bimport)\s*\(?\s*)(["'])[^"'\n]*\2/g,
    (_, head: string, quote: string) => `${head}${quote}${quote}`,
  );
}

/** Banned placement phrases in one piece of text; "no score" and "No score." are allowed. */
function placementHits(file: string, tokens: readonly TextToken[]): CopyHit[] {
  const hits: CopyHit[] = [];
  for (const token of tokens) {
    const text = token.text.replace(/\bno score\b/gi, (m) => " ".repeat(m.length));
    for (const { phrase, pattern } of PLACEMENT_BANNED) {
      const match = pattern.exec(text);
      if (!match) continue;
      hits.push({ phrase, file, line: token.line + newlines(text.slice(0, match.index)) });
    }
  }
  return hits.sort((a, b) => a.line - b.line);
}

/** Banned placement phrases in a TypeScript or TSX source. */
function scanPlacementSource(file: string, source: string): CopyHit[] {
  return placementHits(file, textTokens(withoutSpecifiers(source)));
}

/** Every string of a JSON text that is words, not a kebab-case id or key, with the line it starts on. */
function jsonStringTokens(text: string): TextToken[] {
  const tokens: TextToken[] = [];
  const strings = /"((?:[^"\\\n]|\\.)*)"/g;
  for (let m = strings.exec(text); m !== null; m = strings.exec(text)) {
    const value = JSON.parse(`"${m[1]}"`) as string;
    // Ids such as a concept id (`grading-and-scouting-reports`) are keys, not copy the learner reads.
    if (/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value)) continue;
    tokens.push({ text: value, line: 1 + newlines(text.slice(0, m.index)) });
  }
  return tokens;
}

function scanPlacementRepo(root = process.cwd()): CopyHit[] {
  const code = PLACEMENT_SCANNED.flatMap((dir) => walk(join(root, dir)))
    .map((path) => relative(root, path).split(sep).join("/"))
    .filter(isScanned)
    .flatMap((file) => scanPlacementSource(file, readFileSync(join(root, file), "utf8")));
  const content = placementHits(
    PLACEMENT_CONTENT,
    jsonStringTokens(readFileSync(join(root, PLACEMENT_CONTENT), "utf8")),
  );
  return [...code, ...content];
}

describe("placement copy-lint scanner", () => {
  it("allows no score and No score. and reports your score", () => {
    expect(
      scanPlacementSource("a.ts", 'const a = "4 short parts, no score. Take them any day.";'),
    ).toEqual([]);
    expect(scanPlacementSource("a.ts", 'const a = "No score.";')).toEqual([]);
    const hits = scanPlacementSource(
      "src/placement/planted.ts",
      'export const a = "Your score is high";\n',
    );
    expect(hits).toEqual([{ phrase: "score", file: "src/placement/planted.ts", line: 1 }]);
    expect(hits.map(placementLintLine)).toEqual([
      "copy-lint: “score” in src/placement/planted.ts:1 is a banned placement phrase. Describe what the learner knows, never a score.",
    ]);
  });

  it("reports each banned placement phrase", () => {
    const samples: [string, string][] = [
      ["score", "You got a good score"],
      ["%", "80% known"],
      ["grade", "Your grade"],
      ["passed", "You passed"],
      ["failed", "You failed"],
      ["wrong answers", "3 wrong answers"],
    ];
    for (const [phrase, text] of samples) {
      expect(
        scanPlacementSource("a.ts", `const a = "${text}";`).map((h) => h.phrase),
        phrase,
      ).toEqual([phrase]);
    }
  });

  it("does not read import paths, and reads JSX text and JSON strings", () => {
    expect(
      scanPlacementSource(
        "a.tsx",
        'import { x } from "../tap-pitch/grade.ts";\nconst y = import("./score.ts");\n',
      ),
    ).toEqual([]);
    expect(scanPlacementSource("a.tsx", "<p>\n  Your grade\n</p>").map((h) => h.line)).toEqual([2]);
    expect(
      placementHits("a.json", jsonStringTokens('{\n  "a": "fine",\n  "b": "a 90% result"\n}')).map(
        (h) => h.line,
      ),
    ).toEqual([3]);
  });
});

describe("placement copy-lint", () => {
  it("finds no score, percentage, grade, pass or fail wording in the placement screens and questions", () => {
    const files = PLACEMENT_SCANNED.flatMap((dir) => walk(join(process.cwd(), dir)));
    expect(files.length, "the scan found placement source files").toBeGreaterThan(5);
    expect(scanPlacementRepo().map(placementLintLine).join("\n")).toBe("");
  });

  it("also holds the D-40 guilt list for the placement folders", () => {
    const hits = PLACEMENT_SCANNED.flatMap((dir) => walk(join(process.cwd(), dir)))
      .map((path) => relative(process.cwd(), path).split(sep).join("/"))
      .filter(isScanned)
      .flatMap((file) => scanSource(file, readFileSync(join(process.cwd(), file), "utf8")));
    expect(hits.map(copyLintLine).join("\n")).toBe("");
  });
});
