// Id and length rules (CONT-02, QA-04): every track, concept, role and competency a lesson names
// exists in the frozen data (src/content/tracks.ts, research/concept-map.json, research/roles.json,
// research/competencies.json), so the role report counts only real roles (threat T-05-23); the
// chapter agrees with the lessons' concepts; durationMin is 5 to 12. Issues sit on the line of the
// offending id in lesson.json, else line 1. Erasable TypeScript only.
import { TRACKS } from "../../../../src/content/tracks.ts";
import { INVALID_FIXTURES_DIR } from "../discover.ts";
import { asNode, isJsxElement, lineOf, stringAttribute, walk } from "../parse.ts";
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

/**
 * True for a lesson the cross-lesson content rules (chapters, chapter-end, prereq-shipped) count: a
 * real lesson, or a lesson of an invalid-rule folder under test. The valid test fixtures
 * (content/_fixtures/fx-*) are not part of the curriculum.
 */
export function isStudyLesson(lesson: LessonInput): boolean {
  return lesson.fixture === false || lesson.dir.startsWith(`${INVALID_FIXTURES_DIR}/`);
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

  // `<ConnectRow concept>` names the next idea; it must be a concept of the map (07-07, T-07-16).
  if (!lesson.parseError) {
    walk(asNode(lesson.tree), (node) => {
      if (!isJsxElement(node) || node.name !== "ConnectRow") return;
      const id = stringAttribute(node, "concept") ?? "";
      // The `to` form (08-20) names an app route, not a concept; `link-scheme` checks it.
      if (id === "" && stringAttribute(node, "to") !== undefined) return;
      if (concepts.has(id)) return;
      issues.push({
        file: lesson.mdxPath,
        line: lineOf(node),
        ruleId: "unknown-ids",
        message: `Concept “${id}” in <ConnectRow> is not in research/concept-map.json. Use an id from that file.`,
      });
    });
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

/** Folders the generic invalid-fixture test loads; their names follow the rule, not the id. */
const INVALID_DIR = "content/_fixtures/invalid/";

/**
 * Lesson ids are unique, and a lesson's folder matches its spec (WR-10): two specs with one id
 * would shadow each other in the build's loaders, in findLesson, in the prerequisite graph and in
 * check-frozen. A track lesson lives in `content/tracks/<track>/<chapter>/<id>/`, a fixture in
 * `content/_fixtures/<id>/`.
 */
function lessonId(lesson: LessonInput, ctx: RuleContext): Issue[] {
  const spec = lesson.spec;
  if (!spec) return [];
  const issues: Issue[] = [];
  const add = (line: number, message: string) =>
    issues.push({ file: lesson.specPath, line, ruleId: "lesson-id", message });
  const others = ctx.lessons.filter((l) => l !== lesson && l.spec?.id === spec.id);
  if (others.length > 0) {
    add(
      lineIn(lesson.specText, spec.id),
      `Lesson id “${spec.id}” is also used by ${others.map((l) => l.dir).join(", ")}. Give every lesson its own id.`,
    );
  }
  if (lesson.dir.startsWith(INVALID_DIR)) return issues;
  const expected = lesson.fixture
    ? `content/_fixtures/${spec.id}`
    : `content/tracks/${spec.track}/${spec.chapter}/${spec.id}`;
  if (lesson.dir !== expected) {
    add(
      lineIn(lesson.specText, spec.id),
      `Lesson “${spec.id}” is in ${lesson.dir}, but its id, track and chapter put it in ${expected}. Move the folder or fix lesson.json.`,
    );
  }
  return issues;
}

/**
 * The group a lesson is compared in: every real and valid-fixture lesson shares one group, and the
 * lessons of one invalid-rule folder form their own, so a failing fixture never trips another.
 */
function quizGroup(lesson: LessonInput): string {
  if (!lesson.dir.startsWith(INVALID_DIR)) return "";
  return lesson.dir.slice(INVALID_DIR.length).split("/")[0] ?? "";
}

const none = (): Issue[] => [];

/**
 * A quiz item id is used by one lesson only (08.1 Pitfall 8, threat T-08.1-05). Quiz ids are the
 * spaced-review card keys and the walker's answer keys, so a second lesson reusing one would
 * overwrite the first lesson's card state. Lessons are read in discovery order; the first lesson to
 * use an id owns it and each later one is reported at its own line of that id in lesson.json. An id
 * repeated inside one lesson is the schema and quiz-ref's concern, not this rule's.
 */
function quizIdUnique(ctx: RuleContext): Issue[] {
  const owner = new Map<string, string>();
  const issues: Issue[] = [];
  for (const lesson of ctx.lessons) {
    const spec = lesson.spec;
    if (!spec) continue;
    const group = quizGroup(lesson);
    const own = new Set(spec.quiz.map((q) => q.id));
    for (const id of own) {
      const key = `${group}|${id}`;
      const first = owner.get(key);
      if (first === undefined) {
        owner.set(key, spec.id);
        continue;
      }
      if (first === spec.id) continue;
      issues.push({
        file: lesson.specPath,
        line: lineIn(lesson.specText, id),
        ruleId: "quiz-id-unique",
        message: `Quiz item “${id}” is also used by lesson “${first}”. Quiz item ids are review-card keys; rename one.`,
      });
    }
  }
  return issues;
}

export const idsRules: readonly RuleEntry[] = [
  { id: "lesson-id", run: lessonId },
  { id: "unknown-ids", run: unknownIds },
  { id: "duration", run: duration },
  { id: "quiz-id-unique", run: none, runOnce: quizIdUnique },
];
