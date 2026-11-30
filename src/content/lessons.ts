// Typed access to the lessons this build includes. The list and the loaders come from the
// build-time virtual module (scripts/lib/content/vite-plugin.ts): a lesson missing here was left
// out of the build on purpose (draft, fixture) and has no chunk. The curriculum, cited sources,
// concept summaries, study order and What's new come from the same module, so the app never
// bundles the research files.
import {
  type ActivitiesSlice,
  type ActivityEntry,
  type Curriculum,
  type CurriculumPart,
  type CurriculumTrack,
  type DatasetSummary,
  type GlossarySummary,
  lessons as includedLessons,
  loaders as includedLoaders,
  type LessonEntry,
  type LessonStepSpec,
  activities as moduleActivities,
  appTour as moduleAppTour,
  buildDate as moduleBuildDate,
  citations as moduleCitations,
  conceptSummaries as moduleConceptSummaries,
  curriculum as moduleCurriculum,
  datasets as moduleDatasets,
  glossary as moduleGlossary,
  order as moduleOrder,
  ruleSources as moduleRuleSources,
  sources as moduleSources,
  stepHeadings as moduleStepHeadings,
  whatsNew as moduleWhatsNew,
  type SourceSummary,
  type WhatsNew,
} from "virtual:tnk-lessons";

export type {
  ActivitiesSlice,
  ActivityEntry,
  Curriculum,
  CurriculumPart,
  CurriculumTrack,
  DatasetSummary,
  GlossarySummary,
  LessonEntry,
  LessonStepSpec,
  SourceSummary,
  WhatsNew,
};

export const lessons: readonly LessonEntry[] = includedLessons;
export const loaders = includedLoaders;
export const curriculum: Curriculum = moduleCurriculum;
export const conceptSummaries: Readonly<Record<string, string>> = moduleConceptSummaries;
export const order: readonly string[] = moduleOrder;
export const whatsNew: WhatsNew = moduleWhatsNew;
export const buildDate: string = moduleBuildDate;
/** The Track 0 activities and the concept-map order of that track's concepts (07-16). */
export const activities: ActivitiesSlice = moduleActivities;
/** The app tour lesson when this build includes it, else `null` (the shell footer link, D-14). */
export const appTour: { id: string; title: string } | null = moduleAppTour;

/** The heading text of one screen as the lesson shows it, or undefined when the screen has none. */
export function stepHeading(lessonId: string, stepId: string): string | undefined {
  const steps = Object.hasOwn(moduleStepHeadings, lessonId)
    ? moduleStepHeadings[lessonId]
    : undefined;
  return steps && Object.hasOwn(steps, stepId) ? steps[stepId] : undefined;
}

export function findLesson(id: string): LessonEntry | undefined {
  return lessons.find((lesson) => lesson.id === id);
}

export function trackById(id: string): CurriculumTrack | undefined {
  return curriculum.tracks.find((track) => track.id === id);
}

/** The sources cited on one screen, in source-line order (empty for a screen with no claim). */
export function citationsFor(lessonId: string, stepId: string): readonly string[] {
  const steps = Object.hasOwn(moduleCitations, lessonId) ? moduleCitations[lessonId] : undefined;
  return steps && Object.hasOwn(steps, stepId) ? (steps[stepId] ?? []) : [];
}

/** The published dataset behind a `data:<dataset>/<version>` key or a "<dataset>/<version>" id. */
export function datasetByKey(key: string): DatasetSummary | undefined {
  const id = key.startsWith("data:") ? key.slice("data:".length) : key;
  return Object.hasOwn(moduleDatasets, id) ? moduleDatasets[id] : undefined;
}

/** The glossary entry behind a `<Term id>`, if an included lesson marks it (D-13). */
export function glossaryEntry(id: string): GlossarySummary | undefined {
  return Object.hasOwn(moduleGlossary, id) ? moduleGlossary[id] : undefined;
}

/** The registry id of a lesson's first `<Rule>`, if it has one. */
export function firstRuleSource(lessonId: string): string | undefined {
  return Object.hasOwn(moduleRuleSources, lessonId) ? moduleRuleSources[lessonId] : undefined;
}

/** The registry entry behind a cited source id (an alias resolves to its target entry). */
export function sourceById(id: string): SourceSummary | undefined {
  return Object.hasOwn(moduleSources, id) ? moduleSources[id] : undefined;
}
