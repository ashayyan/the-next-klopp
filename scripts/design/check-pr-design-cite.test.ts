// Tests for the pull request design-citation gate (Phase 10, ADR 0032) and its CI job.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  type CitedDoc,
  checkDesignCite,
  type Deps,
  findCitations,
  isDesignGoverned,
  main,
  sectionNumbers,
} from "./check-pr-design-cite.ts";

// Written split so the linter does not read a GitHub expression as a template placeholder.
const EXPRESSION_OPEN = "$" + "{{";

const root = join(import.meta.dirname, "..", "..");
const read = (rel: string): string =>
  readFileSync(join(root, rel), "utf8").replaceAll("\r\n", "\n");

const SECTIONS: Record<CitedDoc, Set<string>> = {
  "DESIGN.md": sectionNumbers(read("docs/DESIGN.md")),
  "STYLE.md": sectionNumbers(read("docs/STYLE.md")),
  "BRAND.md": sectionNumbers(read("docs/BRAND.md")),
};

describe("isDesignGoverned", () => {
  it("covers the four source folders and every lesson.mdx under content", () => {
    for (const p of [
      "src/ui/Button.tsx",
      "src/styles/tokens.css",
      "src/pitch/Pitch.tsx",
      "src/inkworks/InkTrace.tsx",
      "content/t01/pitch-dimensions/lesson.mdx",
      "content/x/lesson.mdx",
      "./src/ui/icons/check.tsx",
      "src\\pitch\\glyphs\\registry.ts",
    ]) {
      expect(isDesignGoverned(p), p).toBe(true);
    }
  });

  it("ignores everything else", () => {
    for (const p of [
      "docs/DESIGN.md",
      "src/routes/home.tsx",
      "src/uix/Thing.tsx",
      "content/t01/pitch-dimensions/lesson.json",
      "content/lesson.mdx",
      "scripts/design/tokens.ts",
      "",
    ]) {
      expect(isDesignGoverned(p), p).toBe(false);
    }
  });
});

describe("findCitations", () => {
  it("reads the three documents with or without a path and a space after §", () => {
    expect(
      findCitations(
        "Follows DESIGN.md §3.1, docs/STYLE.md § 5 and BRAND.md §4 (and DESIGN.md §3.7b).",
      ),
    ).toEqual([
      { doc: "DESIGN.md", section: "3.1" },
      { doc: "STYLE.md", section: "5" },
      { doc: "BRAND.md", section: "4" },
      { doc: "DESIGN.md", section: "3.7b" },
    ]);
  });

  it("does not count REBRAND.md, a bare file name or a section sign without a number", () => {
    expect(findCitations("See REBRAND.md §2, DESIGN.md and STYLE.md §.")).toEqual([]);
  });
});

describe("sectionNumbers", () => {
  it("collects ## to #### numbers outside fences", () => {
    const md = "## 1. One\n### 1.2 Two\n#### 3.7b Three\n```\n## 9. Fenced\n```\n## Untitled\n";
    expect([...sectionNumbers(md)].sort()).toEqual(["1", "1.2", "3.7b"]);
  });

  it("finds the sections the docs cross-reference", () => {
    for (const n of ["1", "3", "3.1", "3.6", "3.7", "3.7b", "4", "8"]) {
      expect(SECTIONS["DESIGN.md"].has(n), `DESIGN.md §${n}`).toBe(true);
    }
    for (let n = 1; n <= 9; n += 1)
      expect(SECTIONS["STYLE.md"].has(String(n)), `STYLE §${n}`).toBe(true);
    for (let n = 1; n <= 7; n += 1)
      expect(SECTIONS["BRAND.md"].has(String(n)), `BRAND §${n}`).toBe(true);
  });

  it("every § reference inside the four documents points at a real section", () => {
    for (const doc of ["docs/DESIGN.md", "docs/STYLE.md", "docs/BRAND.md", "docs/REBRAND.md"]) {
      for (const c of findCitations(read(doc))) {
        expect(SECTIONS[c.doc].has(c.section), `${doc}: ${c.doc} §${c.section}`).toBe(true);
      }
    }
  });
});

