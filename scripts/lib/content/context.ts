// File I/O for the content validator: reads every lesson once (parse, spec, steps) and the shared
// inputs the rules need. Rules stay pure; only this module and the CLI touch the disk.
// A missing research or catalog file gives an empty input (so `--root <tmp>` works); a missing
// or broken lesson file becomes an issue, never a throw. Erasable TypeScript only.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Root } from "mdast";
import { INTERACTION_PROPS } from "../../../src/interactions/schemas.ts";
import { activitiesSchema } from "../../../src/schemas/activities.ts";
import { chaptersSchema } from "../../../src/schemas/chapters.ts";
import {
  type ContentVerification,
  contentVerificationSchema,
} from "../../../src/schemas/contentVerification.ts";
import { glossarySchema } from "../../../src/schemas/glossary.ts";
import { lessonSchema, verificationSchema, whatsNewSchema } from "../../../src/schemas/lesson.ts";
import { pfsaSchema } from "../../../src/schemas/pfsa.ts";
import { placementSchema } from "../../../src/schemas/placement.ts";
import { roleCardsSchema } from "../../../src/schemas/roleCards.ts";
import { missionSchema } from "../../../src/schemas/watchGym.ts";
import { type FeedRefs, routePatterns } from "../feed.ts";
import { DenyManifestSchema } from "../globs.ts";
import type { AliasesLike, ConceptMapLike, RegistryEntryLike } from "./curriculum.ts";
import { discoverLessonDirs, INVALID_FIXTURES_DIR } from "./discover.ts";
import { parseLesson } from "./parse.ts";
import type {
  ActivitiesInput,
  AuthoredSceneInput,
  CatalogSceneInfo,
  ChaptersInput,
  GlossaryInput,
  LessonInput,
  MissionInput,
  ParseError,
  PfsaInput,
  PlacementInput,
  RoleCardsInput,
  RuleContext,
  VerificationFile,
  WhatsNewInput,
} from "./rules/index.ts";
import { extractSteps } from "./steps.ts";

export { discoverLessonDirs, INVALID_FIXTURES_DIR };

/** The verification record next to each lesson (QA-01, 05-13). */
export const VERIFICATION_FILE = "verification.json";
/** The What’s new feed (PLAT-02). */
export const WHATS_NEW_PATH = "content/whats-new.json";
/** The glossary of terms a lesson may mark (LRN-02). */
export const GLOSSARY_PATH = "content/glossary.json";
/** The placement questions of the Start Here track (T0-02, D-25). */
export const PLACEMENT_PATH = "content/placement/placement.json";

