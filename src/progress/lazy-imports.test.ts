// @vitest-environment node
// Guard (ADR 0013): ts-fsrs, dexie-export-import and the confusion-note save are heavy and needed only on a button press or a
// review answer, so they may enter the app only through `import()`. A static import would put them
// in the shell entry and break the 220 KB gzip budget. Test helpers (fake-indexeddb) must never
// reach app code either. Only `import type` is allowed as a static form: with verbatimModuleSyntax a
// value import with inline `type` specifiers still stays in the bundle as a side-effect import.
import { readdirSync, readFileSync } from "node:fs";
import { posix } from "node:path";
import { describe, expect, it } from "vitest";

const SRC = "src";
const FSRS = "src/progress/fsrs.ts";
const EXPORT = "src/progress/export.ts";
// The confusion-note save pulls in the database and every row schema; the shell reaches it through
// feedbackLazy.ts only (06-04).
const FEEDBACK = "src/progress/feedback.ts";
const TESTING = "src/progress/testing.ts";
// Test support for the walker's synthetic profiles (06-03): it writes real exports through the test
// store, so it alone may import the lazy export module and the test helper. App code may not import it.
const PROFILE_BUILDER = "src/progress/profiles/build.ts";
const SHIM = "src/progress/filereader-shim.ts";
// Home reads the placement row by hand (07-18, RESEARCH Pattern 8): no placement module and no zod
// schema may enter the shell entry through these two files.
const HOME_FILES = new Set(["src/routes/home.tsx", "src/progress/homeSnapshot.ts"]);
const SCHEMA = "src/progress/schema.ts";

/** Source with block and line comments removed (a `//` right after a colon stays: it is a URL). */
function stripComments(text: string): string {
  return text.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:\w"'`])\/\/.*$/gm, "$1");
}

interface StaticImport {
  specifier: string;
  typeOnly: boolean;
}

/** Every static `import … from`, side-effect `import "x"` and `export … from` in a source file. */
function staticImports(source: string): StaticImport[] {
  const text = stripComments(source);
  const found: StaticImport[] = [];
  const withFrom = /\b(import|export)\s+(type\s+)?([^;"'`()]*?)\s*from\s*["']([^"']+)["']/g;
  for (const m of text.matchAll(withFrom)) {
    const specifier = m[4];
    if (specifier === undefined) continue;
    found.push({ specifier, typeOnly: m[2] !== undefined && m[1] === "import" });
  }
  const bare = /(^|[;\n}])\s*import\s*["']([^"']+)["']/g;
  for (const m of text.matchAll(bare)) {
    const specifier = m[2];
    if (specifier !== undefined) found.push({ specifier, typeOnly: false });
  }
  return found;
}

/** The repo-relative path a relative specifier points at, or null for a package. */
function resolveLocal(importer: string, specifier: string): string | null {
  if (!specifier.startsWith(".")) return null;
  return posix.normalize(posix.join(posix.dirname(importer), specifier));
}

/** The violations of the four rules in one file. */
function violationsIn(file: string, source: string): string[] {
  const out: string[] = [];
  for (const { specifier, typeOnly } of staticImports(source)) {
    if (typeOnly) continue;
    const local = resolveLocal(file, specifier);
    if (specifier === "ts-fsrs" && file !== FSRS) {
      out.push(
        `${file}: static import of "ts-fsrs" outside ${FSRS}; load it with import() (ADR 0013)`,
      );
    }
    if (specifier === "dexie-export-import" && file !== EXPORT) {
      out.push(
        `${file}: static import of "dexie-export-import" outside ${EXPORT}; load it with import() (ADR 0013)`,
      );
    }
    if ((local === FSRS || local === EXPORT) && file !== PROFILE_BUILDER) {
      out.push(
        `${file}: static import of ${local}; use import() so the chunk stays lazy (ADR 0013)`,
      );
    }
    if (local === FEEDBACK) {
      out.push(
        `${file}: static import of ${local}; use saveFeedbackLazy so the shell stays small (ADR 0013)`,
      );
    }
    if (
      HOME_FILES.has(file) &&
      local !== null &&
      (local.startsWith("src/placement/") || local === SCHEMA)
    ) {
      out.push(`${file}: static import of ${local}; home reads the placement row by hand (07-18)`);
    }
    if (specifier === "fake-indexeddb" || specifier.startsWith("fake-indexeddb/")) {
      if (file !== TESTING) out.push(`${file}: app code imports "${specifier}", a test helper`);
    }
    if (local === TESTING && file !== PROFILE_BUILDER) {
      out.push(`${file}: app code imports ${TESTING}, a test helper`);
    }
    if ((local === PROFILE_BUILDER || local === SHIM) && file !== PROFILE_BUILDER) {
      out.push(`${file}: app code imports ${local}, test support`);
    }
  }
  return out;
}

