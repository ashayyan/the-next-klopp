// Design-citation gate for pull requests (Phase 10, ADR 0032, DESIGN.md section 8 "Screenshots and
// design citations").
//   node scripts/design/check-pr-design-cite.ts --base <ref>
// The pull request body comes from the PR_BODY environment variable. CI passes it through `env:` and
// never interpolates it into the script, so a body cannot inject shell. When a design-governed file
// (src/ui/, src/styles/, src/pitch/, src/inkworks/ or content/**/lesson.mdx) changed in <ref>...HEAD,
// the body must cite at least one existing section as `DESIGN.md §3.1`, `STYLE.md §5` or
// `BRAND.md §4`. Exit 0 ok or nothing to check, 1 missing or broken citation, 2 bad arguments or an
// unknown ref. Dependency-free. Erasable TypeScript only. Git is spawned with argument arrays.

import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const USAGE = "usage: PR_BODY=<text> node scripts/design/check-pr-design-cite.ts --base <ref>";
const ZERO_SHA = /^0{40,64}$/;
const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");

/** The documents a pull request may cite, by the name used in the citation. */
export const CITABLE: Readonly<Record<CitedDoc, string>> = {
  "DESIGN.md": "docs/DESIGN.md",
  "STYLE.md": "docs/STYLE.md",
  "BRAND.md": "docs/BRAND.md",
};

export type CitedDoc = "DESIGN.md" | "STYLE.md" | "BRAND.md";

/** Folders whose files change how the app looks. */
export const GOVERNED_DIRS: readonly string[] = [
  "src/ui/",
  "src/styles/",
  "src/pitch/",
  "src/inkworks/",
];

export interface Citation {
  doc: CitedDoc;
  /** Section number as written, for example "3", "3.1" or "3.7b". */
  section: string;
}

function normalise(path: string): string {
  return path.trim().replace(/\\/g, "/").replace(/^\.\//, "");
}

/** True when a change to this path needs a design citation. */
export function isDesignGoverned(path: string): boolean {
  const p = normalise(path);
  if (GOVERNED_DIRS.some((dir) => p.startsWith(dir))) return true;
  return /^content\/(?:[^/]+\/)+lesson\.mdx$/.test(p);
}

/**
 * Every `DESIGN.md §N`, `STYLE.md §N` or `BRAND.md §N` in the text (a path prefix such as `docs/` is
 * allowed, a space after § is allowed). `REBRAND.md §2` is not a design citation.
 */
export function findCitations(body: string): Citation[] {
  const out: Citation[] = [];
  const re = /(?<![A-Za-z])(DESIGN|STYLE|BRAND)\.md\s*§\s*(\d+(?:\.\d+)*[a-z]?)/g;
  for (const m of body.matchAll(re)) {
    out.push({ doc: `${m[1]}.md` as CitedDoc, section: m[2] as string });
  }
  return out;
}

/** Section numbers of the `##` to `####` headings outside fenced code ("1", "3.1", "3.7b"). */
export function sectionNumbers(markdown: string): Set<string> {
  const found = new Set<string>();
  let fenced = false;
  for (const line of markdown.replaceAll("\r\n", "\n").split("\n")) {
    if (line.startsWith("```")) {
      fenced = !fenced;
      continue;
    }
    if (fenced) continue;
    const m = /^#{2,4} (\d+(?:\.\d+)*[a-z]?)[.\s]/.exec(line);
    if (m?.[1]) found.add(m[1]);
  }
  return found;
}

export interface CiteInput {
  /** Paths changed in the pull request (git diff --name-only base...HEAD). */
  files: readonly string[];
  /** The pull request description. */
  body: string;
  /** Section numbers per citable document. */
  sections: Readonly<Record<CitedDoc, ReadonlySet<string>>>;
}

export interface CiteResult {
  status: "skip" | "ok" | "fail";
  /** The design-governed files that changed. */
  governed: string[];
  valid: Citation[];
  /** Citations whose section does not exist in the document. */
  broken: Citation[];
  messages: string[];
}

const label = (c: Citation): string => `${c.doc} §${c.section}`;

export function checkDesignCite(input: CiteInput): CiteResult {
  const governed = input.files.map(normalise).filter((f) => f !== "" && isDesignGoverned(f));
  const cites = findCitations(input.body);
  const valid = cites.filter((c) => input.sections[c.doc].has(c.section));
  const broken = cites.filter((c) => !input.sections[c.doc].has(c.section));
  if (governed.length === 0) {
    return {
      status: "skip",
      governed,
      valid,
      broken,
      messages: ["design-cite: no design-governed file changed, nothing to check"],
    };
  }
  const messages: string[] = [];
  for (const c of broken) messages.push(`design-cite: ${label(c)} is not a section of ${c.doc}`);
  if (valid.length === 0) {
    messages.push(
      `design-cite: ${governed.length} design-governed file(s) changed (${governed.slice(0, 5).join(", ")}${governed.length > 5 ? ", …" : ""}) but the pull request description cites no DESIGN.md §, STYLE.md § or BRAND.md § section`,
      "design-cite: add the section you followed, for example 'Follows DESIGN.md §3.1 and STYLE.md §5', and re-run this job",
    );
  }
  if (valid.length === 0 || broken.length > 0) {
    return { status: "fail", governed, valid, broken, messages };
  }
  messages.push(`design-cite: ok (${valid.map(label).join(", ")})`);
  return { status: "ok", governed, valid, broken, messages };
}

export interface Deps {
  git: (args: string[]) => { status: number; stdout: string; stderr: string };
  readDoc: (rel: string) => string;
}

const defaultDeps: Deps = {
  git(args) {
    const r = spawnSync("git", ["-c", "core.quotePath=false", ...args], {
      cwd: REPO_ROOT,
      encoding: "utf8",
      maxBuffer: 64 * 1024 * 1024,
    });
    return { status: r.status ?? 1, stdout: r.stdout ?? "", stderr: r.stderr ?? "" };
  },
  readDoc(rel) {
    const path = join(REPO_ROOT, rel);
    return existsSync(path) ? readFileSync(path, "utf8") : "";
  },
};

export function main(
  argv: readonly string[],
  env: Readonly<Record<string, string | undefined>>,
  deps: Deps = defaultDeps,
): number {
  if (argv[0] !== "--base" || argv.length !== 2 || !argv[1]) {
    console.error(USAGE);
    return 2;
  }
  const base = argv[1];
  if (ZERO_SHA.test(base)) {
    console.log("design-cite: base is all zeros, nothing to compare");
    return 0;
  }
  if (deps.git(["rev-parse", "--verify", "--quiet", `${base}^{commit}`]).status !== 0) {
    console.error(`design-cite: unknown ref: ${base}`);
    return 2;
  }
  const diff = deps.git(["diff", "--name-only", `${base}...HEAD`]);
  if (diff.status !== 0) {
    console.error(diff.stderr.trim());
    return 2;
  }
  const sections = {} as Record<CitedDoc, Set<string>>;
  for (const doc of Object.keys(CITABLE) as CitedDoc[]) {
    sections[doc] = sectionNumbers(deps.readDoc(CITABLE[doc]));
  }
  const result = checkDesignCite({
    files: diff.stdout.split("\n"),
    body: env.PR_BODY ?? "",
    sections,
  });
  for (const m of result.messages) {
    if (result.status === "fail") console.error(m);
    else console.log(m);
  }
  return result.status === "fail" ? 1 : 0;
}

if (import.meta.main) process.exit(main(process.argv.slice(2), process.env));
