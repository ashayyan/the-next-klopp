// Vite plugin for `virtual:tnk-lessons`: reads every lesson.json at build time and emits the
// lessons this build includes plus one lazy MDX loader each (05-RESEARCH Pattern 1).
// A lesson that is not emitted has no dynamic import, so it never becomes a chunk.
// It also emits the curriculum facts the app needs (track list, study order, What's new, build
// date), so the app never bundles the research files. Each lesson's own words (step headings, screen
// citations, cited registry slice, glossary terms, concept summary) go to that lesson's lazy meta
// module instead (08-01, ADR 0026), so the shell grows by an index entry per lesson.
// Erasable TypeScript only.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import type { Plugin } from "vite";
import { itemIdsOf } from "../../../src/content/itemIds.ts";
import { interactionSources } from "../../../src/interactions/citations.ts";
import { parseScene } from "../../../src/scene/validate.ts";
import {
  type Activities,
  type Activity,
  activitiesSchema,
} from "../../../src/schemas/activities.ts";
import { type ChapterEnd, type Chapters, chaptersSchema } from "../../../src/schemas/chapters.ts";
import {
  type Glossary,
  type GlossaryVisual,
  glossarySchema,
} from "../../../src/schemas/glossary.ts";
import {
  type LessonSpec,
  lessonSchema,
  type WhatsNew,
  whatsNewSchema,
} from "../../../src/schemas/lesson.ts";
import { type Pfsa, pfsaSchema } from "../../../src/schemas/pfsa.ts";
import { type Placement, placementSchema } from "../../../src/schemas/placement.ts";
import { type RoleCards, roleCardsSchema } from "../../../src/schemas/roleCards.ts";
import {
  type Mission,
  type MissionQuestion,
  missionSchema,
  type Reconstruction,
} from "../../../src/schemas/watchGym.ts";
import { type Claim, extractClaims, stepCitationOrder } from "./claims.ts";
import { MISSION_FILE, WATCH_GYM_DIRS } from "./context.ts";
import {
  type AliasesLike,
  buildConceptSummaries,
  buildCurriculum,
  buildSourcesSlice,
  type ConceptMapLike,
  type Curriculum,
  type RegistryEntryLike,
  type SourceSummary,
  studyOrder,
} from "./curriculum.ts";
import { discoverLessonDirs } from "./discover.ts";
import { asNode, isJsxElement, parseLesson, stringAttribute, walk } from "./parse.ts";
import { type SelectMode, selectContent, selectLessons } from "./select.ts";
import { buildStartData, renderStartModule, type TitledConcept } from "./start.ts";
import { extractSteps } from "./steps.ts";

export const VIRTUAL_ID = "virtual:tnk-lessons";
const RESOLVED_ID = `\0${VIRTUAL_ID}`;
/** The second module (07-05): the placement questions and their sources, imported only by the lazy /start routes. */
export const START_VIRTUAL_ID = "virtual:tnk-start";
const RESOLVED_START_ID = `\0${START_VIRTUAL_ID}`;
/**
 * One module per included lesson (07-19 gap closure): `virtual:tnk-lesson-spec/<id>` default-exports
 * that lesson's full spec. `virtual:tnk-lessons` lists every lesson as a summary (steps as id and
 * stage, quiz items as ids) plus one lazy loader per lesson here, so a lesson route loads only the
 * open lesson's steps and quiz, never every lesson's.
 */
export const SPEC_VIRTUAL_PREFIX = "virtual:tnk-lesson-spec/";
const RESOLVED_SPEC_PREFIX = `\0${SPEC_VIRTUAL_PREFIX}`;
/**
 * One more module per included lesson (08-01, ADR 0026): `virtual:tnk-lesson-meta/<id>` default-exports
 * what only that lesson's own pages read (its step headings, the sources of each screen, its glossary
 * terms, its concept summary). The shell keeps one lazy loader per lesson in `metas`, so adding a
 * lesson adds an index entry to the shell and nothing else.
 */
export const META_VIRTUAL_PREFIX = "virtual:tnk-lesson-meta/";
const RESOLVED_META_PREFIX = `\0${META_VIRTUAL_PREFIX}`;
/**
 * The Watch Gym missions of this build (08-08, D-26, ADR 0011): one lazy module with every included
 * Level 1 mission, imported only by the `/watch-gym/*` routes. The shell module carries only the
 * ordered id list `missionIds`, so a mission adds an id to the shell and nothing else.
 */
export const WATCH_GYM_VIRTUAL_ID = "virtual:tnk-watch-gym";
const RESOLVED_WATCH_GYM_ID = `\0${WATCH_GYM_VIRTUAL_ID}`;
/**
 * One lazy module per track that has a chapters file (08-10, D-02, ADR 0022):
 * `virtual:tnk-chapters/<trackId>` default-exports that track's {@link ChaptersModule}. Only the part
 * page imports it, so no chapter title reaches the shell; the shell keeps one loader per such track
 * in `chapterModules`.
 */
export const CHAPTERS_VIRTUAL_PREFIX = "virtual:tnk-chapters/";
const RESOLVED_CHAPTERS_PREFIX = `\0${CHAPTERS_VIRTUAL_PREFIX}`;
/**
 * One lazy module per authored scene (08-17, D-06, ADR 0024): `virtual:tnk-scene/<id>` default-exports
 * the scene of content/scenes/<id>.json. A study or Vercel build gives a scene a module only when an
 * included lesson names it as `authored:<id>`, so an unreferenced scene never gets a chunk.
 */
export const SCENE_VIRTUAL_PREFIX = "virtual:tnk-scene/";
const RESOLVED_SCENE_PREFIX = `\0${SCENE_VIRTUAL_PREFIX}`;
/**
 * The loader map of those modules: `virtual:tnk-authored-scenes` exports one lazy loader per
 * referenced scene. Only `src/scene/authored.ts` imports it, and only by dynamic import.
 */
export const AUTHORED_SCENES_VIRTUAL_ID = "virtual:tnk-authored-scenes";
const RESOLVED_AUTHORED_SCENES_ID = `\0${AUTHORED_SCENES_VIRTUAL_ID}`;
/** The folder of the authored scenes, root-relative; no `public/data/authored` exists (ADR 0024). */
export const AUTHORED_SCENES_DIR = "content/scenes";
/** The chapter list whose order puts missions in curriculum order (08-10); absent until it exists. */
export const MISSION_CHAPTERS_FILE = "content/tracks/t01-the-game/chapters.json";
/** The file behind {@link START_VIRTUAL_ID}; editing it rebuilds that module in dev. */
export const PLACEMENT_FILE = "content/placement/placement.json";
/** The role cards of the Role Map (07-12) and the role titles; also behind {@link START_VIRTUAL_ID}. */
export const ROLE_CARDS_FILE = "content/roles/role-cards.json";
export const ROLES_FILE = "research/roles.json";
/** The PFSA course list (D-26), its own unit with its own status since ADR 0020; also behind {@link START_VIRTUAL_ID}. */
export const PFSA_FILE = "content/pfsa/pfsa.json";
/**
 * The activities of each track (07-16, 08-14): a few lines in content/tracks/<track>/activities.json,
 * listed on that track's page; part of `virtual:tnk-lessons`. Track 0 lists them with its lessons in
 * curriculum order; any other track lists them as rows under its parts.
 */
export const ACTIVITIES_FILE_RE = /^content\/tracks\/([^/]+)\/activities\.json$/;
/** The track whose activities sit among its lessons in concept-map order (Start here). */
export const ACTIVITIES_TRACK = "t00-start-here";
/**
 * The app tour lesson the shell footer links to (07-16, D-14). Its id lives here, at build time, and
 * reaches the client only through `appTour` when the lesson is in the build: a bundle that leaves the
 * lesson out must not carry its id or title (the content-leak gate).
 */
export const APP_TOUR_LESSON = "how-the-app-works";

export interface DiscoveredLesson {
  /** The parsed, schema-valid lesson.json (lesson spec v1). */
  spec: LessonSpec;
  fixture: boolean;
  /** Root-relative folder with forward slashes, e.g. `/content/_fixtures/fx-a-goal-in-ten-actions`. */
  dir: string;
}

/** The first schema issue as `<json-pointer>: <message>`, e.g. `/steps/0/stage: Invalid option…`. */
export function firstIssue(
  issues: readonly { path: readonly PropertyKey[]; message: string }[],
): string {
  const issue = issues[0];
  if (!issue) return "invalid lesson spec";
  const pointer = issue.path.map((p) => `/${String(p)}`).join("") || "/";
  return `${pointer}: ${issue.message}`;
}

