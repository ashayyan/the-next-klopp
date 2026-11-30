// tsconfig `types` lists only vite/client and node, which switches off automatic @types loading,
// so the MDX module types are referenced here explicitly (05-RESEARCH Pitfall 10).
/// <reference types="mdx" />

declare module "virtual:tnk-lessons" {
  import type { MDXContent } from "mdx/types";

  /** The frozen lesson spec v1, inferred from the Zod mirror of schemas/lesson.schema.json. */
  export type LessonSpec = import("./schemas/lesson.ts").LessonSpec;
  /** One screen of a lesson: a stable id (the `<Step id>` in lesson.mdx) and its Lesson Loop stage. */
  export type LessonStepSpec = import("./schemas/lesson.ts").LessonStep;
  /** content/whats-new.json, validated at build. */
  export type WhatsNew = import("./schemas/lesson.ts").WhatsNew;
  /** 29 tracks in number order, each with its concept-map parts as chapters. */
  export type Curriculum = import("../scripts/lib/content/curriculum.ts").Curriculum;
  export type CurriculumTrack = import("../scripts/lib/content/curriculum.ts").CurriculumTrack;
  export type CurriculumPart = import("../scripts/lib/content/curriculum.ts").CurriculumPart;
  /** The display fields of one registry entry a source chip shows. */
  export type SourceSummary = import("../scripts/lib/content/curriculum.ts").SourceSummary;
  /** A published dataset a data-bound stat cites (catalog fields, licence in words). */
  export type DatasetSummary = import("../scripts/lib/content/vite-plugin.ts").DatasetSummary;
  /** One glossary entry a lesson marks: term, definition, registry ids and optional visual. */
  export type GlossarySummary = import("../scripts/lib/content/vite-plugin.ts").GlossarySlice;

  /**
   * What one lesson's own pages read (08-01, ADR 0026): its step headings, screen citations, first
   * rule's source, cited registry entries and datasets, glossary terms and concept summary.
   */
  export type LessonMeta = import("../scripts/lib/content/vite-plugin.ts").LessonMeta;

  /** One Track 0 activity: a page that is not a lesson (placement, goals, Role Map). */
  export type ActivityEntry = import("./schemas/activities.ts").Activity;
  /** The Track 0 activities and that track's concept ids in concept-map order. */
  export type ActivitiesSlice = import("../scripts/lib/content/vite-plugin.ts").ActivitiesSlice;
  export type TrackActivity = import("../scripts/lib/content/vite-plugin.ts").TrackActivity;

  /** A lesson this build includes, in full. `dir` is root-relative with forward slashes. */
  export type LessonEntry = LessonSpec & { fixture: boolean; dir: string };
  /**
   * The eager index entry of an included lesson (08-01, ADR 0026): its id, title, place, concepts,
   * prerequisites, time, effort, status and fixture flag; each step only as its id, stage and (for an
   * interaction that asks one quiz item) the interaction id and `itemId`; each quiz item only as its
   * id, type and `review` flag. The full spec loads through `specs`, the words through `metas`.
   */
  export type LessonSummary = Pick<
    LessonEntry,
    | "id"
    | "title"
    | "track"
    | "chapter"
    | "concepts"
    | "prerequisites"
    | "durationMin"
    | "effort"
    | "status"
    | "fixture"
  > & {
    steps: (Pick<LessonStepSpec, "id" | "stage"> & {
      interaction?: { id: string; props: { itemId: string } };
    })[];
    quiz: { id: string; type: LessonSpec["quiz"][number]["type"]; review?: boolean }[];
  };

