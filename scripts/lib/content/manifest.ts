// content/lesson-manifest.json: the generated list of lessons the walker (05-04), the bundle gate
// (05-19) and the role report (05-16) read instead of parsing lessons themselves. Written by
// `npm run validate -- --write`; a plain `npm run validate` fails when the committed file differs.
// Lessons sorted by id, fixed key order, LF endings. Erasable TypeScript only.
import type { ArrangeShapeItem, TapPitchItem } from "../../../src/schemas/lesson.ts";
import type { RuleContext } from "./rules/index.ts";

export const MANIFEST_PATH = "content/lesson-manifest.json";

export interface ManifestStep {
  id: string;
  /** The MDX `<Step>` id (`screen ?? id`). */
  screen: string;
  stage: string;
  heading: string | null;
  /** Line of the `<Step>` in lesson.mdx, 0 when the step is missing there. */
  line: number;
  words: number;
  /** Words of the step's `<Visual>` children, shown in the visual region (WR-02). */
  visualWords: number;
  interaction: { id: string; props: Record<string, unknown> } | null;
  dataRefs: string[];
}

/**
 * The answer key of one quiz item, for the walker's oracle. A choice item carries the option id and
 * its label; a pitch item carries its kind of answer (`point`, `zone` or `shape`) and the full
 * parsed item, whose answer is in canonical metres.
 */
export type ManifestQuiz =
  | { id: string; type: "choice"; answer: string; answerLabel: string }
  | { id: string; type: "tap-pitch"; answer: "point" | "zone"; item: TapPitchItem }
  | { id: string; type: "arrange-shape"; answer: "shape"; item: ArrangeShapeItem };

export interface ManifestLesson {
  id: string;
  title: string;
  status: string;
  fixture: boolean;
  /** Repo-relative folder, forward slashes. */
  dir: string;
  route: string;
  template: string;
  track: string;
  chapter: string;
  durationMin: number;
  /** Only on the golden lesson (`reference: true`); other lessons omit the key. */
  reference?: true;
  steps: ManifestStep[];
  quiz: ManifestQuiz[];
}

export interface LessonManifest {
  schemaVersion: 1;
  lessons: ManifestLesson[];
}

/** Every lesson whose lesson.json passes spec v1 (others are reported by the `schema` rule). */
export function buildManifest(ctx: RuleContext): LessonManifest {
  const lessons: ManifestLesson[] = [];
  for (const lesson of ctx.lessons) {
    const spec = lesson.spec;
    if (!spec) continue;
    lessons.push({
      id: spec.id,
      title: spec.title,
      status: spec.status,
      fixture: lesson.fixture,
      dir: lesson.dir,
      route: `/learn/${spec.id}`,
      template: spec.template,
      track: spec.track,
      chapter: spec.chapter,
      durationMin: spec.durationMin,
      ...(spec.reference === true ? { reference: true as const } : {}),
      steps: spec.steps.map((step) => {
        const screen = step.screen ?? step.id;
        const info = lesson.steps.find((s) => s.id === screen);
        return {
          id: step.id,
          screen,
          stage: step.stage,
          heading: info?.heading ?? null,
          line: info?.line ?? 0,
          words: info?.words ?? 0,
          visualWords: info?.visualWords ?? 0,
          interaction: step.interaction
            ? { id: step.interaction.id, props: step.interaction.props }
            : null,
          dataRefs: [...step.dataRefs],
        };
      }),
      quiz: spec.quiz.map((q): ManifestQuiz => {
        if (q.type === "tap-pitch") {
          return { id: q.id, type: q.type, answer: q.answer.kind, item: q };
        }
        if (q.type === "arrange-shape") return { id: q.id, type: q.type, answer: "shape", item: q };
        return {
          id: q.id,
          type: q.type,
          answer: q.answer,
          answerLabel: q.options.find((o) => o.id === q.answer)?.label ?? q.answer,
        };
      }),
    });
  }
  lessons.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  return { schemaVersion: 1, lessons };
}

export function renderManifest(manifest: LessonManifest): string {
  return `${JSON.stringify(manifest, null, 2)}\n`;
}

/**
 * True when the committed text holds the same manifest. Compared as parsed JSON, so a formatter
 * that only changes whitespace (Biome in lint-staged) never makes the file stale.
 */
export function manifestMatches(committed: string | null, manifest: LessonManifest): boolean {
  if (committed === null) return false;
  try {
    return JSON.stringify(JSON.parse(committed)) === JSON.stringify(manifest);
  } catch {
    return false;
  }
}