function subdirs(abs: string): string[] {
  if (!existsSync(abs)) return [];
  return readdirSync(abs, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort();
}

function abs(root: string, rel: string): string {
  return join(root, ...rel.split("/"));
}

function readText(root: string, rel: string): string | null {
  const file = abs(root, rel);
  return existsSync(file) ? readFileSync(file, "utf8") : null;
}

function readJson(root: string, rel: string): unknown {
  const text = readText(root, rel);
  if (text === null) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

const EMPTY_ROOT: Root = { type: "root", children: [] };

/** Reads one lesson folder (repo-relative, forward slashes) into a rule input. */
export function loadLesson(root: string, dir: string, fixture: boolean): LessonInput {
  const specPath = `${dir}/lesson.json`;
  const mdxPath = `${dir}/lesson.mdx`;
  const specText = readText(root, specPath) ?? "";
  const mdxSource = readText(root, mdxPath);
  const mdxText = (mdxSource ?? "").replace(/\r\n/g, "\n");

  let spec: LessonInput["spec"] = null;
  try {
    const parsed = lessonSchema.safeParse(JSON.parse(specText));
    if (parsed.success) spec = parsed.data;
  } catch {
    spec = null;
  }

  let tree = EMPTY_ROOT;
  let parseError: ParseError | null = null;
  if (mdxSource === null) {
    parseError = { line: 1, reason: "missing" };
  } else {
    try {
      tree = parseLesson(mdxPath, mdxText);
    } catch (error) {
      // micromark-extension-mdx-jsx puts the place in the reason, e.g. "… `<Step>` (57:1-57:25)".
      const e = error as { line?: number | null; reason?: string; message?: string };
      const raw = e.reason ?? e.message ?? "unreadable MDX";
      const place = /\s*\((\d+):\d+(?:-\d+:\d+)?\)\s*$/.exec(raw);
      parseError = {
        line: e.line ?? (place ? Number(place[1]) : 1),
        reason: place ? raw.slice(0, place.index) : raw,
      };
    }
  }

  return {
    dir,
    specPath,
    mdxPath,
    specText,
    mdxText,
    spec,
    tree,
    parseError,
    steps: extractSteps(tree),
    fixture,
  };
}

/** A lesson folder’s verification.json, or `null` when it has none. */
export function loadVerification(root: string, dir: string): VerificationFile | null {
  const file = `${dir}/${VERIFICATION_FILE}`;
  const text = readText(root, file);
  if (text === null) return null;
  let record: VerificationFile["record"] = null;
  try {
    const parsed = verificationSchema.safeParse(JSON.parse(text));
    if (parsed.success) record = parsed.data;
  } catch {
    record = null;
  }
  return { file, text, record };
}

/** verification.json of every given lesson folder, keyed by folder. */
export function loadVerifications(
  root: string,
  dirs: readonly string[],
): Map<string, VerificationFile | null> {
  return new Map(dirs.map((dir) => [dir, loadVerification(root, dir)]));
}

/** A What’s new feed (default content/whats-new.json), or `null` when the file is absent. */
export function loadWhatsNew(root: string, rel: string = WHATS_NEW_PATH): WhatsNewInput | null {
  const text = readText(root, rel);
  if (text === null) return null;
  let data: WhatsNewInput["data"] = null;
  try {
    const parsed = whatsNewSchema.safeParse(JSON.parse(text));
    if (parsed.success) data = parsed.data;
  } catch {
    data = null;
  }
  return { file: rel, text, data };
}

/** The study routes and the roadmap's atom ids for the What’s new feed checks, or `null` when either file is absent. */
export function loadFeedRefs(root: string): FeedRefs | null {
  const routes = readText(root, "src/routes.ts");
  const atoms = readJson(root, "docs/coverage/atoms.json") as { atoms?: { id: string }[] } | null;
  if (routes === null || !Array.isArray(atoms?.atoms)) return null;
  return { routes: routePatterns(routes), atomIds: atoms.atoms.map((a) => a.id) };
}

/** A glossary (default content/glossary.json), or `null` when the file is absent. */
export function loadGlossary(root: string, rel: string = GLOSSARY_PATH): GlossaryInput | null {
  const text = readText(root, rel);
  if (text === null) return null;
  let data: GlossaryInput["data"] = null;
  try {
    const parsed = glossarySchema.safeParse(JSON.parse(text));
    if (parsed.success) data = parsed.data;
  } catch {
    data = null;
  }
  return { file: rel, text, data };
}

/**
 * A placement input from its texts: `data` and `record` are `null` when a file is not valid JSON
 * or breaks its schema. The one place both loaders and the rule tests build the input.
 */
export function parsePlacement(
  file: string,
  text: string,
  verification: { file: string; text: string } | null = null,
): PlacementInput {
  let data: PlacementInput["data"] = null;
  try {
    const parsed = placementSchema.safeParse(JSON.parse(text));
    if (parsed.success) data = parsed.data;
  } catch {
    data = null;
  }
  let found: PlacementInput["verification"] = null;
  if (verification !== null) {
    let record: ContentVerification | null = null;
    try {
      const parsed = contentVerificationSchema.safeParse(JSON.parse(verification.text));
      if (parsed.success) record = parsed.data;
    } catch {
      record = null;
    }
    found = { file: verification.file, text: verification.text, record };
  }
  return { file, text, data, verification: found };
}

/**
 * The placement questions (default content/placement/placement.json) with the verification.json
 * beside them, or `null` when the file is absent.
 */
export function loadPlacement(root: string, rel: string = PLACEMENT_PATH): PlacementInput | null {
  const text = readText(root, rel);
  if (text === null) return null;
  const recordFile = rel.replace(/[^/]+$/, VERIFICATION_FILE);
  const recordText = readText(root, recordFile);
  return parsePlacement(
    rel,
    text,
    recordText === null ? null : { file: recordFile, text: recordText },
  );
}

/** The role cards of the Role Map (T0-04, D-33). */
export const ROLE_CARDS_PATH = "content/roles/role-cards.json";

/** The record text of a content file's verification.json as a validated input; `record` is `null` when invalid. */
function parseRecord(verification: { file: string; text: string } | null) {
  if (verification === null) return null;
  let record: ContentVerification | null = null;
  try {
    const parsed = contentVerificationSchema.safeParse(JSON.parse(verification.text));
    if (parsed.success) record = parsed.data;
  } catch {
    record = null;
  }
  return { file: verification.file, text: verification.text, record };
}

/** A role-cards input from its texts, on the pattern of parsePlacement. */
export function parseRoleCards(
  file: string,
  text: string,
  verification: { file: string; text: string } | null = null,
): RoleCardsInput {
  let data: RoleCardsInput["data"] = null;
  try {
    const parsed = roleCardsSchema.safeParse(JSON.parse(text));
    if (parsed.success) data = parsed.data;
  } catch {
    data = null;
  }
  return { file, text, data, verification: parseRecord(verification) };
}

/**
 * The role cards (default content/roles/role-cards.json) with the verification.json beside them,
 * or `null` when the file is absent.
 */
export function loadRoleCards(root: string, rel: string = ROLE_CARDS_PATH): RoleCardsInput | null {
  const text = readText(root, rel);
  if (text === null) return null;
  const recordFile = rel.replace(/[^/]+$/, VERIFICATION_FILE);
  const recordText = readText(root, recordFile);
  return parseRoleCards(
    rel,
    text,
    recordText === null ? null : { file: recordFile, text: recordText },
  );
}

/** The PFSA course list of the once-only PFSA question (D-26), its own unit since ADR 0020. */
export const PFSA_PATH = "content/pfsa/pfsa.json";

/** A PFSA input from its texts, on the pattern of parsePlacement. */
export function parsePfsa(
  file: string,
  text: string,
  verification: { file: string; text: string } | null = null,
): PfsaInput {
  let data: PfsaInput["data"] = null;
  try {
    const parsed = pfsaSchema.safeParse(JSON.parse(text));
    if (parsed.success) data = parsed.data;
  } catch {
    data = null;
  }
  return { file, text, data, verification: parseRecord(verification) };
}

/**
 * The PFSA course list (default content/pfsa/pfsa.json) with the verification.json beside it, or
 * `null` when the file is absent.
 */
export function loadPfsa(root: string, rel: string = PFSA_PATH): PfsaInput | null {
  const text = readText(root, rel);
  if (text === null) return null;
  const recordFile = rel.replace(/[^/]+$/, VERIFICATION_FILE);
  const recordText = readText(root, recordFile);
  return parsePfsa(rel, text, recordText === null ? null : { file: recordFile, text: recordText });
}

/** The Track 0 activities (T0-01, D-36); other tracks keep theirs at content/tracks/<track>/activities.json (08-14, D-34). */
export const ACTIVITIES_PATH = "content/tracks/t00-start-here/activities.json";

/** An activities input from its text; `data` is `null` when the file is not valid JSON or breaks the schema. */
export function parseActivities(file: string, text: string): ActivitiesInput {
  let data: ActivitiesInput["data"] = null;
  try {
    const parsed = activitiesSchema.safeParse(JSON.parse(text));
    if (parsed.success) data = parsed.data;
  } catch {
    data = null;
  }
  return { file, text, data };
}

/** One activities file (default content/tracks/t00-start-here/activities.json), or `null` when absent. */
export function loadActivities(
  root: string,
  rel: string = ACTIVITIES_PATH,
): ActivitiesInput | null {
  const text = readText(root, rel);
  return text === null ? null : parseActivities(rel, text);
}

/** Every track's activities file under content/tracks/<track>/activities.json, in track-folder order; none when there is no file. */
export function discoverActivities(root: string): ActivitiesInput[] {
  const found: ActivitiesInput[] = [];
  for (const track of subdirs(abs(root, "content/tracks"))) {
    const input = loadActivities(root, `content/tracks/${track}/activities.json`);
    if (input !== null) found.push(input);
  }
  return found;
}

/** The Track 1 chapters (D-02, ADR 0022). */
export const CHAPTERS_PATH = "content/tracks/t01-the-game/chapters.json";

/** A chapters input from its text; `data` is `null` when the file is not valid JSON or breaks the schema. */
export function parseChapters(
  file: string,
  text: string,
  verification: Record<string, { file: string; text: string }> = {},
): ChaptersInput {
  let data: ChaptersInput["data"] = null;
  try {
    const parsed = chaptersSchema.safeParse(JSON.parse(text));
    if (parsed.success) data = parsed.data;
  } catch {
    data = null;
  }
  const records: NonNullable<ChaptersInput["verification"]> = {};
  for (const [id, found] of Object.entries(verification)) {
    const record = parseRecord(found);
    if (record !== null) records[id] = record;
  }
  return { file, text, data, verification: records };
}

/** The folder beside a chapters file that holds one wrap-up record per chapter (08-19). */
export const CHAPTER_RECORDS_DIR = "verification";

/** The Track 1 chapters file (default content/tracks/t01-the-game/chapters.json), or `null` when absent. */
export function loadChapters(root: string, rel: string = CHAPTERS_PATH): ChaptersInput | null {
  const text = readText(root, rel);
  if (text === null) return null;
  // One record per chapter: <folder of the chapters file>/verification/<chapterId>.json.
  const folder = rel.slice(0, rel.lastIndexOf("/") + 1);
  const records: Record<string, { file: string; text: string }> = {};
  try {
    const ids = (JSON.parse(text) as { chapters?: unknown })?.chapters;
    for (const entry of Array.isArray(ids) ? ids : []) {
      const id = (entry as { id?: unknown } | null)?.id;
      // An id with a slash or dot never names a file here; the schema check reports it.
      if (typeof id !== "string" || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) continue;
      const recordFile = `${folder}${CHAPTER_RECORDS_DIR}/${id}.json`;
      const recordText = readText(root, recordFile);
      if (recordText !== null) records[id] = { file: recordFile, text: recordText };
    }
  } catch {
    // Text that is not JSON has no chapters; the `chapters` rule reports it.
  }
  return parseChapters(rel, text, records);
}

/** The Watch Gym missions (WG-04, D-24): one folder per mission, one level folder per level. */
export const WATCH_GYM_DIRS = ["content/watch-gym/level-1", "content/_fixtures/watch-gym/level-1"];
export const MISSION_FILE = "mission.json";

/** A mission input from its text; `data` is `null` when the file is not valid JSON or breaks the schema. */
export function parseMission(
  file: string,
  text: string,
  fixture: boolean,
  verification: { file: string; text: string } | null = null,
): MissionInput {
  let data: MissionInput["data"] = null;
  try {
    const parsed = missionSchema.safeParse(JSON.parse(text));
    if (parsed.success) data = parsed.data;
  } catch {
    data = null;
  }
  return { file, text, data, fixture, verification: parseRecord(verification) };
}

/** One mission file (repo-relative path) with the verification.json beside it, or `null` when it is absent. */
export function loadMissionFile(root: string, rel: string): MissionInput | null {
  const text = readText(root, rel);
  if (text === null) return null;
  const recordFile = rel.replace(/[^/]+$/, VERIFICATION_FILE);
  const recordText = readText(root, recordFile);
  return parseMission(
    rel,
    text,
    rel.startsWith("content/_fixtures/"),
    recordText === null ? null : { file: recordFile, text: recordText },
  );
}

/**
 * Every mission of content/watch-gym/level-1/<id>/mission.json and of the fixtures under
 * content/_fixtures/watch-gym/level-1/<id>/ (fixture by path); a folder without the file is skipped.
 */
export function loadMissions(root: string): MissionInput[] {
  return WATCH_GYM_DIRS.flatMap((dir) =>
    subdirs(abs(root, dir)).flatMap((name) => {
      const mission = loadMissionFile(root, `${dir}/${name}/${MISSION_FILE}`);
      return mission === null ? [] : [mission];
    }),
  );
}

/** The authored Law scenes (08-17, D-06, ADR 0024): one file per scene, content/scenes/<id>.json. */
export const AUTHORED_SCENES_DIR = "content/scenes";

/** An authored scene input from its text; `json` is `null` when the text is not valid JSON. */
export function parseAuthoredScene(file: string, text: string): AuthoredSceneInput {
  let json: unknown = null;
  try {
    json = JSON.parse(text);
  } catch {
    json = null;
  }
  return { file, text, json };
}

/** One authored scene file (repo-relative path), or `null` when it is absent. */
export function loadAuthoredSceneFile(root: string, rel: string): AuthoredSceneInput | null {
  const text = readText(root, rel);
  return text === null ? null : parseAuthoredScene(rel, text);
}

/** Every content/scenes/<id>.json, in name order; none when the folder is absent. */
export function loadAuthoredScenes(root: string): AuthoredSceneInput[] {
  const base = abs(root, AUTHORED_SCENES_DIR);
  if (!existsSync(base)) return [];
  return readdirSync(base, { withFileTypes: true })
    .filter((d) => d.isFile() && d.name.endsWith(".json"))
    .map((d) => d.name)
    .sort()
    .flatMap((name) => {
      const input = loadAuthoredSceneFile(root, `${AUTHORED_SCENES_DIR}/${name}`);
      return input === null ? [] : [input];
    });
}

/** Duration and players of every scene the catalog lists, keyed `<dataset>/<version>/<scene id>`. */
function readCatalogScenes(root: string, catalog: unknown): Record<string, CatalogSceneInfo> {
  const out: Record<string, CatalogSceneInfo> = {};
  const datasets = (catalog as { datasets?: unknown } | null)?.datasets;
  for (const raw of arrayOrEmpty(datasets)) {
    const d = raw as { dataset?: unknown; version?: unknown; scenes?: unknown };
    if (typeof d.dataset !== "string" || typeof d.version !== "string") continue;
    for (const entry of arrayOrEmpty(d.scenes)) {
      const e = entry as { id?: unknown; path?: unknown };
      if (typeof e.id !== "string" || typeof e.path !== "string") continue;
      const scene = readJson(root, `public/data/${e.path}`) as {
        frames?: { t?: unknown }[];
        entities?: { id?: unknown; type?: unknown }[];
      } | null;
      if (scene === null || !Array.isArray(scene.frames)) continue;
      const last = scene.frames[scene.frames.length - 1]?.t;
      out[`${d.dataset}/${d.version}/${e.id}`] = {
        duration: typeof last === "number" ? last : 0,
        players: arrayOrEmpty(scene.entities).flatMap((x) => {
          const ent = x as { id?: unknown; type?: unknown };
          return ent.type === "player" && typeof ent.id === "string" ? [ent.id] : [];
        }),
      };
    }
  }
  return out;
}

function arrayOrEmpty(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

/** `<dataset>/<version>` keys of the catalog datasets, mapped to their parsed public manifest. */
function readPublishedManifests(root: string, catalog: unknown): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  const datasets = (catalog as { datasets?: unknown } | null)?.datasets;
  for (const raw of arrayOrEmpty(datasets)) {
    const d = raw as { dataset?: unknown; version?: unknown };
    if (typeof d.dataset !== "string" || typeof d.version !== "string") continue;
    const key = `${d.dataset}/${d.version}`;
    const manifest = readJson(root, `public/data/${key}/manifest.json`);
    if (manifest !== null) out[key] = manifest;
  }
  return out;
}

/** Every `data/<dataset>/<version>/manifest.json` on disk for the local-only datasets. */
function readLocalManifests(root: string, datasets: readonly string[]): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const dataset of datasets) {
    for (const version of subdirs(abs(root, `data/${dataset}`))) {
      const manifest = readJson(root, `data/${dataset}/${version}/manifest.json`);
      if (manifest !== null) out[`${dataset}/${version}`] = manifest;
    }
  }
  return out;
}

