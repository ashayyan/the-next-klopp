// Id and length rules (CONT-02, QA-04): every track, concept, role and competency a lesson names
// exists in the frozen data (src/content/tracks.ts, research/concept-map.json, research/roles.json,
// research/competencies.json), so the role report counts only real roles (threat T-05-23); the
// chapter agrees with the lessons' concepts; durationMin is 5 to 12. Issues sit on the line of the
// offending id in lesson.json, else line 1. Erasable TypeScript only.
import { TRACKS } from "../../../../src/content/tracks.ts";
import type { Issue, LessonInput, RuleContext, RuleEntry } from "./index.ts";

export const MIN_DURATION_MIN = 5;
export const MAX_DURATION_MIN = 12;

const TRACK_IDS: ReadonlySet<string> = new Set(TRACKS.map((t) => t.id));

function idsOf(list: readonly unknown[]): Set<string> {
  const ids = new Set<string>();
  for (const entry of list) {
    const id = (entry as { id?: unknown } | null)?.id;
    if (typeof id === "string") ids.add(id);
  }
  return ids;
}

/** 1-based line of the first `"needle"` in lesson.json; 1 if absent. */
export function lineIn(specText: string, needle: string): number {
  const quoted = JSON.stringify(needle);
  const lines = specText.replace(/\r\n/g, "\n").split("\n");
  const at = lines.findIndex((l) => l.includes(quoted));
  return at === -1 ? 1 : at + 1;
}

function unknownIds(lesson: LessonInput, ctx: RuleContext): Issue[] {
  const spec = lesson.spec;
  if (!spec) return [];
  const issues: Issue[] = [];
  const add = (line: number, message: string) =>
    issues.push({ file: lesson.specPath, line, ruleId: "unknown-ids", message });
  const unknown = (kind: string, id: string, file: string) =>
    add(
      lineIn(lesson.specText, id),
      `${kind} “${id}” is not in ${file}. Use an id from that file.`,
    );

  const trackKnown = TRACK_IDS.has(spec.track);
  if (!trackKnown) unknown("Track", spec.track, "src/content/tracks.ts");

  const concepts = new Map(ctx.conceptMap.concepts.map((c) => [c.id, c]));
  for (const id of spec.concepts) {
    const concept = concepts.get(id);
    if (!concept) {
      unknown("Concept", id, "research/concept-map.json");
      continue;
    }
    // With an unknown track every concept would mismatch for the same reason; Track is the report.
    if (!trackKnown) continue;
    if (concept.track === spec.track && spec.chapter === `part-${concept.part.toLowerCase()}`) {
      continue;
    }
    add(
      lineIn(lesson.specText, "chapter"),
      `Chapter “${spec.chapter}” does not match concept “${id}”, which is in ${concept.track}, part ${concept.part}. Fix chapter or the concept list.`,
    );
  }

  const roles = idsOf(ctx.roles);
  for (const id of spec.roles) if (!roles.has(id)) unknown("Role", id, "research/roles.json");
  const competencies = idsOf(ctx.competencies);
  for (const id of spec.competencies) {
    if (!competencies.has(id)) unknown("Competency", id, "research/competencies.json");
  }
  return issues;
}

function duration(lesson: LessonInput): Issue[] {
  const spec = lesson.spec;
  if (!spec) return [];
  const n = spec.durationMin;
  if (n >= MIN_DURATION_MIN && n <= MAX_DURATION_MIN) return [];
  return [
    {
      file: lesson.specPath,
      line: lineIn(lesson.specText, "durationMin"),
      ruleId: "duration",
      message: `durationMin is ${n}; a lesson takes ${MIN_DURATION_MIN} to ${MAX_DURATION_MIN} minutes. Change durationMin or split the lesson.`,
    },
  ];
}

export const idsRules: readonly RuleEntry[] = [
  { id: "unknown-ids", run: unknownIds },
  { id: "duration", run: duration },
];
