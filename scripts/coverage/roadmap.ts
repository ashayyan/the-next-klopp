// Renders the generated parts of .planning/ROADMAP.md and .planning/REQUIREMENTS.md from
// docs/coverage/{phases,atoms,requirements}.json (COV-02). Text between the BEGIN/END markers is
// owned by this script; everything outside them is hand-written and left alone.
//   node scripts/coverage/roadmap.ts [--root <dir>] [--check]

import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { type Atom, COVERAGE_DIR, type Phase, type Requirement } from "./model.ts";

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");
export const BEGIN = "<!-- BEGIN GENERATED: scripts/coverage/roadmap.ts -->";
export const END = "<!-- END GENERATED -->";

interface AtomPlan extends Atom {
  microLessons?: { slug: string; title: string; minutes: number }[];
  watchGymMission?: string;
  writeOrSpeakTask?: string;
  scoutPrompt?: string;
  practiceTask?: string;
  assessment?: { item: string; competencies: string[] };
}

export function phaseLine(p: Phase): string {
  return `- [${p.status === "complete" ? "x" : " "}] **Phase ${p.number}: ${p.title}**`;
}

export function renderRoadmapBlock(
  phases: readonly Phase[],
  atoms: readonly AtomPlan[],
  reqs: readonly Requirement[],
): string {
  const byAtom = new Map(atoms.map((a) => [a.id, a]));
  const reqText = new Map(reqs.map((r) => [r.id, r.text]));
  // Phases 1 to 8.2 are hand-written above the block; rendering them again duplicates them.
  const generated = phases.filter((p) => p.kind !== "existing");
  const out: string[] = [BEGIN, "", "### Phase list (9 onward, study order)", ""];
  for (const p of generated) out.push(phaseLine(p));
  out.push("", "### Phase details (9 onward)", "");
  let prev = "8.2";
  for (const p of generated) {
    out.push(`### Phase ${p.number}: ${p.title}`);
    const atom = p.atom ? byAtom.get(p.atom) : undefined;
    if (atom) {
      out.push(
        `**Goal**: The learner can study atom ${atom.id} "${atom.title}" in ${atom.microLessons?.length ?? 2}–4 micro-lessons and practise it.`,
      );
      out.push(`**Depends on**: Phase ${prev}`);
      out.push(`**Requirements**: ATM-${atom.id}`);
      out.push(`**Brief rows**: ${atom.ledgerRows.join(", ")}`);
      out.push("**Success Criteria**:");
      out.push(
        `  1. ${atom.microLessons?.length ?? 2} micro-lessons ship (${(atom.microLessons ?? []).map((m) => m.slug).join(", ")}), each verified by a separate verifier`,
      );
      out.push(`  2. Watch Gym mission: ${atom.watchGymMission ?? "one mission"}`);
      out.push(
        `  3. Write or speak: ${atom.writeOrSpeakTask ?? "one task"}; scout prompt: ${atom.scoutPrompt ?? "one prompt"}`,
      );
      out.push(
        `  4. Practice: ${atom.practiceTask ?? "one task"}; assessment: ${atom.assessment?.item ?? "one item"} (${(atom.competencies ?? []).join(", ") || "competencies set at planning"})`,
      );
      out.push(
        `  5. ${atom.newComponent ? `New component ${atom.newComponent} built before the lesson that needs it; ` : ""}\`npm run coverage:check -- --level ship\` passes for this phase`,
      );
    } else {
      out.push(`**Goal**: ${p.requirements.map((r) => reqText.get(r) ?? r).join(" ")}`);
      out.push(`**Depends on**: Phase ${prev}`);
      out.push(`**Requirements**: ${p.requirements.join(", ")}`);
      out.push("**Success Criteria**:");
      p.requirements.forEach((r, i) => {
        out.push(`  ${i + 1}. ${reqText.get(r) ?? r}`);
      });
    }
    out.push("**Plans**: TBD", "");
    prev = p.number;
  }
  out.push(END);
  return out.join("\n");
}

export function renderRequirementsBlock(
  phases: readonly Phase[],
  atoms: readonly AtomPlan[],
  reqs: readonly Requirement[],
): string {
  const out: string[] = [
    BEGIN,
    "",
    "### Platform, design, companion and process requirements (Phase 9 onward)",
    "",
  ];
  const handWritten = new Set(["1", "2", "3", "4", "5", "6", "7", "8", "8.1", "8.2"]);
  for (const r of reqs.filter((x) => !handWritten.has(x.phase)))
    out.push(
      `- [${r.status === "complete" ? "x" : " "}] **${r.id}** (Phase ${r.phase}): ${r.text}`,
    );
  out.push(
    "",
    "### Content atoms",
    "",
    "One requirement per atom: its micro-lessons, Watch Gym mission, write-or-speak task, scout prompt, practice task and assessment ship and pass `coverage:check --level ship`.",
    "",
  );
  const phaseOf = new Map(phases.filter((p) => p.atom).map((p) => [p.atom as string, p.number]));
  for (const a of atoms)
    out.push(
      `- [ ] **ATM-${a.id}** (Phase ${phaseOf.get(a.id) ?? a.phase}): ${a.title} — brief rows ${a.ledgerRows.length}`,
    );
  out.push("", END);
  return out.join("\n");
}

export function splice(text: string, block: string): string {
  const a = text.indexOf(BEGIN);
  const b = text.indexOf(END);
  if (a < 0 || b < a) throw new Error("generated block markers not found");
  return text.slice(0, a) + block + text.slice(b + END.length);
}

function main(argv: string[]): number {
  const check = argv.includes("--check");
  const ri = argv.indexOf("--root");
  const root = ri >= 0 ? resolve(argv[ri + 1] ?? "") : REPO_ROOT;
  const dir = join(root, COVERAGE_DIR);
  const phases = (JSON.parse(readFileSync(join(dir, "phases.json"), "utf8")) as { phases: Phase[] })
    .phases;
  const atoms = (JSON.parse(readFileSync(join(dir, "atoms.json"), "utf8")) as { atoms: AtomPlan[] })
    .atoms;
  const reqs = (
    JSON.parse(readFileSync(join(dir, "requirements.json"), "utf8")) as {
      requirements: Requirement[];
    }
  ).requirements;
  let stale = 0;
  for (const [file, block] of [
    [".planning/ROADMAP.md", renderRoadmapBlock(phases, atoms, reqs)],
    [".planning/REQUIREMENTS.md", renderRequirementsBlock(phases, atoms, reqs)],
  ] as const) {
    const path = join(root, file);
    const before = readFileSync(path, "utf8");
    const after = splice(before, block);
    if (after !== before) {
      if (check) {
        console.error(
          `coverage: FAIL ${file} generated block is stale: run npm run coverage:roadmap`,
        );
        stale += 1;
      } else writeFileSync(path, after);
    }
  }
  if (stale === 0)
    console.log(
      check
        ? "coverage: roadmap and requirements blocks are current"
        : "coverage: roadmap and requirements blocks written",
    );
  return stale === 0 ? 0 : 1;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url))
  process.exit(main(process.argv.slice(2)));