function readLesson(root: string, segments: string[], fixture: boolean): DiscoveredLesson | null {
  const file = join(root, ...segments, "lesson.json");
  if (!existsSync(file)) return null;
  const dir = `/${segments.join("/")}`;
  let raw: unknown;
  try {
    raw = JSON.parse(readFileSync(file, "utf8"));
  } catch (error) {
    throw new Error(`${dir}/lesson.json: not valid JSON (${(error as Error).message})`);
  }
  // A lesson that breaks spec v1 stops the build and the dev server (threat T-05-16).
  const parsed = lessonSchema.safeParse(raw);
  if (!parsed.success) {
    throw new Error(`${dir}/lesson.json: ${firstIssue(parsed.error.issues)}`);
  }
  return { spec: parsed.data, fixture, dir };
}

/**
 * Finds `content/tracks/<track>/<chapter>/<lesson>/lesson.json` and
 * `content/_fixtures/<lesson>/lesson.json` under the Vite root, in a stable order.
 */
export function discoverLessons(root: string): DiscoveredLesson[] {
  const found: DiscoveredLesson[] = [];
  // The same walk as the validator and the freezer (IN-07).
  for (const { dir, fixture } of discoverLessonDirs(root)) {
    const entry = readLesson(root, dir.split("/"), fixture);
    if (entry) found.push(entry);
  }
  return found;
}

/** Root-relative data files the module reads besides the lessons; editing one rebuilds it in dev. */
export const DATA_FILES: readonly string[] = [
  "research/concept-map.json",
  "research/SOURCE_REGISTRY.json",
  "research/SOURCE_ALIASES.json",
  "content/whats-new.json",
  "content/glossary.json",
  "public/data/catalog.json",
];

/**
 * Everything the shell module exports besides the lesson index and its loaders. Nothing here grows
 * with the lessons beyond an id in `order` (08-01, ADR 0026); per-lesson words live in the meta
 * modules.
 */
export interface ModuleData {
  curriculum: Curriculum;
  order: string[];
  whatsNew: WhatsNew;
  buildDate: string;
  /**
   * The Track 0 activities and the concept-map order of that track's concepts, so the Track 0 page
   * lists lessons and activities in curriculum order without the concept map (07-16, D-36).
   */
  activities: ActivitiesSlice;
  /** The app tour lesson when this build includes it, else `null` (the footer link, D-14). */
  appTour: { id: string; title: string } | null;
  /** The ids of the Watch Gym missions this build includes, in curriculum order (08-08). */
  missionIds: string[];
  /** The tracks that have a chapters file; the shell holds one lazy loader per id (08-10). */
  chapterTracks: string[];
}

/** What one lesson's own pages read, in its `virtual:tnk-lesson-meta/<id>` module (08-01, ADR 0026). */
export interface LessonMeta {
  /**
   * The heading text of each screen (06-15): the recap on home names the exact screen the learner
   * left, with the heading it has today. A step without a heading has no entry.
   */
  stepHeadings: Record<string, string>;
  /**
   * Per step, the cited registry ids in order of first appearance (aliases resolved): the chip
   * numbers and the source line of that step (05-09).
   */
  citations: Record<string, string[]>;
  /** The registry id of the lesson's first `<Rule>` (the regulation template's title date line). */
  ruleSource: string | null;
  /**
   * The registry entries the lesson lists, cites or names on a glossary card, keyed by the id as
   * cited and by the resolved id (aliases resolved).
   */
  sources: Record<string, SourceSummary>;
  /** The published datasets the lesson's data-bound stats cite, keyed `<dataset>/<version>`. */
  datasets: Record<string, DatasetSummary>;
  /**
   * The glossary entries the lesson marks with `<Term id>`, keyed by id (D-13, ADR 0011 selection):
   * a term no included lesson uses never reaches the bundle.
   */
  glossary: Record<string, GlossarySlice>;
  /** The summary of the lesson's first concept, keyed by concept id (home's next-lesson line). */
  conceptSummaries: Record<string, string>;
  /**
   * The screen headings of the other included lessons this lesson's interactions show a step of,
   * keyed by lesson id (the loop lesson's stage cards name the golden lesson's screens). Only
   * headings travel: the linked lesson's own meta never loads on this route.
   */
  linkedHeadings: Record<string, Record<string, string>>;
}

/** What a non-Track-0 track page needs of an activity: no concept, so no lesson id reaches the shell. */
export type TrackActivity = Omit<Activity, "concept">;

/**
 * The Track 0 activity entries with the concept ids of the track in concept-map order, and the
 * activities of every other track by track id (08-14; a track without a file has no key).
 */
export interface ActivitiesSlice {
  entries: Activity[];
  conceptOrder: string[];
  byTrack: Record<string, TrackActivity[]>;
}

/** What a glossary card needs: the term, its definition, its registry ids and its visual. */
export interface GlossarySlice {
  term: string;
  definition: string;
  sources: string[];
  visual?: GlossaryVisual;
}

/** What a data credit shows: the source line's "Data: …" item and the data chip's popover. */
export interface DatasetSummary {
  dataset: string;
  version: string;
  /** Licence name in words ("CC BY 4.0"). */
  licence: string;
  licenceUrl?: string;
  attribution: string;
  /** ISO timestamp the version was generated (the popover's Checked row). */
  generatedAt?: string;
  /** Where the source can be read: the DOI in the attribution, if any. */
  url?: string;
}

/** The parts of public/data/catalog.json a data credit needs. */
export interface CatalogLike {
  datasets: {
    dataset: string;
    version?: string;
    license?: string;
    licenceUrl?: string;
    attribution?: string;
    generatedAt?: string;
  }[];
}

/** An SPDX licence id in words: "CC-BY-4.0" as "CC BY 4.0"; other ids are kept as written. */
export function licenceName(spdx: string): string {
  return /^CC-/.test(spdx) ? spdx.replaceAll("-", " ") : spdx;
}

/** The https://doi.org link for a "doi:10.…" in an attribution, else `undefined`. */
export function doiUrl(attribution: string): string | undefined {
  const doi = /\bdoi:\s*(10\.\d{4,9}\/\S+?)[.,;]?(?:\s|$)/i.exec(attribution)?.[1];
  return doi ? `https://doi.org/${doi}` : undefined;
}

/** Data credits for the cited `data:<dataset>/<version>` keys found in the catalog. */
export function buildDatasets(
  catalog: CatalogLike,
  keys: readonly string[],
): Record<string, DatasetSummary> {
  const out: Record<string, DatasetSummary> = {};
  for (const key of new Set(keys)) {
    if (!key.startsWith("data:")) continue;
    const id = key.slice("data:".length);
    const entry = catalog.datasets.find((d) => `${d.dataset}/${d.version ?? ""}` === id);
    if (!entry?.version) continue;
    const attribution = entry.attribution ?? "";
    const summary: DatasetSummary = {
      dataset: entry.dataset,
      version: entry.version,
      licence: licenceName(entry.license ?? "Not stated"),
      attribution,
    };
    if (entry.licenceUrl) summary.licenceUrl = entry.licenceUrl;
    if (entry.generatedAt) summary.generatedAt = entry.generatedAt;
    const url = doiUrl(attribution);
    if (url) summary.url = url;
    out[id] = summary;
  }
  return out;
}

/** The research and What's new files, read once per build (and again after a dev edit). */
export interface DataFiles {
  conceptMap: ConceptMapLike;
  registry: RegistryEntryLike[];
  aliases: AliasesLike;
  whatsNew: WhatsNew;
  catalog: CatalogLike;
  glossary: Glossary;
  /** Each track's activities file, keyed by track id (the folder name); a track without one has no key. */
  activities: Record<string, Activities>;
}

/** The folders of content/tracks/ that have an activities.json, as repo-relative paths keyed by track id. */
export function activityFiles(root: string): Record<string, string> {
  const base = join(root, "content", "tracks");
  if (!existsSync(base)) return {};
  const out: Record<string, string> = {};
  for (const d of readdirSync(base, { withFileTypes: true })
    .filter((e) => e.isDirectory())
    .sort((a, b) => (a.name < b.name ? -1 : 1))) {
    const rel = `content/tracks/${d.name}/activities.json`;
    if (existsSync(join(root, ...rel.split("/")))) out[d.name] = rel;
  }
  return out;
}