  /** Lessons chosen at build time (drafts and fixtures never reach the study build), as summaries. */
  export const lessons: LessonSummary[];
  /** One lazy MDX loader per included lesson id. An excluded lesson has no loader and no chunk. */
  export const loaders: Record<string, () => Promise<{ default: MDXContent }>>;
  /** One lazy loader per included lesson id for its full spec (its own small chunk). */
  export const specs: Record<string, () => Promise<{ default: LessonEntry }>>;
  /** One lazy loader per included lesson id for its meta (`virtual:tnk-lesson-meta/<id>`, 08-01). */
  export const metas: Record<string, () => Promise<{ default: LessonMeta }>>;
  /** Track titles, numbers and per-part concept counts (never the concept map itself). */
  export const curriculum: Curriculum;
  /** Included lesson ids in study order: track, chapter, first-concept position, id. */
  export const order: string[];
  export const whatsNew: WhatsNew;
  /** YYYY-MM-DD, local date of the build. */
  export const buildDate: string;
  /** The Track 0 activities (07-16, D-36). */
  export const activities: ActivitiesSlice;
  /** The app tour lesson when this build includes it, else null: the footer link (07-16, D-14). */
  export const appTour: { id: string; title: string } | null;
  /** The Watch Gym missions this build includes, as ids in curriculum order (08-08); the rest is lazy. */
  export const missionIds: string[];
  /** One lazy loader per track that has a chapters file (`virtual:tnk-chapters/<track>`, 08-10). */
  export const chapterModules: Record<string, () => Promise<{ default: ChaptersModule }>>;
  /** One chapter of a track: its place, title and the included lessons it lists. */
  export type ChapterEntry = import("../scripts/lib/content/vite-plugin.ts").ChapterEntry;
  /** One track's chapters as the part page reads them. */
  export type ChaptersModule = import("../scripts/lib/content/vite-plugin.ts").ChaptersModule;
}

// One track's chapters (08-10, D-02, ADR 0022): only the part page imports it (through
// src/content/chapters.ts), so no chapter title reaches the shell chunk.
declare module "virtual:tnk-chapters/*" {
  const chapters: import("../scripts/lib/content/vite-plugin.ts").ChaptersModule;
  export default chapters;
}

// Authored Law illustrations (08-17, D-06, ADR 0024): one lazy module per scene a lesson names as
// `authored:<id>`, and the loader map only src/scene/authored.ts imports (dynamically).
declare module "virtual:tnk-scene/*" {
  const scene: unknown;
  export default scene;
}
declare module "virtual:tnk-authored-scenes" {
  /** One lazy loader per authored scene an included lesson names. */
  export const scenes: Record<string, () => Promise<{ default: unknown }>>;
}

// The Watch Gym missions (08-08, D-26): only the lazy /watch-gym routes import it (through
// src/watch-gym/missions.ts), so the shell carries the id list and no mission text.
declare module "virtual:tnk-watch-gym" {
  export type MissionEntry = import("../scripts/lib/content/vite-plugin.ts").MissionEntry;
  export type MissionClip = import("../scripts/lib/content/vite-plugin.ts").MissionClip;
  /** The included Level 1 missions in curriculum order. */
  export const missions: MissionEntry[];
}

// One lesson's meta (08-01, ADR 0026): only the shell's `metas` loaders import it.
declare module "virtual:tnk-lesson-meta/*" {
  const meta: import("../scripts/lib/content/vite-plugin.ts").LessonMeta;
  export default meta;
}

// The Start Here module (07-05): placement questions, PFSA list, concept words and sources. Only the
// lazy /start routes import it (through src/placement/content.ts), so the shell chunk carries none of it.
declare module "virtual:tnk-start" {
  /** A concept a placement item tests, with the track it sits in. */
  export type StartConcept = import("../scripts/lib/content/start.ts").StartConcept;
  export type StartPart = import("./schemas/placement.ts").PlacementPart;
  export type StartPfsa = import("../scripts/lib/content/start.ts").StartPfsa;
  export type StartSource = import("../scripts/lib/content/curriculum.ts").SourceSummary;
  export type StartRole = import("../scripts/lib/content/start.ts").StartRole;
  export type StartRoleLesson = import("../scripts/lib/content/start.ts").RoleLessonRef;
  export type StartRoleCards = import("./schemas/roleCards.ts").RoleCards;

  /** The four parts with their items, or null when this build leaves placement out. */
  export const placement: { parts: StartPart[] } | null;
  /** The PFSA course names (D-26), or null when this build leaves content/pfsa/pfsa.json out (a draft; ADR 0020). */
  export const pfsa: StartPfsa | null;
  /** The concepts of the placement items, keyed by id. */
  export const concepts: Record<string, StartConcept>;
  /** Per concept: the lesson that teaches it (shipped or the golden reference), else its track title. */
  export const meetIn: Record<string, string>;
  /** Registry entries the Start Here chips show, keyed by the id as cited. */
  export const sources: Record<string, StartSource>;
  /** The role cards of the Role Map (07-12), or null when this build leaves them out (a draft file). */
  export const roleCards: StartRoleCards | null;
  /** The roles of research/roles.json with their full titles and tiers, in file order; empty without cards. */
  export const roles: StartRole[];
  /** Per role id: the shipped lessons that build it, in study order. */
  export const roleLessons: Record<string, StartRoleLesson[]>;
}