function appSources(): string[] {
  return readdirSync(SRC, { recursive: true, encoding: "utf8" })
    .map((p) => p.replaceAll("\\", "/"))
    .filter((p) => /\.(ts|tsx)$/.test(p) && !/\.test\.(ts|tsx)$/.test(p) && !p.endsWith(".d.ts"))
    .map((p) => `${SRC}/${p}`);
}

describe("lazy progress chunks (ADR 0013)", () => {
  it("finds the app sources", () => {
    expect(appSources().length).toBeGreaterThan(50);
  });

  it("no app module statically imports ts-fsrs, dexie-export-import or a test helper", () => {
    const problems = appSources().flatMap((file) => violationsIn(file, readFileSync(file, "utf8")));
    expect(problems, problems.join("\n")).toEqual([]);
  });

  describe("guard mutation: the scanner catches each planted import", () => {
    it("a static ts-fsrs import in a route file", () => {
      const planted =
        'import { Rating } from "ts-fsrs";\nexport default function Home() { return null; }';
      expect(violationsIn("src/routes/home.tsx", planted)).toHaveLength(1);
    });

    it("a static dexie-export-import import, and a value import of the lazy modules", () => {
      expect(
        violationsIn("src/ui/Backup.tsx", 'import { exportDB } from "dexie-export-import";'),
      ).toHaveLength(1);
      expect(
        violationsIn("src/routes/home.tsx", 'import { gradeAnswer } from "../progress/fsrs.ts";'),
      ).toHaveLength(1);
      expect(
        violationsIn("src/progress/store.ts", 'import { run } from "./export.ts";'),
      ).toHaveLength(1);
    });

    it("a static import of the confusion-note save", () => {
      expect(
        violationsIn(
          "src/ui/shell/AppBar.tsx",
          'import { saveFeedback } from "../../progress/feedback.ts";',
        ),
      ).toHaveLength(1);
      expect(
        violationsIn(
          "src/ui/shell/AppBar.tsx",
          'const m = await import("../../progress/feedback.ts");',
        ),
      ).toEqual([]);
    });

    it("a test helper in app code", () => {
      expect(
        violationsIn("src/progress/store.ts", 'import { IDBFactory } from "fake-indexeddb";'),
      ).toHaveLength(1);
      expect(
        violationsIn("src/routes/home.tsx", 'import { testStore } from "../progress/testing.ts";'),
      ).toHaveLength(1);
    });

    it("allows the owning module, import type, import() and commented-out imports", () => {
      expect(violationsIn(FSRS, 'import { Rating } from "ts-fsrs";')).toEqual([]);
      expect(violationsIn(EXPORT, 'import { exportDB } from "dexie-export-import";')).toEqual([]);
      expect(violationsIn(TESTING, 'import { IDBFactory } from "fake-indexeddb";')).toEqual([]);
      expect(
        violationsIn("src/routes/home.tsx", 'import type { Grade } from "../progress/fsrs.ts";'),
      ).toEqual([]);
      expect(
        violationsIn("src/routes/home.tsx", 'const m = await import("../progress/fsrs.ts");'),
      ).toEqual([]);
      expect(violationsIn("src/routes/home.tsx", '// import { Rating } from "ts-fsrs";')).toEqual(
        [],
      );
    });

    it("the profile builder may reach the test helper and the lazy export module, nobody may reach it", () => {
      const builder = [
        'import "../filereader-shim.ts";',
        'import { exportProgress } from "../export.ts";',
        'import { testStore } from "../testing.ts";',
      ].join("\n");
      expect(violationsIn(PROFILE_BUILDER, builder)).toEqual([]);
      expect(
        violationsIn(
          "src/routes/home.tsx",
          'import { buildProfile } from "../progress/profiles/build.ts";',
        ),
      ).toHaveLength(1);
      expect(
        violationsIn("src/routes/home.tsx", 'import "../progress/filereader-shim.ts";'),
      ).toHaveLength(1);
      // The exemption is for that one file only.
      expect(violationsIn("src/progress/profiles/other.ts", builder)).toHaveLength(3);
    });

    it("home and its snapshot refuse a static placement or schema import, but allow import type and import()", () => {
      for (const file of HOME_FILES) {
        expect(
          violationsIn(file, 'import { readPlacement } from "../placement/store.ts";'),
        ).toHaveLength(1);
        expect(
          violationsIn(file, 'import { settingRowSchema } from "../progress/schema.ts";'),
        ).toHaveLength(1);
        expect(violationsIn(file, 'import type { CardRow } from "../progress/schema.ts";')).toEqual(
          [],
        );
        expect(violationsIn(file, 'const m = await import("../placement/store.ts");')).toEqual([]);
      }
      expect(
        violationsIn(
          "src/routes/learn/LessonPage.tsx",
          'import { x } from "../../placement/offer.ts";',
        ),
      ).toEqual([]);
    });

    it("an inline type specifier is still a value import and is refused", () => {
      expect(
        violationsIn("src/routes/home.tsx", 'import { type Grade } from "../progress/fsrs.ts";'),
      ).toHaveLength(1);
    });
  });
});
