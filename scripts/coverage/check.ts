// Coverage gate (COV-03, ADR 0027): `npm run coverage:check`.
//   node scripts/coverage/check.ts [--root <dir>] [--level push|ship] [--phase <n>] [--base <ref>] [--write]
// --write regenerates docs/coverage/coverage-matrix.{json,md}; without it the generated files must be
// current. Levels (ADR 0027):
//   push (default; .husky/pre-push): every ledger row owned by a requirement and a phase that exist;
//     the row count never falls without a waiver; no row shipped on the base ref regresses; the matrix
//     is current; locally, the brief's hash matches the ledger.
//   ship (CI on pull requests to main, /gsd-ship): push checks plus every row owned by the current
//     phase is shipped (topics: a shipped lesson, a practice task and an assessment) and every
//     competency the phase's atoms assess has a shipped lesson with a practice step and a quiz;
//     a phase that ships rows has an entry with its `phase` in content/whats-new.json (FEED-01).
// Exit 1 on any failure; every failure is one line starting with "coverage: FAIL".

import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  buildMatrix,
  COVERAGE_DIR,
  type CoverageInput,
  type Ledger,
  loadCoverage,
  type Matrix,
  phaseFromBranch,
} from "./model.ts";
import { renderMatrixMarkdown } from "./render.ts";

const USAGE =
  "usage: node scripts/coverage/check.ts [--root <dir>] [--level push|ship] [--phase <n>] [--base <ref>] [--write]";
const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");
const MATRIX_JSON = `${COVERAGE_DIR}/coverage-matrix.json`;
const MATRIX_MD = `${COVERAGE_DIR}/coverage-matrix.md`;

export interface CheckOptions {
  level: "push" | "ship";
  /** Ledger and matrix at the base ref (origin/main), or null when the base has none yet. */
  baseLedger: Ledger | null;
  baseMatrix: Matrix | null;
  /** sha256 of the local brief file, or null when absent or in CI. */
  briefSha: string | null;
  /** Generated files on disk, compared with a fresh build unless writing. */
  onDisk: { json: string | null; md: string | null } | null;
}

export interface CheckResult {
  failures: string[];
  notes: string[];
  matrix: Matrix;
}

export function runCheck(input: CoverageInput, opts: CheckOptions): CheckResult {
  const failures: string[] = [];
  const notes: string[] = [];
  const matrix = buildMatrix(input);
  const phaseNumbers = new Set(input.phases.map((p) => p.number));
  const reqIds = new Set(input.requirements.map((r) => r.id));
  for (const atom of input.atoms) reqIds.add(`ATM-${atom.id}`);
  const waived = new Set(input.waivers.map((w) => w.row));

  // 1. Every row has a requirement and an executable phase.
  const ids = new Set<string>();
  for (const row of matrix.rows) {
    if (ids.has(row.id)) failures.push(`duplicate ledger id ${row.id}`);
    ids.add(row.id);
    if (!row.req || !row.phase) failures.push(`${row.id} has no requirement or phase`);
    else {
      if (!reqIds.has(row.req)) failures.push(`${row.id} names unknown requirement ${row.req}`);
      if (!phaseNumbers.has(row.phase)) failures.push(`${row.id} names unknown phase ${row.phase}`);
    }
  }
  for (const w of input.waivers) {
    if (
      !/^docs\/decisions\/\d{4}-[a-z0-9-]+\.md$/.test(w.adr) ||
      !/^\d{4}-\d{2}-\d{2}$/.test(w.approvedOn)
    )
      failures.push(`waiver for ${w.row} needs an ADR path and an approval date`);
  }

  // 2. The ledger only grows (COV-01).
  if (opts.baseLedger) {
    const now = new Set(input.ledger.rows.map((r) => r.id));
    for (const row of opts.baseLedger.rows)
      if (!now.has(row.id) && !waived.has(row.id))
        failures.push(`${row.id} left the ledger without a waiver`);
    if (input.ledger.rows.length + input.waivers.length < opts.baseLedger.rows.length)
      failures.push(
        `ledger shrank from ${opts.baseLedger.rows.length} to ${input.ledger.rows.length} rows`,
      );
  } else notes.push("base ref has no ledger yet: shrink check skipped");

  // 3. Nothing shipped on the base regresses.
  if (opts.baseMatrix) {
    const status = new Map(matrix.rows.map((r) => [r.id, r.status]));
    for (const row of opts.baseMatrix.rows)
      if (
        row.status === "shipped" &&
        status.get(row.id) !== "shipped" &&
        status.get(row.id) !== "waived"
      )
        failures.push(
          `${row.id} was shipped on the base ref and is now ${status.get(row.id) ?? "missing"}`,
        );
  } else notes.push("base ref has no coverage matrix yet: regression check skipped");

  // 4. The brief has not changed since extraction (local only).
  if (opts.briefSha === null) notes.push("brief hash check skipped (CI, or brief file absent)");
  else if (opts.briefSha !== input.ledger.briefSha256)
    failures.push(
      "the master brief changed since the ledger was extracted: re-extract and review the ledger (COV-05)",
    );

  // 5. Generated files are current.
  if (opts.onDisk) {
    const json = `${JSON.stringify(matrix, null, 2)}\n`;
    if (opts.onDisk.json !== json || opts.onDisk.md !== renderMatrixMarkdown(matrix, input))
      failures.push(`${MATRIX_JSON} or ${MATRIX_MD} is stale: run npm run coverage:write`);
  }

  // 6-7. Ship level: the current phase's rows and competencies are complete.
  const phase = input.currentPhase;
  if (phase === null) notes.push("not on a phase branch: phase checks skipped");
  else {
    const owned = matrix.rows.filter((r) => r.phase === phase && r.status !== "waived");
    const open = owned.filter((r) => r.status !== "shipped");
    if (opts.level === "ship")
      for (const r of open)
        failures.push(
          `${r.id} (phase ${phase}) is ${r.status}` +
            (r.type === "topic"
              ? ` (lesson ${r.lessons.length > 0}, practice ${r.practice}, assessment ${r.assessment})`
              : ""),
        );
    else if (open.length > 0)
      notes.push(
        `phase ${phase}: ${open.length} of ${owned.length} owned rows not shipped yet (ship level blocks the merge)`,
      );
    // A phase that ships rows is announced in What's new (FEED-01, Phase 14 D-03). A phase with no
    // learner-visible change adds an entry of kind "platform"; a phase that owns no rows has nothing to announce.
    if (
      opts.level === "ship" &&
      owned.some((r) => r.status === "shipped") &&
      !input.whatsNewPhases.has(phase)
    )
      failures.push(
        `phase ${phase} ships rows but content/whats-new.json has no entry with "phase": "${phase}" (kind "platform" for work with no learner-visible change)`,
      );
    if (opts.level === "ship") {
      const lessons = [...input.lessons.values()].filter(
        (l) => l.status === "shipped" && l.hasPractice && l.hasAssessment,
      );
      for (const atom of input.atoms.filter((a) => a.phase === phase))
        for (const c of atom.competencies)
          if (!lessons.some((l) => l.competencies.includes(c)))
            failures.push(
              `competency ${c} (atom ${atom.id}) has no shipped lesson with a practice task and an assessment`,
            );
    }
  }
  return { failures, notes, matrix };
}

