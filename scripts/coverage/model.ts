// Coverage model (COV-01..COV-03): loads the brief-item ledger and the roadmap ownership files in
// docs/coverage/, joins them with the content tree, and computes one status per ledger row.
// Pure functions take plain data so the tests can build small fixtures; `loadCoverage` reads the
// repo. Erasable TypeScript only (run with plain `node`).

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

export const COVERAGE_DIR = "docs/coverage";
export const ROW_TYPES = [
  "topic",
  "mechanic",
  "component",
  "data",
  "ux",
  "design",
  "process",
  "platform",
] as const;
export type RowType = (typeof ROW_TYPES)[number];
export const STATUSES = ["planned", "in-progress", "shipped", "waived"] as const;
export type RowStatus = (typeof STATUSES)[number];

export interface LedgerRow {
  id: string;
  section: string;
  paraphrase: string;
  type: RowType;
  track: number | null;
  origin: "brief" | "beyond-brief";
}

export interface Ledger {
  schemaVersion: 1;
  briefFile: string;
  briefSha256: string;
  kickoffSource: string;
  extractedAt: string;
  rows: LedgerRow[];
}

export interface Deliverables {
  /** Content lesson ids (content/tracks/**) that teach this atom. */
  lessons: string[];
  /** Interaction ids (src/interactions/registry.ts) this atom introduced. */
  components: string[];
  /** Watch Gym mission ids that train this atom. */
  missions: string[];
}

export interface Atom {
  id: string;
  phase: string;
  track: number;
  chapter: number;
  atom: number;
  title: string;
  ledgerRows: string[];
  concepts: string[];
  competencies: string[];
  newComponent: string | null;
  earlyThread: boolean;
  needsLocalData: boolean;
  deliverables: Deliverables;
}

export interface Phase {
  number: string;
  title: string;
  kind: "existing" | "platform" | "atom" | "companion";
  atom: string | null;
  requirements: string[];
  /** Set to "complete" by the phase's own merging PR. The What's new "phases done" count reads it. */
  status?: "complete";
}

export interface Requirement {
  id: string;
  text: string;
  phase: string;
  /** Set when the requirement is delivered; the generated REQUIREMENTS block ticks it. */
  status?: "complete";
}

export interface Ownership {
  req: string;
  phase: string;
  status: Exclude<RowStatus, "waived">;
}

export interface Waiver {
  row: string;
  adr: string;
  approvedOn: string;
}

export interface LessonFacts {
  id: string;
  status: string;
  competencies: string[];
  hasPractice: boolean;
  hasAssessment: boolean;
}

export interface CoverageInput {
  ledger: Ledger;
  atoms: Atom[];
  phases: Phase[];
  requirements: Requirement[];
  ownership: Record<string, Ownership>;
  waivers: Waiver[];
  lessons: Map<string, LessonFacts>;
  shippedMissions: Set<string>;
  /** The phase the current branch builds, or null outside a phase branch. */
  currentPhase: string | null;
  /** The `phase` of every entry in content/whats-new.json (FEED-01); empty when the file is absent. */
  whatsNewPhases: Set<string>;
}

export interface MatrixRow {
  id: string;
  type: RowType;
  track: number | null;
  req: string | null;
  phase: string | null;
  atom: string | null;
  lessons: string[];
  components: string[];
  practice: boolean;
  assessment: boolean;
  status: RowStatus;
}

export interface Matrix {
  schemaVersion: 1;
  briefSha256: string;
  rowCount: number;
  counts: Record<RowStatus, number>;
  rows: MatrixRow[];
}

function readJson<T>(path: string): T {
  return JSON.parse(readFileSync(path, "utf8")) as T;
}

/** Ownership of a row: its atom when an atom lists it, else the ownership table. */
export function ownerIndex(atoms: readonly Atom[]): Map<string, Atom> {
  const index = new Map<string, Atom>();
  for (const atom of atoms) for (const row of atom.ledgerRows) index.set(row, atom);
  return index;
}

/** An atom is shipped when a shipped lesson (or a shipped component's lesson) teaches it. */
export function atomFacts(atom: Atom, lessons: Map<string, LessonFacts>, missions: Set<string>) {
  const shipped = atom.deliverables.lessons.filter((id) => lessons.get(id)?.status === "shipped");
  const practice =
    shipped.some((id) => lessons.get(id)?.hasPractice) ||
    atom.deliverables.missions.some((id) => missions.has(id));
  const assessment = shipped.some((id) => lessons.get(id)?.hasAssessment);
  const started = atom.deliverables.lessons.some((id) => lessons.has(id));
  return { shipped, practice, assessment, started };
}