function readJsonFile(root: string, rel: string): unknown {
  try {
    return JSON.parse(readFileSync(join(root, ...rel.split("/")), "utf8"));
  } catch (error) {
    throw new Error(`/${rel}: not readable JSON (${(error as Error).message})`);
  }
}

/** Reads {@link DATA_FILES}; content/whats-new.json must pass `whatsNewSchema` or the build stops. */
export function readDataFiles(root: string): DataFiles {
  const whatsNew = whatsNewSchema.safeParse(readJsonFile(root, "content/whats-new.json"));
  if (!whatsNew.success) {
    throw new Error(`/content/whats-new.json: ${firstIssue(whatsNew.error.issues)}`);
  }
  // content/glossary.json must pass `glossarySchema` or the build stops, as an invalid lesson does.
  // A tree with no glossary file (a temporary --root) has an empty glossary.
  let glossary: Glossary = { schemaVersion: 1, entries: [] };
  if (existsSync(join(root, "content", "glossary.json"))) {
    const parsed = glossarySchema.safeParse(readJsonFile(root, "content/glossary.json"));
    if (!parsed.success) {
      throw new Error(`/content/glossary.json: ${firstIssue(parsed.error.issues)}`);
    }
    glossary = parsed.data;
  }
  // Every content/tracks/<track>/activities.json must pass `activitiesSchema` or the build stops.
  // A tree without any (a temporary --root) has no activities.
  const activities: Record<string, Activities> = {};
  for (const [track, rel] of Object.entries(activityFiles(root))) {
    const parsed = activitiesSchema.safeParse(readJsonFile(root, rel));
    if (!parsed.success) {
      throw new Error(`/${rel}: ${firstIssue(parsed.error.issues)}`);
    }
    activities[track] = parsed.data;
  }
  return {
    glossary,
    activities,
    conceptMap: readJsonFile(root, "research/concept-map.json") as ConceptMapLike,
    registry: readJsonFile(root, "research/SOURCE_REGISTRY.json") as RegistryEntryLike[],
    aliases: readJsonFile(root, "research/SOURCE_ALIASES.json") as AliasesLike,
    whatsNew: whatsNew.data,
    catalog: existsSync(join(root, "public", "data", "catalog.json"))
      ? (readJsonFile(root, "public/data/catalog.json") as CatalogLike)
      : { datasets: [] },
  };
}

/**
 * content/placement/placement.json, or `null` when the tree has none. A file that breaks its schema
 * stops the build and the dev server, naming the file, as an invalid lesson does (T-07-12).
 */
export function readPlacementFile(root: string): Placement | null {
  if (!existsSync(join(root, ...PLACEMENT_FILE.split("/")))) return null;
  const parsed = placementSchema.safeParse(readJsonFile(root, PLACEMENT_FILE));
  if (!parsed.success) throw new Error(`/${PLACEMENT_FILE}: ${firstIssue(parsed.error.issues)}`);
  return parsed.data;
}

/**
 * content/pfsa/pfsa.json, or `null` when the tree has none. A file that breaks its schema stops the
 * build and the dev server, naming the file, as the placement file does.
 */
export function readPfsaFile(root: string): Pfsa | null {
  if (!existsSync(join(root, ...PFSA_FILE.split("/")))) return null;
  const parsed = pfsaSchema.safeParse(readJsonFile(root, PFSA_FILE));
  if (!parsed.success) throw new Error(`/${PFSA_FILE}: ${firstIssue(parsed.error.issues)}`);
  return parsed.data;
}

/**
 * content/roles/role-cards.json, or `null` when the tree has none. A file that breaks its schema
 * stops the build and the dev server, naming the file (T-07-27).
 */
export function readRoleCardsFile(root: string): RoleCards | null {
  if (!existsSync(join(root, ...ROLE_CARDS_FILE.split("/")))) return null;
  const parsed = roleCardsSchema.safeParse(readJsonFile(root, ROLE_CARDS_FILE));
  if (!parsed.success) throw new Error(`/${ROLE_CARDS_FILE}: ${firstIssue(parsed.error.issues)}`);
  return parsed.data;
}

/** The id and full title of each role in research/roles.json order; empty for a tree with none. */
export function readRoleTitles(root: string): { id: string; title: string }[] {
  if (!existsSync(join(root, ...ROLES_FILE.split("/")))) return [];
  const raw = readJsonFile(root, ROLES_FILE);
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((entry: { id?: unknown; title?: unknown }) =>
    typeof entry.id === "string" && typeof entry.title === "string"
      ? [{ id: entry.id, title: entry.title }]
      : [],
  );
}