function git(root: string, args: string[]): string | null {
  try {
    return execFileSync("git", args, {
      cwd: root,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    });
  } catch {
    return null;
  }
}

function main(argv: string[]): number {
  let root = REPO_ROOT;
  let level: "push" | "ship" = "push";
  let phaseArg: string | null = null;
  let base = "origin/main";
  let write = false;
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === "--root") root = resolve(argv[++i] ?? "");
    else if (a === "--level") {
      const v = argv[++i];
      if (v !== "push" && v !== "ship") return usage();
      level = v;
    } else if (a === "--phase") phaseArg = argv[++i] ?? null;
    else if (a === "--base") base = argv[++i] ?? base;
    else if (a === "--write") write = true;
    else return usage();
  }
  const branch =
    process.env.GITHUB_HEAD_REF || git(root, ["rev-parse", "--abbrev-ref", "HEAD"])?.trim() || "";
  const upstream =
    git(root, ["rev-parse", "--abbrev-ref", "--symbolic-full-name", "@{u}"])?.trim() ?? "";
  const phase =
    phaseArg ?? phaseFromBranch(branch) ?? phaseFromBranch(upstream.replace(/^origin\//, ""));
  const input = loadCoverage(root, phase);

  const fromBase = (path: string) => {
    const text = git(root, ["show", `${base}:${path}`]);
    return text === null ? null : JSON.parse(text);
  };
  const briefPath = join(root, input.ledger.briefFile);
  const briefSha =
    process.env.CI || !existsSync(briefPath)
      ? null
      : createHash("sha256").update(readFileSync(briefPath)).digest("hex");
  const jsonPath = join(root, MATRIX_JSON);
  const mdPath = join(root, MATRIX_MD);
  const result = runCheck(input, {
    level,
    baseLedger: fromBase(`${COVERAGE_DIR}/brief-items.json`),
    baseMatrix: fromBase(MATRIX_JSON),
    briefSha,
    onDisk: write
      ? null
      : {
          json: existsSync(jsonPath) ? readFileSync(jsonPath, "utf8") : null,
          md: existsSync(mdPath) ? readFileSync(mdPath, "utf8") : null,
        },
  });
  if (write) {
    writeFileSync(jsonPath, `${JSON.stringify(result.matrix, null, 2)}\n`);
    writeFileSync(mdPath, renderMatrixMarkdown(result.matrix, input));
  }
  const c = result.matrix.counts;
  console.log(
    `coverage: ${result.matrix.rowCount} rows · shipped ${c.shipped} · in progress ${c["in-progress"]} · planned ${c.planned} · waived ${c.waived} · level ${level} · phase ${phase ?? "none"}`,
  );
  for (const n of result.notes) console.log(`coverage: note: ${n}`);
  for (const f of result.failures) console.error(`coverage: FAIL ${f}`);
  if (result.failures.length > 0) {
    console.error(`coverage: ${result.failures.length} failure(s)`);
    return 1;
  }
  console.log("coverage: ok");
  return 0;
}

function usage(): number {
  console.error(USAGE);
  return 2;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url))
  process.exit(main(process.argv.slice(2)));