export function buildMatrix(input: CoverageInput): Matrix {
  const owners = ownerIndex(input.atoms);
  const waived = new Set(input.waivers.map((w) => w.row));
  const rows: MatrixRow[] = input.ledger.rows.map((row) => {
    const atom = owners.get(row.id) ?? null;
    const own = input.ownership[row.id];
    if (atom) {
      const facts = atomFacts(atom, input.lessons, input.shippedMissions);
      const taught = facts.shipped.length > 0 || atom.deliverables.components.length > 0;
      const complete = row.type === "topic" ? taught && facts.practice && facts.assessment : taught;
      let status: RowStatus = "planned";
      if (waived.has(row.id)) status = "waived";
      else if (complete && facts.shipped.length > 0) status = "shipped";
      else if (facts.started || atom.phase === input.currentPhase) status = "in-progress";
      return {
        id: row.id,
        type: row.type,
        track: row.track,
        req: `ATM-${atom.id}`,
        phase: atom.phase,
        atom: atom.id,
        lessons: atom.deliverables.lessons,
        components: atom.deliverables.components,
        practice: facts.practice,
        assessment: facts.assessment,
        status,
      };
    }
    return {
      id: row.id,
      type: row.type,
      track: row.track,
      req: own?.req ?? null,
      phase: own?.phase ?? null,
      atom: null,
      lessons: [],
      components: [],
      practice: false,
      assessment: false,
      status: waived.has(row.id) ? "waived" : (own?.status ?? "planned"),
    };
  });
  const counts = { planned: 0, "in-progress": 0, shipped: 0, waived: 0 } as Record<
    RowStatus,
    number
  >;
  for (const r of rows) counts[r.status] += 1;
  return {
    schemaVersion: 1,
    briefSha256: input.ledger.briefSha256,
    rowCount: rows.length,
    counts,
    rows,
  };
}

/** Facts the check needs from one lesson spec: status, competencies, a "do" step, a quiz. */
export function lessonFacts(spec: {
  id: string;
  status: string;
  competencies?: string[];
  steps?: { stage: string }[];
  quiz?: unknown[];
}): LessonFacts {
  return {
    id: spec.id,
    status: spec.status,
    competencies: spec.competencies ?? [],
    hasPractice: (spec.steps ?? []).some((s) => s.stage === "do"),
    hasAssessment: (spec.quiz ?? []).length > 0,
  };
}

function walk(dir: string, name: string, out: string[]): string[] {
  if (!existsSync(dir)) return out;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) walk(path, name, out);
    else if (entry.name === name) out.push(path);
  }
  return out;
}

/** Phase number from a GSD phase branch name (`gsd/phase-08-...` → "8", `gsd/phase-08.1-...` → "8.1"). */
export function phaseFromBranch(branch: string): string | null {
  const m = /^gsd\/phase-(\d+(?:\.\d+)?)-/.exec(branch.trim());
  if (!m) return null;
  const [whole, frac] = (m[1] ?? "").split(".");
  return frac === undefined ? String(Number(whole)) : `${Number(whole)}.${frac}`;
}

export function loadCoverage(root: string, currentPhase: string | null): CoverageInput {
  const dir = join(root, COVERAGE_DIR);
  const lessons = new Map<string, LessonFacts>();
  for (const file of walk(join(root, "content", "tracks"), "lesson.json", [])) {
    const spec = readJson<Parameters<typeof lessonFacts>[0]>(file);
    lessons.set(spec.id, lessonFacts(spec));
  }
  const shippedMissions = new Set<string>();
  for (const file of walk(join(root, "content", "watch-gym"), "mission.json", [])) {
    const m = readJson<{ id: string; status: string }>(file);
    if (m.status === "shipped") shippedMissions.add(m.id);
  }
  const feedPath = join(root, "content", "whats-new.json");
  const whatsNewPhases = new Set<string>();
  if (existsSync(feedPath))
    for (const entry of readJson<{ entries?: { phase?: unknown }[] }>(feedPath).entries ?? [])
      if (typeof entry.phase === "string") whatsNewPhases.add(entry.phase);
  return {
    ledger: readJson<Ledger>(join(dir, "brief-items.json")),
    atoms: readJson<{ atoms: Atom[] }>(join(dir, "atoms.json")).atoms,
    phases: readJson<{ phases: Phase[] }>(join(dir, "phases.json")).phases,
    requirements: readJson<{ requirements: Requirement[] }>(join(dir, "requirements.json"))
      .requirements,
    ownership: readJson<{ ownership: Record<string, Ownership> }>(join(dir, "ownership.json"))
      .ownership,
    waivers: readJson<{ waivers: Waiver[] }>(join(dir, "waivers.json")).waivers,
    lessons,
    shippedMissions,
    currentPhase,
    whatsNewPhases,
  };
}
