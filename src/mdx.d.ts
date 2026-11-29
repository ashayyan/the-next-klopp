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

  /** A lesson this build includes. `dir` is root-relative with forward slashes. */
  export type LessonEntry = LessonSpec & { fixture: boolean; dir: string };

  /** Lessons chosen at build time (drafts and fixtures never reach the study build). */
  export const lessons: LessonEntry[];
  /** One lazy MDX loader per included lesson id. An excluded lesson has no loader and no chunk. */
  export const loaders: Record<string, () => Promise<{ default: MDXContent }>>;
  /** Track titles, numbers and per-part concept counts (never the concept map itself). */
  export const curriculum: Curriculum;
  /** Registry entries cited by included lessons only, keyed by the id as cited (aliases resolved). */
  export const sources: Record<string, SourceSummary>;
  /** Summary of the first concept of every included lesson, keyed by concept id. */
  export const conceptSummaries: Record<string, string>;
  /** Included lesson ids in study order: track, chapter, first-concept position, id. */
  export const order: string[];
  export const whatsNew: WhatsNew;
  /** YYYY-MM-DD, local date of the build. */
  export const buildDate: string;
  /**
   * Per lesson id and step id: the cited registry ids in order of first appearance (aliases
   * resolved). A chip's number is its source's position here plus one; the source line lists them.
   */
  export const citations: Record<string, Record<string, string[]>>;
  /** Per lesson id, the registry id of its first `<Rule>` (the regulation title date line). */
  export const ruleSources: Record<string, string>;
  /** Published datasets cited by included lessons, keyed "<dataset>/<version>". */
  export const datasets: Record<string, DatasetSummary>;
  /** Glossary entries an included lesson marks with `<Term id>`, keyed by id. */
  export const glossary: Record<string, GlossarySummary>;
  /** Per lesson id and step id: the heading text of that screen (home's recap names it). */
  export const stepHeadings: Record<string, Record<string, string>>;
}