describe("checkDesignCite", () => {
  const ui = ["src/ui/Button.tsx", "docs/DESIGN.md"];

  it("skips when no design-governed file changed, whatever the body says", () => {
    const r = checkDesignCite({
      files: ["docs/STYLE.md", "scripts/x.ts"],
      body: "",
      sections: SECTIONS,
    });
    expect(r.status).toBe("skip");
  });

  it("fails when a governed file changed and the body cites nothing", () => {
    const r = checkDesignCite({ files: ui, body: "Restyle the button.", sections: SECTIONS });
    expect(r.status).toBe("fail");
    expect(r.governed).toEqual(["src/ui/Button.tsx"]);
    expect(r.messages.join("\n")).toContain("cites no DESIGN.md §, STYLE.md § or BRAND.md §");
  });

  it("passes with one real section", () => {
    const r = checkDesignCite({ files: ui, body: "Follows DESIGN.md §5.", sections: SECTIONS });
    expect(r.status).toBe("ok");
    expect(r.messages.at(-1)).toBe("design-cite: ok (DESIGN.md §5)");
  });

  it("fails on a section that does not exist, even beside a real one", () => {
    const r = checkDesignCite({
      files: ["content/a/b/lesson.mdx"],
      body: "Follows STYLE.md §5 and DESIGN.md §42.",
      sections: SECTIONS,
    });
    expect(r.status).toBe("fail");
    expect(r.broken).toEqual([{ doc: "DESIGN.md", section: "42" }]);
    expect(r.messages).toContain("design-cite: DESIGN.md §42 is not a section of DESIGN.md");
  });
});

describe("main", () => {
  function deps(changed: string[], knownRef = true): Deps & { calls: string[][] } {
    const calls: string[][] = [];
    return {
      calls,
      git(args) {
        calls.push(args);
        if (args[0] === "rev-parse") return { status: knownRef ? 0 : 1, stdout: "", stderr: "" };
        return { status: 0, stdout: `${changed.join("\n")}\n`, stderr: "" };
      },
      readDoc: (rel) => read(rel),
    };
  }

  it("diffs base...HEAD and passes a cited body", () => {
    const d = deps(["src/pitch/Pitch.tsx"]);
    expect(main(["--base", "origin/main"], { PR_BODY: "Follows DESIGN.md §4." }, d)).toBe(0);
    expect(d.calls[1]).toEqual(["diff", "--name-only", "origin/main...HEAD"]);
  });

  it("fails an uncited body and treats a missing PR_BODY as empty", () => {
    expect(main(["--base", "origin/main"], {}, deps(["src/styles/tokens.css"]))).toBe(1);
  });

  it("passes when nothing governed changed", () => {
    expect(main(["--base", "origin/main"], {}, deps(["README.md"]))).toBe(0);
  });

  it("exits 2 on bad arguments or an unknown ref, and 0 on an all-zero base", () => {
    expect(main([], {}, deps([]))).toBe(2);
    expect(main(["--base"], {}, deps([]))).toBe(2);
    expect(main(["--base", "nope"], {}, deps([], false))).toBe(2);
    expect(main(["--base", "0".repeat(40)], {}, deps(["src/ui/x.tsx"]))).toBe(0);
  });
});

describe("the design-cite CI job", () => {
  const ci = read(".github/workflows/ci.yml");
  const start = ci.indexOf("\n  design-cite:\n");
  const rest = ci.slice(start + 1);
  const next = rest.slice(1).search(/\n {2}[a-z][a-z0-9-]*:\n/);
  const job = next === -1 ? rest : rest.slice(0, next + 1);

  it("exists and runs only on pull requests", () => {
    expect(start).toBeGreaterThan(-1);
    expect(job).toContain("if: github.event_name == 'pull_request'");
    expect(job).toContain("fetch-depth: 0");
  });

  it("passes the body through env and never interpolates it into the script", () => {
    expect(job).toContain(`PR_BODY: ${EXPRESSION_OPEN} github.event.pull_request.body }}`);
    const runLines = job.split("\n").filter((l) => l.trim().startsWith("run:"));
    expect(runLines).toEqual([
      '        run: node scripts/design/check-pr-design-cite.ts --base "$BASE"',
    ]);
    for (const l of runLines) expect(l).not.toContain(EXPRESSION_OPEN);
  });
});