/** Local calendar date as YYYY-MM-DD. */
export function localDate(now: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/**
 * The claims of each included lesson, read from its lesson.mdx with the validator's own parser
 * (05-03), so the chip numbers and the validator see the same claim list. A lesson without an MDX
 * file has no claims; MDX that does not parse stops the build, as the MDX compiler would.
 */
export function readLessonClaims(
  root: string,
  included: readonly DiscoveredLesson[],
): Record<string, Claim[]> {
  const out: Record<string, Claim[]> = {};
  for (const lesson of included) {
    const file = join(root, ...lesson.dir.split("/").filter(Boolean), "lesson.mdx");
    if (!existsSync(file)) continue;
    out[lesson.spec.id] = extractClaims(parseLesson(file, readFileSync(file, "utf8")));
  }
  return out;
}

/**
 * The `<Term id>` ids each included lesson marks, in document order, read from its lesson.mdx with
 * the validator's own parser. A lesson without an MDX file marks none.
 */
export function readLessonTermIds(root: string, included: readonly DiscoveredLesson[]): string[] {
  const ids: string[] = [];
  for (const lesson of included) {
    const file = join(root, ...lesson.dir.split("/").filter(Boolean), "lesson.mdx");
    if (!existsSync(file)) continue;
    walk(asNode(parseLesson(file, readFileSync(file, "utf8"))), (node) => {
      if (!isJsxElement(node) || node.name !== "Term") return;
      const id = stringAttribute(node, "id");
      if (id !== undefined) ids.push(id);
    });
  }
  return ids;
}

/**
 * The heading of every screen of each included lesson, read from its lesson.mdx with the validator's
 * own step extractor, so home's recap and the lesson frame show the same words. A lesson without an
 * MDX file has none.
 */
export function readLessonStepHeadings(
  root: string,
  included: readonly DiscoveredLesson[],
): Record<string, Record<string, string>> {
  const out: Record<string, Record<string, string>> = {};
  for (const lesson of included) {
    const file = join(root, ...lesson.dir.split("/").filter(Boolean), "lesson.mdx");
    if (!existsSync(file)) continue;
    out[lesson.spec.id] = headingsOf(parseLesson(file, readFileSync(file, "utf8")));
  }
  return out;
}

/** The heading of every screen of a parsed lesson that has one, keyed by step id. */
function headingsOf(tree: ReturnType<typeof parseLesson>): Record<string, string> {
  const headings: Record<string, string> = {};
  for (const step of extractSteps(tree)) {
    if (step.id !== "" && step.heading !== null && step.heading !== "") {
      headings[step.id] = step.heading;
    }
  }
  return headings;
}

/** The glossary entries named by `termIds`, in glossary order; an unknown id is left out. */
export function glossarySlice(
  glossary: Glossary,
  termIds: Iterable<string>,
): Record<string, GlossarySlice> {
  const wanted = new Set(termIds);
  const out: Record<string, GlossarySlice> = {};
  for (const entry of glossary.entries) {
    if (!wanted.has(entry.id)) continue;
    const slice: GlossarySlice = {
      term: entry.term,
      definition: entry.definition,
      sources: entry.sources,
    };
    if (entry.visual) slice.visual = entry.visual;
    out[entry.id] = slice;
  }
  return out;
}

/**
 * The What's new feed without entries about lessons this build leaves out (WR-09): an entry that
 * names lessons, none of them included, would announce content that is not there. An entry with
 * no lesson ids (an app note) always stays.
 */
export function announcedOnly(feed: WhatsNew, included: readonly DiscoveredLesson[]): WhatsNew {
  const ids = new Set(included.map((l) => l.spec.id));
  return {
    ...feed,
    entries: feed.entries.filter(
      (e) => e.lessonIds.length === 0 || e.lessonIds.some((id) => ids.has(id)),
    ),
  };
}

/**
 * The concept ids that place a row on the Track 0 page, in concept-map order: the concepts of the
 * activities and of the included lessons of the track, and no other. A concept of a lesson this build
 * leaves out shares its id with that lesson (the tour's concept is `how-the-app-works`), so listing
 * it would put the id of a lesson that is not in the build into the bundle (the content-leak gate).
 */
export function activityConceptOrder(
  files: Pick<DataFiles, "conceptMap" | "activities">,
  included: readonly DiscoveredLesson[],
): string[] {
  const used = new Set([
    ...(files.activities[ACTIVITIES_TRACK]?.activities ?? []).map((a) => a.concept),
    ...included.filter((l) => l.spec.track === ACTIVITIES_TRACK).flatMap((l) => l.spec.concepts),
  ]);
  return files.conceptMap.concepts
    .filter((c) => c.track === ACTIVITIES_TRACK && used.has(c.id))
    .map((c) => c.id);
}

/** The activities of every track but Track 0, without their concepts (a concept may share a lesson id). */
export function otherTrackActivities(
  all: Readonly<Record<string, Activities>>,
): Record<string, TrackActivity[]> {
  const out: Record<string, TrackActivity[]> = {};
  for (const [track, file] of Object.entries(all)) {
    if (track === ACTIVITIES_TRACK || file.activities.length === 0) continue;
    out[track] = file.activities.map(({ concept: _concept, ...rest }) => rest);
  }
  return out;
}

/** The tour lesson of an included set, as the footer needs it; `null` when the build leaves it out. */
export function tourOf(
  included: readonly DiscoveredLesson[],
): { id: string; title: string } | null {
  const tour = included.find((l) => l.spec.id === APP_TOUR_LESSON);
  return tour ? { id: tour.spec.id, title: tour.spec.title } : null;
}

/**
 * The shell's curriculum facts for the included lessons (threat T-05-17). Per-lesson words (headings,
 * citations, sources, glossary terms, concept summaries) are not here: they are in each lesson's meta
 * module (08-01, ADR 0026), so the shell grows by an index entry per lesson and nothing else.
 */
export function buildModuleData(
  files: DataFiles,
  included: readonly DiscoveredLesson[],
  buildDate: string,
  missionIds: readonly string[] = [],
  chapterTracks: readonly string[] = [],
): ModuleData {
  const specs = included.map((l) => l.spec);
  return {
    curriculum: buildCurriculum(files.conceptMap),
    order: studyOrder(files.conceptMap, specs),
    whatsNew: announcedOnly(files.whatsNew, included),
    buildDate,
    appTour: tourOf(included),
    missionIds: [...missionIds],
    chapterTracks: [...chapterTracks],
    activities: {
      entries: files.activities[ACTIVITIES_TRACK]?.activities ?? [],
      conceptOrder: activityConceptOrder(files, included),
      byTrack: otherTrackActivities(files.activities),
    },
  };
}

/**
 * The module source. Every id is root-relative and written with JSON.stringify, never an absolute
 * path or string-built code (05-RESEARCH Pitfall 11, ADR 0006).
 */
export function renderModule(included: readonly DiscoveredLesson[], data: ModuleData): string {
  const lessons = included.map(summaryOf);
  const loaders = included
    .map(
      (l) =>
        `  ${JSON.stringify(l.spec.id)}: () => import(${JSON.stringify(`${l.dir}/lesson.mdx`)}),`,
    )
    .join("\n");
  const specs = included
    .map(
      (l) =>
        `  ${JSON.stringify(l.spec.id)}: () => import(${JSON.stringify(`${SPEC_VIRTUAL_PREFIX}${l.spec.id}`)}),`,
    )
    .join("\n");
  const metas = included
    .map(
      (l) =>
        `  ${JSON.stringify(l.spec.id)}: () => import(${JSON.stringify(`${META_VIRTUAL_PREFIX}${l.spec.id}`)}),`,
    )
    .join("\n");
  const chapterModules = data.chapterTracks
    .map(
      (track) =>
        `  ${JSON.stringify(track)}: () => import(${JSON.stringify(`${CHAPTERS_VIRTUAL_PREFIX}${track}`)}),`,
    )
    .join("\n");
  return [
    `export const lessons = ${JSON.stringify(lessons)};`,
    `export const loaders = {\n${loaders}\n};`,
    `export const specs = {\n${specs}\n};`,
    `export const metas = {\n${metas}\n};`,
    `export const curriculum = ${JSON.stringify(data.curriculum)};`,
    `export const order = ${JSON.stringify(data.order)};`,
    `export const whatsNew = ${JSON.stringify(data.whatsNew)};`,
    `export const buildDate = ${JSON.stringify(data.buildDate)};`,
    `export const activities = ${JSON.stringify(data.activities)};`,
    `export const appTour = ${JSON.stringify(data.appTour)};`,
    `export const missionIds = ${JSON.stringify(data.missionIds)};`,
    `export const chapterModules = {\n${chapterModules}\n};`,
    "",
  ].join("\n");
}

/**
 * The eager index entry of one lesson (08-01, ADR 0026): what home, the app bar, the browse pages,
 * the progress rings and the review queue read without opening the lesson. Its id, title, place,
 * concepts, prerequisites, time, effort, status and fixture flag; each step as its id, its stage and,
 * when its interaction asks one quiz item, that interaction's id and `itemId` (home's resume line, the
 * quick-check offer, the lock-in count of the progress rings); each quiz item as its id, its type and
 * its `review` flag (which review cards this build can show). Everything else loads with the lesson:
 * the full spec through `specs`, the words through `metas`.
 */
export function summaryOf(l: DiscoveredLesson) {
  const { spec } = l;
  return {
    id: spec.id,
    title: spec.title,
    track: spec.track,
    chapter: spec.chapter,
    concepts: spec.concepts,
    prerequisites: spec.prerequisites,
    durationMin: spec.durationMin,
    effort: spec.effort,
    status: spec.status,
    steps: spec.steps.map((step) => {
      const [itemId] = itemIdsOf(step);
      return {
        id: step.id,
        stage: step.stage,
        ...(step.interaction && typeof itemId === "string"
          ? { interaction: { id: step.interaction.id, props: { itemId } } }
          : {}),
      };
    }),
    quiz: spec.quiz.map((item) => ({
      id: item.id,
      type: item.type,
      ...("review" in item && item.review !== undefined ? { review: item.review } : {}),
    })),
    fixture: l.fixture,
  };
}

/** The module behind `virtual:tnk-lesson-spec/<id>`: the full spec of one included lesson. */
export function renderSpecModule(lesson: DiscoveredLesson): string {
  const entry = { ...lesson.spec, fixture: lesson.fixture, dir: lesson.dir };
  return `export default ${JSON.stringify(entry)};\n`;
}

/** What one lesson's MDX says, read with the validator's own parser. */
export interface LessonText {
  claims: readonly Claim[];
  /** The `<Term id>` ids the lesson marks, in document order. */
  termIds: readonly string[];
  stepHeadings: Readonly<Record<string, string>>;
  /** The screen headings of the included lessons the lesson links to, keyed by lesson id. */
  linkedHeadings: Readonly<Record<string, Record<string, string>>>;
}

/**
 * The meta of one included lesson (08-01): the heading of each screen, the cited registry ids of each
 * screen (the claim list the validator reads, aliases resolved), its first rule's source, the registry
 * entries it lists, cites or names on a glossary card, the datasets it cites, its glossary terms and
 * the summary of its first concept.
 */
export function buildLessonMeta(
  files: Pick<DataFiles, "aliases" | "registry" | "catalog" | "glossary" | "conceptMap">,
  spec: Pick<LessonSpec, "concepts" | "sources"> & Partial<Pick<LessonSpec, "steps">>,
  text: Partial<LessonText> = {},
): LessonMeta {
  const claims = text.claims ?? [];
  const citations = stepCitationOrder(claims, files.aliases.aliases, { data: true });
  // A source an interaction draws on its own screen (a Rule in its readout) joins the screen's
  // citations after the text's, so its chip has a number in the source line (08-26).
  for (const step of spec.steps ?? []) {
    if (!step.interaction) continue;
    for (const raw of interactionSources(step.interaction.id)) {
      const key = files.aliases.aliases[raw] ?? raw;
      const list = citations[step.id] ?? [];
      if (!list.includes(key)) citations[step.id] = [...list, key];
    }
  }
  const rule = claims.find((c) => c.component === "Rule")?.sourceIds[0];
  // Chips and the source line look sources up by the resolved registry id as well as the cited id.
  const cited = Object.values(citations).flat();
  const glossary = glossarySlice(files.glossary, text.termIds ?? []);
  // A card names the publisher and title of each of its sources, so they join the slice (D-14).
  const termSources = Object.values(glossary).flatMap((entry) => entry.sources);
  return {
    stepHeadings: { ...text.stepHeadings },
    citations,
    ruleSource: rule === undefined ? null : (files.aliases.aliases[rule] ?? rule),
    sources: buildSourcesSlice(files.registry, files.aliases, [
      ...spec.sources,
      ...cited,
      ...termSources,
    ]),
    datasets: buildDatasets(files.catalog, cited),
    glossary,
    conceptSummaries: buildConceptSummaries(files.conceptMap, [spec]),
    linkedHeadings: { ...text.linkedHeadings },
  };
}

/** The claims, term ids and screen headings of one parsed lesson. */
function textOf(tree: ReturnType<typeof parseLesson>): LessonText {
  const termIds: string[] = [];
  walk(asNode(tree), (node) => {
    if (!isJsxElement(node) || node.name !== "Term") return;
    const id = stringAttribute(node, "id");
    if (id !== undefined) termIds.push(id);
  });
  return {
    claims: extractClaims(tree),
    termIds,
    stepHeadings: headingsOf(tree),
    linkedHeadings: {},
  };
}

/**
 * The ids of the other lessons a lesson's interactions point at through a `source` prop (loop-steps),
 * among `included` only: a lesson the build leaves out is never named (the content-leak gate).
 */
export function linkedLessons(
  lesson: DiscoveredLesson,
  included: readonly DiscoveredLesson[],
): DiscoveredLesson[] {
  const ids = new Set(
    lesson.spec.steps.flatMap((step) => {
      const source = step.interaction?.props.source;
      return typeof source === "string" && source !== lesson.spec.id ? [source] : [];
    }),
  );
  return included.filter((l) => ids.has(l.spec.id));
}

/**
 * Reads one lesson's MDX once and builds its meta; a lesson without an MDX file has no words of its
 * own. `included` (the build's lessons) names the linked lessons whose headings it carries.
 */
export function readLessonMeta(
  root: string,
  files: Pick<DataFiles, "aliases" | "registry" | "catalog" | "glossary" | "conceptMap">,
  lesson: DiscoveredLesson,
  included: readonly DiscoveredLesson[] = [],
): LessonMeta {
  const linkedHeadings = readLessonStepHeadings(root, linkedLessons(lesson, included));
  const file = join(root, ...lesson.dir.split("/").filter(Boolean), "lesson.mdx");
  if (!existsSync(file)) return buildLessonMeta(files, lesson.spec, { linkedHeadings });
  const text = textOf(parseLesson(file, readFileSync(file, "utf8")));
  return buildLessonMeta(files, lesson.spec, { ...text, linkedHeadings });
}

/** The module behind `virtual:tnk-lesson-meta/<id>`: one default export, no named exports. */
export function renderMetaModule(meta: LessonMeta): string {
  return `export default ${JSON.stringify(meta)};\n`;
}

// ---- Track chapters (08-10) ----------------------------------------------------------------------

/** One chapter as the part page reads it from `virtual:tnk-chapters/<track>`. */
export interface ChapterEntry {
  id: string;
  /** Position in the file, from 1: "Chapter {number}". */
  number: number;
  title: string;
  /** The concepts of the chapter; empty for the "Coming next" chapter (nothing unshipped is named). */
  concepts: string[];
  /** The included lessons of the chapter, in file order; empty for the "Coming next" chapter. */
  lessons: string[];
  /**
   * The wrap-up (D-21, D-22), present only when every lesson of the chapter and its mission are in
   * this build (08-22, T-08-22); a chapter still being built carries none, so no wrap-up text leaks.
   */
  end?: ChapterEnd;
}

/** What one chapters module holds: only chapters with an included lesson, plus the first empty one. */
export interface ChaptersModule {
  track: string;
  /** How many chapters the track will have ("Chapter {n} of 6"). */
  chapterCount: number;
  chapters: ChapterEntry[];
  /** The registry entries the included wrap-ups cite, keyed by the id as cited (08-22). */
  sources: Record<string, SourceSummary>;
}

/** What the module needs to decide which wrap-ups a build carries (08-22). */
export interface ChapterWrapOptions {
  /** The Watch Gym missions this build includes. */
  missionIds: ReadonlySet<string>;
  /** The registry entries for the cited ids; read lazily, so a build with no wrap-up reads no registry. */
  sourcesOf: (ids: readonly string[]) => Record<string, SourceSummary>;
}

/** The file of a track's chapters, root-relative. */
export function chaptersFileOf(trackId: string): string {
  return `content/tracks/${trackId}/chapters.json`;
}

/** The tracks (folder names under content/tracks) that have a chapters file, in name order. */
export function discoverChapterTracks(root: string): string[] {
  const base = join(root, "content", "tracks");
  if (!existsSync(base)) return [];
  return readdirSync(base, { withFileTypes: true })
    .filter((d) => d.isDirectory() && existsSync(join(base, d.name, "chapters.json")))
    .map((d) => d.name)
    .sort();
}

/**
 * A track's chapters file, parsed with the Zod schema. A file that is not JSON or breaks the schema
 * stops the build and the dev server, naming the file (T-08-23).
 */
export function readChaptersFile(root: string, trackId: string): Chapters {
  const rel = chaptersFileOf(trackId);
  const parsed = chaptersSchema.safeParse(readJsonFile(root, rel));
  if (!parsed.success) throw new Error(`/${rel}: ${firstIssue(parsed.error.issues)}`);
  return parsed.data;
}

/**
 * The chapters module of a build (T-08-22): a chapter with an included lesson lists only its
 * included lessons; the first chapter with none is kept by title alone ("Coming next"); later empty
 * chapters are left out, so no unshipped title or lesson reaches a chunk. Lessons are matched by id
 * against `included` (fixtures never sit in a chapter).
 */
export function buildChaptersModule(
  file: Pick<Chapters, "track" | "chapterCount" | "chapters">,
  included: ReadonlySet<string>,
  wrap?: ChapterWrapOptions,
): ChaptersModule {
  const chapters: ChapterEntry[] = [];
  const cited: string[] = [];
  let comingNext = false;
  file.chapters.forEach((chapter, index) => {
    const lessons = chapter.lessons.filter((id) => included.has(id));
    const entry = { id: chapter.id, number: index + 1, title: chapter.title };
    if (lessons.length > 0) {
      const built: ChapterEntry = { ...entry, concepts: [...chapter.concepts], lessons };
      // The wrap-up ships with its chapter: every lesson of the chapter and the mission are in (T-08-22).
      if (
        wrap !== undefined &&
        chapter.end !== undefined &&
        lessons.length === chapter.lessons.length &&
        wrap.missionIds.has(chapter.end.missionId)
      ) {
        built.end = structuredClone(chapter.end);
        for (const point of chapter.end.scout.modelAnswer) cited.push(...point.sources);
      }
      chapters.push(built);
    } else if (!comingNext) {
      comingNext = true;
      chapters.push({ ...entry, concepts: [], lessons: [] });
    }
  });
  const sources = wrap !== undefined && cited.length > 0 ? wrap.sourcesOf([...new Set(cited)]) : {};
  return { track: file.track, chapterCount: file.chapterCount, chapters, sources };
}

/** Where the walker's fixture chapter files live: `<track>.json`, same shape as a track's chapters file (08-22). */
export const FIXTURE_CHAPTERS_DIR = "content/_fixtures/chapters";

/**
 * The fixture chapters file of a track, or null when it has none. Only the fixtures build reads it,
 * so the walker can test the wrap-up before a real chapter ships (T-08-54). A file that breaks the
 * schema stops the build, naming the file.
 */
export function readFixtureChaptersFile(root: string, trackId: string): Chapters | null {
  const rel = `${FIXTURE_CHAPTERS_DIR}/${trackId}.json`;
  if (!existsSync(join(root, ...rel.split("/")))) return null;
  const parsed = chaptersSchema.safeParse(readJsonFile(root, rel));
  if (!parsed.success) throw new Error(`/${rel}: ${firstIssue(parsed.error.issues)}`);
  return parsed.data;
}

/**
 * The fixtures build's chapters module: the real module plus the fixture chapters after the last one
 * (numbered on from it), listing fixture lessons. A fixture chapter never replaces a real one.
 */
export function mergeFixtureChapters(
  real: ChaptersModule,
  fixture: Pick<Chapters, "track" | "chapterCount" | "chapters">,
  fixtureLessons: ReadonlySet<string>,
  wrap?: ChapterWrapOptions,
): ChaptersModule {
  const extra = buildChaptersModule(fixture, fixtureLessons, wrap);
  let next = real.chapters.reduce((top, c) => Math.max(top, c.number), 0);
  const added = extra.chapters
    .filter((c) => c.lessons.length > 0)
    .map((c) => ({ ...c, number: ++next }));
  return {
    ...real,
    chapters: [...real.chapters, ...added],
    sources: { ...extra.sources, ...real.sources },
  };
}

/** The module behind `virtual:tnk-chapters/<track>`: one default export, no named exports. */
export function renderChaptersModule(module: ChaptersModule): string {
  return `export default ${JSON.stringify(module)};\n`;
}

/** True for the chapters file of any track. */
export function isChaptersFile(root: string, file: string): boolean {
  const rel = relative(root, file).replaceAll("\\", "/");
  return (
    /^content\/tracks\/[^/]+\/chapters\.json$/.test(rel) ||
    /^content\/_fixtures\/chapters\/[^/]+\.json$/.test(rel)
  );
}

// ---- Authored scenes (08-17) ---------------------------------------------------------------------

/** The ids of every `authored:<id>` named in a text (lesson.json props or lesson.mdx), in order, once each. */
export function authoredSceneRefs(text: string): string[] {
  const ids: string[] = [];
  for (const m of text.matchAll(/authored:([a-z0-9]+(?:-[a-z0-9]+)*)/g)) {
    const id = m[1];
    if (id !== undefined && !ids.includes(id)) ids.push(id);
  }
  return ids;
}

/** The ids of the scene files under {@link AUTHORED_SCENES_DIR} (file name without `.json`), in name order. */
export function discoverAuthoredSceneIds(root: string): string[] {
  const base = join(root, ...AUTHORED_SCENES_DIR.split("/"));
  if (!existsSync(base)) return [];
  return readdirSync(base, { withFileTypes: true })
    .filter((d) => d.isFile() && d.name.endsWith(".json"))
    .map((d) => d.name.slice(0, -".json".length))
    .sort();
}

/**
 * The authored scene ids the included lessons name, read from each lesson's own files with the same
 * pattern the validator uses, in first-use order. A name with no scene file is left to the
 * `authored-scenes` rule.
 */
export function referencedSceneIds(root: string, included: readonly DiscoveredLesson[]): string[] {
  const ids: string[] = [];
  for (const lesson of included) {
    const dir = join(root, ...lesson.dir.split("/").filter(Boolean));
    for (const name of ["lesson.json", "lesson.mdx"]) {
      const file = join(dir, name);
      if (!existsSync(file)) continue;
      for (const id of authoredSceneRefs(readFileSync(file, "utf8"))) {
        if (!ids.includes(id)) ids.push(id);
      }
    }
  }
  return ids;
}

/**
 * The scenes a build gives a module: every scene file in tests, else only the ones an included lesson
 * names (T-08-41: no chunk for a scene no lesson shows).
 */
export function includedSceneIds(
  root: string,
  included: readonly DiscoveredLesson[],
  mode: SelectMode,
): string[] {
  const existing = discoverAuthoredSceneIds(root);
  if (mode.test) return existing;
  const named = new Set(referencedSceneIds(root, included));
  return existing.filter((id) => named.has(id));
}

/**
 * One authored scene, read and checked with the Scene schema and integrity rules. A file that is not
 * JSON or breaks them stops the build and the dev server, naming the file (T-08-41).
 */
export function readAuthoredScene(root: string, id: string): unknown {
  const rel = `${AUTHORED_SCENES_DIR}/${id}.json`;
  const raw = readJsonFile(root, rel);
  const parsed = parseScene(raw);
  if (!parsed.ok) {
    const first = parsed.issues[0];
    throw new Error(
      `/${rel}: ${first ? `${first.path || "/"}: ${first.message}` : "invalid scene"}`,
    );
  }
  return raw;
}

/** The module behind `virtual:tnk-authored-scenes`: one lazy loader per scene id, nothing else. */
export function renderAuthoredScenesModule(ids: readonly string[]): string {
  const loaders = ids
    .map(
      (id) =>
        `  ${JSON.stringify(id)}: () => import(${JSON.stringify(`${SCENE_VIRTUAL_PREFIX}${id}`)}),`,
    )
    .join("\n");
  return `export const scenes = {\n${loaders}\n};\n`;
}

/** The module behind `virtual:tnk-scene/<id>`: the scene, one default export. */
export function renderSceneModule(scene: unknown): string {
  return `export default ${JSON.stringify(scene)};\n`;
}

/** True for a scene file of {@link AUTHORED_SCENES_DIR}. */
export function isAuthoredSceneFile(root: string, file: string): boolean {
  const rel = relative(root, file).replaceAll("\\", "/");
  return /^content\/scenes\/[^/]+\.json$/.test(rel);
}

// ---- Watch Gym missions (08-08) ------------------------------------------------------------------

export interface DiscoveredMission {
  mission: Mission;
  fixture: boolean;
  /** Root-relative file with forward slashes. */
  file: string;
}

/** The match facts the player's `h1` and context line show, read from the catalog scene label. */
export interface MatchFacts {
  /** "Manchester City 5–0 Liverpool" (an en dash between the goals). */
  scoreline: string;
  /** ISO date of the match, or null when the label names none. */
  date: string | null;
  /** "2017/18" (seasons run August to July), or null without a date. */
  season: string | null;
}

/** What the clip stage needs to fetch, check and credit the reconstruction (`null`: not published). */
export interface MissionClip {
  /** Path under /data/, from the catalog. */
  path: string;
  /** sha256 of the file in the catalog: a file that differs is not drawn. */
  sha256: string;
  window: [number, number];
  match: MatchFacts;
  /** "Wyscout event data": the reconstruction's source in words. */
  sourceWords: string;
  /** "Data: Wyscout open data (Pappalardo et al. 2019), CC BY 4.0." */
  credit: string;
  /** The licence in words, the last part of {@link MissionClip.credit} ("CC BY 4.0"). */
  licence: string;
  licenceUrl?: string;
}

/** One included mission as the player reads it from `virtual:tnk-watch-gym`. */
export interface MissionEntry {
  id: string;
  level: number;
  title: string;
  status: string;
  fixture: boolean;
  concepts: string[];
  chapterId?: string;
  dataset: string;
  league: string;
  /** The "While it plays, watch:" items. */
  watch: string[];
  questions: MissionQuestion[];
  clip: MissionClip | null;
  /** The recording of this moment the learner may open instead (media.local, D-30); never a file path. */
  local?: { match: string; date: string; minute: number };
  /** The registry entries the questions cite, keyed by the id as cited. */
  sources: Record<string, SourceSummary>;
}

/** The catalog fields the mission module reads besides the data credit. */
export interface MissionCatalogLike {
  datasets: {
    dataset: string;
    version?: string;
    license?: string;
    licenceUrl?: string;
    attribution?: string;
    files?: { path: string; sha256: string }[];
    scenes?: { id: string; label: string; path: string }[];
  }[];
}

/**
 * Every mission.json under {@link WATCH_GYM_DIRS} (fixtures by path), parsed with the Zod schema. A
 * file that is not JSON or breaks the schema stops the build and the dev server, naming the file.
 */
export function discoverMissions(root: string): DiscoveredMission[] {
  const found: DiscoveredMission[] = [];
  for (const dir of WATCH_GYM_DIRS) {
    const base = join(root, ...dir.split("/"));
    if (!existsSync(base)) continue;
    const names = readdirSync(base, { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .map((d) => d.name)
      .sort();
    for (const name of names) {
      const file = `${dir}/${name}/${MISSION_FILE}`;
      const full = join(root, ...file.split("/"));
      if (!existsSync(full)) continue;
      let raw: unknown;
      try {
        raw = JSON.parse(readFileSync(full, "utf8"));
      } catch (error) {
        throw new Error(`/${file}: not valid JSON (${(error as Error).message})`);
      }
      const parsed = missionSchema.safeParse(raw);
      if (!parsed.success) throw new Error(`/${file}: ${firstIssue(parsed.error.issues)}`);
      found.push({ mission: parsed.data, fixture: file.startsWith("content/_fixtures/"), file });
    }
  }
  return found;
}

/**
 * The Level 1 missions a build includes, by the lesson rules (D-26): study and Vercel builds take
 * `shipped` only and never a fixture; the fixtures build takes shipped, shippable and fixture
 * missions; dev takes every non-fixture mission, plus fixtures with the flag. Levels 2-5 never.
 */
export function selectMissions(
  all: readonly DiscoveredMission[],
  mode: SelectMode,
): DiscoveredMission[] {
  const level1 = all.filter((m) => m.mission.level === 1);
  const picked = selectLessons(
    level1.map((m) => ({
      spec: { id: m.mission.id, status: m.mission.status },
      fixture: m.fixture,
      m,
    })),
    mode,
  );
  return picked.map((p) => p.m);
}

/** The chapter ids of {@link MISSION_CHAPTERS_FILE} in file order; empty without a readable file. */
export function readChapterOrder(root: string): string[] {
  const file = join(root, ...MISSION_CHAPTERS_FILE.split("/"));
  if (!existsSync(file)) return [];
  try {
    const chapters = (JSON.parse(readFileSync(file, "utf8")) as { chapters?: unknown }).chapters;
    if (!Array.isArray(chapters)) return [];
    return chapters.flatMap((c: { id?: unknown }) => (typeof c?.id === "string" ? [c.id] : []));
  } catch {
    return [];
  }
}

/** Curriculum order: chapter order (a mission with no known chapter comes after), then id. */
export function orderMissions<T extends { mission: Pick<Mission, "id" | "chapterId"> }>(
  missions: readonly T[],
  chapterOrder: readonly string[],
): T[] {
  const rank = (m: T) => {
    const i = m.mission.chapterId === undefined ? -1 : chapterOrder.indexOf(m.mission.chapterId);
    return i === -1 ? chapterOrder.length : i;
  };
  return [...missions].sort(
    (a, b) =>
      rank(a) - rank(b) || (a.mission.id < b.mission.id ? -1 : a.mission.id > b.mission.id ? 1 : 0),
  );
}

const MONTHS_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

/**
 * The match facts of a pipeline scene label, "{home} {h}-{a} {away}, {d} {Mon} {yyyy}: {what}" (the
 * wyscout recipes write it so). A label in another form keeps its text before ":" as the scoreline
 * and has no date or season.
 */
export function matchFacts(label: string): MatchFacts {
  const m = /^(.+?) (\d+)-(\d+) (.+?), (\d{1,2}) ([A-Z][a-z]{2}) (\d{4})(?::|$)/.exec(label);
  const month = m ? MONTHS_SHORT.indexOf(m[6] ?? "") : -1;
  if (!m || month === -1) {
    return { scoreline: (label.split(":")[0] ?? label).trim(), date: null, season: null };
  }
  const year = Number(m[7]);
  const date = `${year}-${String(month + 1).padStart(2, "0")}-${String(Number(m[5])).padStart(2, "0")}`;
  const start = month >= 7 ? year : year - 1;
  return {
    scoreline: `${m[1]} ${m[2]}–${m[3]} ${m[4]}`,
    date,
    season: `${start}/${String((start + 1) % 100).padStart(2, "0")}`,
  };
}

/** The data provider of a dataset id in words. */
const PROVIDERS: Readonly<Record<string, { name: string; data: string }>> = {
  wyscout: { name: "Wyscout", data: "Wyscout event data" },
  dfl: { name: "DFL", data: "DFL match data" },
};

/** "Pappalardo et al. 2019" from "Pappalardo, L. et al. … (2019) …", else null. */
export function shortCitation(attribution: string): string | null {
  const author = /^([^,\s]+),/.exec(attribution)?.[1];
  const year = /\((\d{4})\)/.exec(attribution)?.[1];
  return author && year ? `${author} et al. ${year}` : null;
}

/** The clip of a reconstruction, from the catalog; null when the scene is not published. */
export function missionClip(
  catalog: MissionCatalogLike,
  recon: Reconstruction,
): MissionClip | null {
  const entry = catalog.datasets.find(
    (d) => d.dataset === recon.dataset && d.version === recon.version,
  );
  const scene = entry?.scenes?.find((s) => s.id === recon.scene);
  const file = scene ? entry?.files?.find((f) => f.path === scene.path) : undefined;
  if (!entry || !scene || !file) return null;
  const provider = PROVIDERS[recon.dataset] ?? {
    name: recon.dataset,
    data: `${recon.dataset} data`,
  };
  const cite = shortCitation(entry.attribution ?? "");
  const licence = licenceName(entry.license ?? "Not stated");
  const clip: MissionClip = {
    path: scene.path,
    sha256: file.sha256,
    window: [recon.window[0], recon.window[1]],
    match: matchFacts(scene.label),
    sourceWords: provider.data,
    credit: `Data: ${provider.name} open data${cite ? ` (${cite})` : ""}, ${licence}.`,
    licence,
  };
  if (entry.licenceUrl) clip.licenceUrl = entry.licenceUrl;
  return clip;
}

/** The entries of the mission module: what the player draws, with the cited sources resolved. */
export function buildMissionEntries(
  files: Pick<DataFiles, "registry" | "aliases"> & { catalog: MissionCatalogLike },
  missions: readonly DiscoveredMission[],
): MissionEntry[] {
  return missions.map(({ mission, fixture }) => {
    const entry: MissionEntry = {
      id: mission.id,
      level: mission.level,
      title: mission.title,
      status: mission.status,
      fixture,
      concepts: mission.concepts,
      dataset: mission.dataset,
      league: mission.league,
      watch: mission.mission,
      questions: mission.questions,
      // The reconstruction plays; a mission with only a local file plays its fallback (ADR 0008).
      clip: missionClip(files.catalog, mission.media.reconstruction ?? mission.fallback),
      sources: buildSourcesSlice(
        files.registry,
        files.aliases,
        mission.questions.flatMap((q) => q.sources),
      ),
    };
    if (mission.chapterId !== undefined) entry.chapterId = mission.chapterId;
    if (mission.media.local !== undefined) entry.local = { ...mission.media.local };
    return entry;
  });
}

/** The module behind `virtual:tnk-watch-gym`: one named export, the included missions in order. */
export function renderWatchGymModule(entries: readonly MissionEntry[]): string {
  return `export const missions = ${JSON.stringify(entries)};\n`;
}

/** The included missions of a tree in curriculum order. */
export function includedMissions(root: string, mode: SelectMode): DiscoveredMission[] {
  return orderMissions(selectMissions(discoverMissions(root), mode), readChapterOrder(root));
}

/** True for a mission.json under content/ (a mission or a mission fixture). */
export function isMissionFile(root: string, file: string): boolean {
  const rel = relative(root, file).replaceAll("\\", "/");
  return /^content\/(?:_fixtures\/)?watch-gym\/.+\/mission\.json$/.test(rel);
}

/** True for one of {@link DATA_FILES}. */
export function isDataFile(root: string, file: string): boolean {
  const rel = relative(root, file).replaceAll("\\", "/");
  return DATA_FILES.includes(rel) || ACTIVITIES_FILE_RE.test(rel);
}

/** True for a file behind `virtual:tnk-start` besides the lessons: the placement questions, the PFSA list, the role cards, the role titles. */
export function isPlacementFile(root: string, file: string): boolean {
  const rel = relative(root, file).replaceAll("\\", "/");
  return (
    rel === PLACEMENT_FILE || rel === PFSA_FILE || rel === ROLE_CARDS_FILE || rel === ROLES_FILE
  );
}

// True for a `lesson.json` or `lesson.mdx` anywhere under content/, the files the module reads.
export function isLessonFile(root: string, file: string): boolean {
  const rel = relative(root, file).replaceAll("\\", "/");
  return /^content\/.+\/lesson\.(json|mdx)$/.test(rel);
}

export function lessonsPlugin(): Plugin {
  let root = process.cwd();
  let mode: SelectMode = { command: "build", includeFixtures: false, test: false };
  let files: DataFiles | null = null;
  return {
    name: "tnk-lessons",
    configResolved(config) {
      root = config.root;
      mode = {
        command: config.command,
        includeFixtures: process.env.VITE_INCLUDE_FIXTURES === "1",
        test: config.mode === "test",
      };
    },
    configureServer(server) {
      // Adding, editing or deleting a lesson or a data file changes the module: rebuild and reload.
      server.watcher.add(
        [
          ...DATA_FILES,
          ...Object.values(activityFiles(root)),
          PLACEMENT_FILE,
          PFSA_FILE,
          ROLE_CARDS_FILE,
          ROLES_FILE,
          MISSION_CHAPTERS_FILE,
        ].map((rel) => join(root, ...rel.split("/"))),
      );
      server.watcher.add(join(root, ...AUTHORED_SCENES_DIR.split("/")));
      const refresh = (file: string) => {
        const data = isDataFile(root, file);
        const placement = isPlacementFile(root, file);
        // A chapters file edit changes the mission order and the chapters module, as a mission does.
        const mission = isMissionFile(root, file) || isChaptersFile(root, file);
        // A scene edit rebuilds the loader map and the scene modules; a lesson edit may add or drop a name.
        const scene = isAuthoredSceneFile(root, file);
        if (!data && !placement && !mission && !scene && !isLessonFile(root, file)) return;
        if (data) files = null;
        // A lesson edit moves "You'll meet this in", so the start module is rebuilt with it. A mission
        // edit changes the shell's id list and the mission module.
        for (const id of [
          RESOLVED_ID,
          RESOLVED_START_ID,
          RESOLVED_WATCH_GYM_ID,
          RESOLVED_AUTHORED_SCENES_ID,
        ]) {
          const mod = server.moduleGraph.getModuleById(id);
          if (mod) server.moduleGraph.invalidateModule(mod);
        }
        for (const [id, mod] of server.moduleGraph.idToModuleMap) {
          if (
            id.startsWith(RESOLVED_SPEC_PREFIX) ||
            id.startsWith(RESOLVED_META_PREFIX) ||
            id.startsWith(RESOLVED_CHAPTERS_PREFIX) ||
            id.startsWith(RESOLVED_SCENE_PREFIX)
          ) {
            server.moduleGraph.invalidateModule(mod);
          }
        }
        server.ws.send({ type: "full-reload" });
      };
      server.watcher.on("add", refresh);
      server.watcher.on("change", refresh);
      server.watcher.on("unlink", refresh);
    },
    resolveId(id) {
      if (id === START_VIRTUAL_ID) return RESOLVED_START_ID;
      if (id === WATCH_GYM_VIRTUAL_ID) return RESOLVED_WATCH_GYM_ID;
      if (id === AUTHORED_SCENES_VIRTUAL_ID) return RESOLVED_AUTHORED_SCENES_ID;
      if (
        id.startsWith(SPEC_VIRTUAL_PREFIX) ||
        id.startsWith(META_VIRTUAL_PREFIX) ||
        id.startsWith(CHAPTERS_VIRTUAL_PREFIX) ||
        id.startsWith(SCENE_VIRTUAL_PREFIX)
      ) {
        return `\0${id}`;
      }
      return id === VIRTUAL_ID ? RESOLVED_ID : null;
    },
    load(id) {
      if (id === RESOLVED_AUTHORED_SCENES_ID) {
        const included = selectLessons(discoverLessons(root), mode);
        return renderAuthoredScenesModule(includedSceneIds(root, included, mode));
      }
      if (id.startsWith(RESOLVED_SCENE_PREFIX)) {
        // Only a scene an included lesson names has a module; any other id fails the build, so an
        // unreferenced scene never gets a chunk (T-08-41).
        const sceneId = id.slice(RESOLVED_SCENE_PREFIX.length);
        const included = selectLessons(discoverLessons(root), mode);
        if (!includedSceneIds(root, included, mode).includes(sceneId)) {
          throw new Error(`tnk-lessons: no included authored scene "${sceneId}"`);
        }
        return renderSceneModule(readAuthoredScene(root, sceneId));
      }
      if (id === RESOLVED_WATCH_GYM_ID) {
        // Selection at build time (T-08-17): a mission this build leaves out is not in the module.
        files ??= readDataFiles(root);
        return renderWatchGymModule(
          buildMissionEntries(
            { ...files, catalog: files.catalog as MissionCatalogLike },
            includedMissions(root, mode),
          ),
        );
      }
      if (id.startsWith(RESOLVED_CHAPTERS_PREFIX)) {
        // Only a track with a chapters file has a module; any other id fails the build (T-08-22).
        const trackId = id.slice(RESOLVED_CHAPTERS_PREFIX.length);
        if (!discoverChapterTracks(root).includes(trackId)) {
          throw new Error(`tnk-lessons: no chapters file for track "${trackId}"`);
        }
        const picked = selectLessons(discoverLessons(root), mode);
        const included = picked.filter((l) => !l.fixture);
        const wrap: ChapterWrapOptions = {
          missionIds: new Set(includedMissions(root, mode).map((m) => m.mission.id)),
          sourcesOf: (ids) => {
            files ??= readDataFiles(root);
            return buildSourcesSlice(files.registry, files.aliases, ids);
          },
        };
        const real = buildChaptersModule(
          readChaptersFile(root, trackId),
          new Set(included.map((l) => l.spec.id)),
          wrap,
        );
        // Only the fixtures build reads the fixture chapter (T-08-54): the study and Vercel builds never do.
        const fixtureFile = mode.includeFixtures ? readFixtureChaptersFile(root, trackId) : null;
        const merged =
          fixtureFile === null
            ? real
            : mergeFixtureChapters(
                real,
                fixtureFile,
                new Set(picked.filter((l) => l.fixture).map((l) => l.spec.id)),
                wrap,
              );
        return renderChaptersModule(merged);
      }
      if (id.startsWith(RESOLVED_SPEC_PREFIX)) {
        // Only an included lesson has a spec module; any other id fails the build (no chunk, no leak).
        const lessonId = id.slice(RESOLVED_SPEC_PREFIX.length);
        const lesson = selectLessons(discoverLessons(root), mode).find(
          (l) => l.spec.id === lessonId,
        );
        if (!lesson) throw new Error(`tnk-lessons: no included lesson "${lessonId}"`);
        return renderSpecModule(lesson);
      }
      if (id.startsWith(RESOLVED_META_PREFIX)) {
        // Only an included lesson has a meta module; any other id fails the build, so a draft's
        // headings and sources never get a chunk (T-08-01).
        const lessonId = id.slice(RESOLVED_META_PREFIX.length);
        const included = selectLessons(discoverLessons(root), mode);
        const lesson = included.find((l) => l.spec.id === lessonId);
        if (!lesson) throw new Error(`tnk-lessons: no included lesson "${lessonId}"`);
        files ??= readDataFiles(root);
        return renderMetaModule(readLessonMeta(root, files, lesson, included));
      }
      if (id === RESOLVED_START_ID) {
        // The placement questions and, on its own status, the PFSA list: left out of the study and
        // Vercel builds unless shipped (T-07-12, ADR 0020).
        const included = selectLessons(discoverLessons(root), mode);
        files ??= readDataFiles(root);
        const placement = readPlacementFile(root);
        const pfsa = readPfsaFile(root);
        const roleCards = readRoleCardsFile(root);
        return renderStartModule(
          buildStartData({
            placement,
            selected: placement !== null && selectContent(placement.status, mode),
            pfsa,
            pfsaSelected: pfsa !== null && selectContent(pfsa.status, mode),
            roleCards,
            roleCardsSelected: roleCards !== null && selectContent(roleCards.status, mode),
            roleTitles: readRoleTitles(root),
            conceptMap: files.conceptMap as { concepts: readonly TitledConcept[] },
            registry: files.registry,
            aliases: files.aliases,
            lessons: included.map((l) => ({
              id: l.spec.id,
              title: l.spec.title,
              track: l.spec.track,
              chapter: l.spec.chapter,
              concepts: l.spec.concepts,
              status: l.spec.status,
              fixture: l.fixture,
              roles: l.spec.roles,
              ...(l.spec.reference === undefined ? {} : { reference: l.spec.reference }),
            })),
          }),
        );
      }
      if (id !== RESOLVED_ID) return null;
      // Selection happens here, at build time: an excluded lesson gets no dynamic import, so no chunk.
      const included = selectLessons(discoverLessons(root), mode);
      files ??= readDataFiles(root);
      const missionIds = includedMissions(root, mode).map((m) => m.mission.id);
      const chapterTracks = discoverChapterTracks(root);
      // Reading each file here stops the build on an invalid chapters file before any route runs.
      for (const track of chapterTracks) readChaptersFile(root, track);
      return renderModule(
        included,
        buildModuleData(files, included, localDate(), missionIds, chapterTracks),
      );
    },
  };
}
