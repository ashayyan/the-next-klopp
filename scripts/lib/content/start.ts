// The data behind `virtual:tnk-start` (07-05): the placement questions, the PFSA course list, the
// titles of the placement concepts, the lesson or track each one leads to and the registry entries
// the Start Here chips show. The lazy /start routes import it; the shell chunk never does, so no
// placement string reaches home (RESEARCH Pitfall 8). Pure and Vite-free, so it is unit-tested on its
// own. Erasable TypeScript only.

import { TRACKS } from "../../../src/content/tracks.ts";
import { GUESS_SOURCE_ID } from "../../../src/placement/sourceIds.ts";
import type { Placement, PlacementPart } from "../../../src/schemas/placement.ts";
import {
  type AliasesLike,
  buildSourcesSlice,
  type ConceptLike,
  type LessonLike,
  type RegistryEntryLike,
  type SourceSummary,
  studyOrder,
} from "./curriculum.ts";

/** A concept the placement tests: its words and the track it belongs to. */
export interface StartConcept {
  id: string;
  title: string;
  summary: string;
  track: string;
  trackTitle: string;
  trackNumber: number;
}

export interface StartModuleData {
  /** The parts and their items, or null when this build leaves placement out. */
  placement: { parts: PlacementPart[] } | null;
  pfsa: Placement["pfsa"] | null;
  /** The concepts of the placement items, keyed by id. */
  concepts: Record<string, StartConcept>;
  /** Per placement concept: the title of the lesson that teaches it, else its track title. */
  meetIn: Record<string, string>;
  sources: Record<string, SourceSummary>;
}

/** The part of a concept-map entry this module reads. */
export interface TitledConcept extends ConceptLike {
  title: string;
  prerequisites?: unknown;
}

/** The part of an included lesson this module reads. */
export interface StartLesson extends LessonLike {
  title: string;
  status: string;
  fixture: boolean;
  reference?: boolean;
}

export interface StartInput {
  placement: Placement | null;
  /** False when `selectContent` leaves the file out of this build (a draft in the study build). */
  selected: boolean;
  conceptMap: { concepts: readonly TitledConcept[] };
  registry: readonly RegistryEntryLike[];
  aliases: AliasesLike;
  /** The lessons this build includes (fixtures included; they are filtered here). */
  lessons: readonly StartLesson[];
}

const EMPTY: StartModuleData = {
  placement: null,
  pfsa: null,
  concepts: {},
  meetIn: {},
  sources: {},
};

/** True for a lesson the learner can really open and that teaches: shipped, shippable or the golden reference. */
function teaches(lesson: StartLesson): boolean {
  return (
    !lesson.fixture &&
    (lesson.status === "shipped" || lesson.status === "shippable" || lesson.reference === true)
  );
}

export function buildStartData(input: StartInput): StartModuleData {
  const { placement } = input;
  if (placement === null || !input.selected) return { ...EMPTY };

  const conceptIds = [
    ...new Set(placement.parts.flatMap((part) => part.items.map((item) => item.concept))),
  ];
  const byId = new Map(input.conceptMap.concepts.map((c) => [c.id, c]));
  const trackOf = new Map(TRACKS.map((t) => [t.id, t]));
  const concepts: Record<string, StartConcept> = {};
  for (const id of conceptIds) {
    const c = byId.get(id);
    if (!c) continue;
    const track = trackOf.get(c.track);
    concepts[id] = {
      id,
      title: c.title,
      summary: c.summary,
      track: c.track,
      trackTitle: track?.title ?? c.track,
      trackNumber: track?.number ?? 0,
    };
  }

  // The lesson that teaches a concept, first in study order; else the track it sits in.
  const teachers = input.lessons.filter(teaches);
  const ordered = studyOrder(input.conceptMap, teachers);
  const meetIn: Record<string, string> = {};
  for (const id of conceptIds) {
    const lessonId = ordered.find((l) => teachers.find((t) => t.id === l)?.concepts.includes(id));
    const lesson = teachers.find((t) => t.id === lessonId);
    meetIn[id] = lesson?.title ?? concepts[id]?.trackTitle ?? "its track";
  }

  const cited = [
    GUESS_SOURCE_ID,
    placement.pfsa.source,
    ...placement.parts.flatMap((part) => part.items.flatMap((item) => item.sources)),
  ];
  return {
    placement: { parts: placement.parts },
    pfsa: placement.pfsa,
    concepts,
    meetIn,
    sources: buildSourcesSlice(input.registry, input.aliases, cited),
  };
}

/** The module source; every value is written with JSON.stringify (ADR 0006). */
export function renderStartModule(data: StartModuleData): string {
  return [
    `export const placement = ${JSON.stringify(data.placement)};`,
    `export const pfsa = ${JSON.stringify(data.pfsa)};`,
    `export const concepts = ${JSON.stringify(data.concepts)};`,
    `export const meetIn = ${JSON.stringify(data.meetIn)};`,
    `export const sources = ${JSON.stringify(data.sources)};`,
    "",
  ].join("\n");
}