/** The scene files (`scene-*.json`) of the data refs the lessons list, keyed by ref; unreadable ones are left out. */
function readScenes(root: string, lessons: readonly LessonInput[]): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const lesson of lessons) {
    const refs = [
      ...(lesson.spec?.dataRefs ?? []),
      ...(lesson.spec?.steps.flatMap((step) => step.dataRefs) ?? []),
    ];
    for (const ref of refs) {
      if (Object.hasOwn(out, ref) || !/\/scene-[A-Za-z0-9._-]+\.json$/.test(ref)) continue;
      const scene = readJson(root, `public/data/${ref}`);
      if (scene !== null) out[ref] = scene;
    }
  }
  return out;
}

/** The shared inputs, with `lessons` left empty (tests swap in their own lessons). */
export function loadSharedInputs(root: string): RuleContext {
  const deny = DenyManifestSchema.safeParse(readJson(root, "deploy/deny-manifest.json"));
  const conceptMap = readJson(root, "research/concept-map.json");
  const aliases = readJson(root, "research/SOURCE_ALIASES.json");
  const catalog = readJson(root, "public/data/catalog.json");
  return {
    lessons: [],
    registry: arrayOrEmpty(readJson(root, "research/SOURCE_REGISTRY.json")) as RegistryEntryLike[],
    aliases: (aliases ?? { aliases: {} }) as AliasesLike,
    catalog,
    roles: arrayOrEmpty(readJson(root, "research/roles.json")),
    competencies: arrayOrEmpty(readJson(root, "research/competencies.json")),
    conceptMap: (conceptMap ?? { concepts: [] }) as ConceptMapLike,
    denyManifest: deny.success ? deny.data : null,
    interactions: INTERACTION_PROPS,
    publishedManifests: readPublishedManifests(root, catalog),
    localManifests: readLocalManifests(root, deny.success ? deny.data.localOnlyDatasets : []),
    verification: new Map(),
    whatsNew: loadWhatsNew(root),
    feedRefs: loadFeedRefs(root),
    glossary: loadGlossary(root),
    placement: loadPlacement(root),
    pfsa: loadPfsa(root),
    roleCards: loadRoleCards(root),
    activities: discoverActivities(root),
    chapters: loadChapters(root),
    missions: loadMissions(root),
    authoredScenes: loadAuthoredScenes(root),
    catalogScenes: readCatalogScenes(root, catalog),
  };
}

/** Every lesson of the tree plus the shared inputs. */
export function loadContext(root: string): RuleContext {
  const lessons = discoverLessonDirs(root).map((l) => loadLesson(root, l.dir, l.fixture));
  return {
    ...loadSharedInputs(root),
    lessons,
    scenes: readScenes(root, lessons),
    verification: loadVerifications(
      root,
      lessons.map((l) => l.dir),
    ),
  };
}
