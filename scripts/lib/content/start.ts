// The data behind `virtual:tnk-start` (07-05): the placement questions, the PFSA course list (its own
// file and status since ADR 0020: a build carries it only when content/pfsa/pfsa.json is selected), the
// titles of the placement concepts, the lesson or track each one leads to and the registry entries
// the Start Here chips show. The lazy /start routes import it; the shell chunk never does, so no
// placement string reaches home (RESEARCH Pitfall 8). Pure and Vite-free, so it is unit-tested on its
// own. Since 07-12 it also carries the Role Map data (the role cards, the role titles, the shipped
// lessons per role and the registry entries the cards cite). Erasable TypeScript only.

import { TRACKS } from "../../../src/content/tracks.ts";
import { GOALS_SOURCE_IDS, GUESS_SOURCE_ID } from "../../../src/placement/sourceIds.ts";
import type { Pfsa } from "../../../src/schemas/pfsa.ts";
import type { Placement, PlacementPart } from "../../../src/schemas/placement.ts";
import type { RoleCards } from "../../../src/schemas/roleCards.ts";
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

/** A role of research/roles.json with its tier from the role cards. */
export interface StartRole {
  id: string;
  title: string;
  tier: "senior" | "supporting";
}

/** A shipped lesson that builds a role: its title and the in-app route. */
export interface RoleLessonRef {
  id: string;
  title: string;
  route: string;
}

/** The PFSA list as the build carries it: the cited source and the courses, never the status or author. */
export type StartPfsa = Pick<Pfsa, "source" | "courses">;

export interface StartModuleData {
  /** The parts and their items, or null when this build leaves placement out. */
  placement: { parts: PlacementPart[] } | null;
  /** The PFSA course list, or null when this build leaves it out (a draft file in the study build). */
  pfsa: StartPfsa | null;
  /** The concepts of the placement items, keyed by id. */
  concepts: Record<string, StartConcept>;
  /** Per placement concept: the title of the lesson that teaches it, else its track title. */
  meetIn: Record<string, string>;
  sources: Record<string, SourceSummary>;
  /** The role cards of the Role Map, or null when this build leaves them out (a draft file). */
  roleCards: RoleCards | null;
  /** The 15 roles in research/roles.json order; empty without role cards. */
  roles: StartRole[];
  /** Per role id: the included, shipped, non-fixture lessons whose roles contain it, in study order. */
  roleLessons: Record<string, RoleLessonRef[]>;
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
  /** The role ids the lesson serves (lesson spec `roles`). */
  roles?: readonly string[];
}

export interface StartInput {
  placement: Placement | null;
  /** False when `selectContent` leaves the file out of this build (a draft in the study build). */
  selected: boolean;
  /** The parsed content/pfsa/pfsa.json, or null when the tree has none (ADR 0020). */
  pfsa?: Pfsa | null;
  /** False when `selectContent` leaves the PFSA list out of this build (a draft file in the study build). */
  pfsaSelected?: boolean;
  conceptMap: { concepts: readonly TitledConcept[] };
  registry: readonly RegistryEntryLike[];
  aliases: AliasesLike;
  /** The lessons this build includes (fixtures included; they are filtered here). */
  lessons: readonly StartLesson[];
  /** The parsed content/roles/role-cards.json, or null when the tree has none. */
  roleCards?: RoleCards | null;
  /** False when `selectContent` leaves the role cards out of this build (a draft file in the study build). */
  roleCardsSelected?: boolean;
  /** research/roles.json: the full title of each role. */
  roleTitles?: readonly { id: string; title: string }[];
}

const EMPTY: StartModuleData = {
  placement: null,
  pfsa: null,
  concepts: {},
  meetIn: {},
  sources: {},
  roleCards: null,
  roles: [],
  roleLessons: {},
};

/** True for a lesson the learner can really open and that teaches: shipped, shippable or the golden reference. */
function teaches(lesson: StartLesson): boolean {
  return (
    !lesson.fixture &&
    (lesson.status === "shipped" || lesson.status === "shippable" || lesson.reference === true)
  );
}

/** True for a lesson the Role Map may list: shipped and not a fixture (D-34; never a draft or a reference). */
function shipped(lesson: StartLesson): boolean {
  return !lesson.fixture && lesson.status === "shipped";
}

/** The role slices (07-12): cards, titles in roles.json order, and the shipped lessons per role. */
function buildRoleData(
  input: StartInput,
): Pick<StartModuleData, "roleCards" | "roles" | "roleLessons"> {
  const cards = input.roleCards ?? null;
  if (cards === null || input.roleCardsSelected === false) {
    return { roleCards: null, roles: [], roleLessons: {} };
  }
  const tierOf = new Map(cards.roles.map((card) => [card.id, card.tier]));
  const roles: StartRole[] = (input.roleTitles ?? []).flatMap((role) => {
    const tier = tierOf.get(role.id);
    return tier === undefined ? [] : [{ id: role.id, title: role.title, tier }];
  });
  const lessons = input.lessons.filter(shipped);
  const order = studyOrder(input.conceptMap, lessons);
  const roleLessons: Record<string, RoleLessonRef[]> = {};
  for (const role of roles) {
    roleLessons[role.id] = order.flatMap((id) => {
      const lesson = lessons.find((l) => l.id === id);
      return lesson?.roles?.includes(role.id)
        ? [{ id, title: lesson.title, route: `/learn/${id}` }]
        : [];
    });
  }
  return { roleCards: cards, roles, roleLessons };
}

/** Every registry id a role card cites, in order of first appearance. */
function roleCardSources(cards: RoleCards | null): string[] {
  if (cards === null) return [];
  const lines = cards.roles.flatMap((card) => [
    card.purpose,
    card.reportsTo,
    ...(card.responsibilities ?? []),
    ...(card.decisions ?? []),
  ]);
  return lines.flatMap((line) => ("notStated" in line ? [] : line.sources));
}

/**
 * The PFSA list of the build: only when its own file is selected (ADR 0020). The placement status
 * plays no part, so a draft list never ships beside shipped questions and the other way round.
 */
function buildPfsa(input: StartInput): StartPfsa | null {
  const file = input.pfsa ?? null;
  if (file === null || input.pfsaSelected === false) return null;
  return { source: file.source, courses: file.courses };
}

export function buildStartData(input: StartInput): StartModuleData {
  const { placement } = input;
  const roleData = buildRoleData(input);
  const roleSources = roleCardSources(roleData.roleCards);
  const pfsa = buildPfsa(input);
  const pfsaSources = pfsa === null ? [] : [pfsa.source];
  if (placement === null || !input.selected) {
    return {
      ...EMPTY,
      ...roleData,
      pfsa,
      sources: buildSourcesSlice(input.registry, input.aliases, [
        ...pfsaSources,
        ...roleSources,
        ...GOALS_SOURCE_IDS,
      ]),
    };
  }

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
    ...pfsaSources,
    ...placement.parts.flatMap((part) => part.items.flatMap((item) => item.sources)),
    ...roleSources,
    ...GOALS_SOURCE_IDS,
  ];
  return {
    placement: { parts: placement.parts },
    pfsa,
    concepts,
    meetIn,
    sources: buildSourcesSlice(input.registry, input.aliases, cited),
    ...roleData,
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
    `export const roleCards = ${JSON.stringify(data.roleCards)};`,
    `export const roles = ${JSON.stringify(data.roles)};`,
    `export const roleLessons = ${JSON.stringify(data.roleLessons)};`,
    "",
  ].join("\n");
}
