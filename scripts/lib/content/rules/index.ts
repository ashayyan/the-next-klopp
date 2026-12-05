// The rule contract of the content validator (CONT-02). Every rule is a pure function from one
// lesson plus the shared context to a list of issues; nothing throws, nothing reads files.
// Later plans append rules to RULES only: the generic fixture test (rules.test.ts) picks up a new
// `content/_fixtures/invalid/<rule-id>/` folder with no edit. Erasable TypeScript only.
import type { Root } from "mdast";
import type { ZodType } from "zod";
import type { Activities } from "../../../../src/schemas/activities.ts";
import type { Chapters } from "../../../../src/schemas/chapters.ts";
import type { ContentVerification } from "../../../../src/schemas/contentVerification.ts";
import type { Glossary } from "../../../../src/schemas/glossary.ts";
import type { LessonSpec, VerificationRecord, WhatsNew } from "../../../../src/schemas/lesson.ts";
import type { Pfsa } from "../../../../src/schemas/pfsa.ts";
import type { Placement } from "../../../../src/schemas/placement.ts";
import type { RoleCards } from "../../../../src/schemas/roleCards.ts";
import type { Mission } from "../../../../src/schemas/watchGym.ts";
import type { FeedRefs } from "../../feed.ts";
import type { DenyManifest } from "../../globs.ts";
import type { AliasesLike, ConceptMapLike, RegistryEntryLike } from "../curriculum.ts";
import type { StepInfo } from "../steps.ts";
import { activitiesRules } from "./activities.ts";
import { type AuthoredSceneInput, authoredScenesRules } from "./authored-scenes.ts";
import { chaptersRules } from "./chapters.ts";
import { claimsRules } from "./claims.ts";
import { dataRules } from "./data.ts";
import { glossaryRules } from "./glossary.ts";
import { idsRules } from "./ids.ts";
import { interactionsRules } from "./interactions.ts";
import { lockInRules } from "./lock-in.ts";
import { loopRules } from "./loop.ts";
import { numbersRules } from "./numbers.ts";
import { offsideLineRules } from "./offside-line.ts";
import { pfsaRules } from "./pfsa.ts";
import { placementRules } from "./placement.ts";
import { prereqRules } from "./prereq.ts";
import { roleCardsRules } from "./role-cards.ts";
import { safetyRules } from "./safety.ts";
import { shippableRules } from "./shippable.ts";
import { structureRules } from "./structure.ts";
import { suitableRules } from "./suitable.ts";
import { templateRules } from "./template.ts";
import { watchGymRules } from "./watch-gym.ts";
import { whatsNewRules } from "./whats-new.ts";
import { wordsRules } from "./words.ts";

export interface Issue {
  /** Repo-relative path with forward slashes. */
  file: string;
  line: number;
  ruleId: string;
  message: string;
}

export interface ParseError {
  line: number;
  reason: string;
}

export interface LessonInput {
  /** Repo-relative lesson folder, forward slashes, e.g. `content/_fixtures/fx-a-goal-in-ten-actions`. */
  dir: string;
  specPath: string;
  mdxPath: string;
  specText: string;
  mdxText: string;
  /** The schema-valid spec, or `null` when lesson.json is not valid JSON or breaks spec v1. */
  spec: LessonSpec | null;
  tree: Root;
  /** Set when lesson.mdx is missing or is not valid MDX; `tree` is then empty. */
  parseError: ParseError | null;
  steps: StepInfo[];
  fixture: boolean;
}

/** A lesson's verification.json (QA-01): `record` is `null` when the file is not valid JSON or breaks the schema. */
export interface VerificationFile {
  /** Repo-relative path, forward slashes. */
  file: string;
  text: string;
  record: VerificationRecord | null;
}

/** content/whats-new.json (PLAT-02): `data` is `null` when the file is not valid JSON or breaks the schema. */
export interface WhatsNewInput {
  file: string;
  text: string;
  data: WhatsNew | null;
}

/** content/glossary.json (LRN-02): `data` is `null` when the file is not valid JSON or breaks the schema. */
export interface GlossaryInput {
  file: string;
  text: string;
  data: Glossary | null;
}

/** content/placement/placement.json (T0-02): `data` is `null` when the file is not valid JSON or breaks the schema. */
export interface PlacementInput {
  file: string;
  text: string;
  data: Placement | null;
  /** The verification.json beside the file (D-25), or `null` when there is none. */
  verification: PlacementVerificationFile | null;
}

/** content/placement/verification.json: `record` is `null` when the file is not valid JSON or breaks the schema. */
export interface PlacementVerificationFile {
  file: string;
  text: string;
  record: ContentVerification | null;
}

/** content/pfsa/pfsa.json (D-26, ADR 0020): `data` is `null` when the file is not valid JSON or breaks the schema. */
export interface PfsaInput {
  file: string;
  text: string;
  data: Pfsa | null;
  /** The verification.json beside the file, or `null` when there is none. */
  verification: PlacementVerificationFile | null;
}

/** content/roles/role-cards.json (T0-04): `data` is `null` when the file is not valid JSON or breaks the schema. */
export interface RoleCardsInput {
  file: string;
  text: string;
  data: RoleCards | null;
  /** The verification.json beside the file (D-33), or `null` when there is none. */
  verification: PlacementVerificationFile | null;
}

/** One content/tracks/<track>/activities.json (T0-01, D-36; any track since 08-14): `data` is `null` when the file is not valid JSON or breaks the schema. */
export interface ActivitiesInput {
  file: string;
  text: string;
  data: Activities | null;
}

/** content/tracks/t01-the-game/chapters.json (D-02, ADR 0022): `data` is `null` when the file is not valid JSON or breaks the schema. */
export interface ChaptersInput {
  file: string;
  text: string;
  data: Chapters | null;
  /**
   * The wrap-up record of each chapter by chapter id (08-19): <chapters folder>/verification/<id>.json.
   * A chapter with no key has no record; a hand-built input may leave the whole map out.
   */
  verification?: Record<string, PlacementVerificationFile>;
}

/**
 * One Watch Gym mission file (WG-04, D-24): content/watch-gym/level-<n>/<id>/mission.json, or a
 * fixture under content/_fixtures/watch-gym/. `data` is `null` when the file is not valid JSON or
 * breaks the schema; the rule reads `text` so a broken field is reported by name.
 */
export interface MissionInput {
  file: string;
  text: string;
  data: Mission | null;
  /** True for a file under content/_fixtures/ (the study and Vercel builds never load these). */
  fixture: boolean;
  /**
   * The verification.json beside the mission (08-15, D-26), or `null` when there is none. Left out by
   * callers that build a mission by hand; the `watch-gym-verified` rule reads a left-out value as none.
   */
  verification?: PlacementVerificationFile | null;
}

/**
 * One authored Law scene, content/scenes/<id>.json (08-17, D-06, ADR 0024): `json` is `null` when the
 * file is not valid JSON; the rule reads the raw JSON so each problem is named in plain words.
 */
export type { AuthoredSceneInput };

/** What a rule needs to know about one published scene of the catalog (public/data/catalog.json). */
export interface CatalogSceneInfo {
  /** Seconds: the time of the last frame. */
  duration: number;
  /** Ids of the entities of type `player`. */
  players: string[];
}

export interface RuleContext {
  lessons: LessonInput[];
  registry: RegistryEntryLike[];
  aliases: AliasesLike;
  /** public/data/catalog.json, or `null` when absent. */
  catalog: unknown;
  /** research/roles.json and research/competencies.json (arrays of `{ id, … }`). */
  roles: unknown[];
  competencies: unknown[];
  conceptMap: ConceptMapLike;
  denyManifest: DenyManifest | null;
  /** Interaction registry props schemas, keyed by id (src/interactions/schemas.ts INTERACTION_PROPS). */
  interactions: Readonly<Record<string, ZodType>>;
  /**
   * Parsed manifest.json of every published dataset version the catalog lists, keyed
   * `<dataset>/<version>` (public/data/<dataset>/<version>/manifest.json; absent file, no key).
   */
  publishedManifests: Record<string, unknown>;
  /**
   * Parsed manifest.json of every local-only dataset version on disk (ADR 0008), keyed
   * `<dataset>/<version>` (data/<dataset>/<version>/manifest.json, git-ignored, never shipped).
   */
  localManifests: Record<string, unknown>;
  /**
   * Parsed scene files of the data refs the lessons list (`scene-*.json`), keyed by ref, so a rule can
   * check phases against the real events. Absent or missing key: nothing to check against.
   */
  scenes?: Record<string, unknown>;
  /** verification.json per lesson folder (`LessonInput.dir`); `null` or no key when the folder has none. */
  verification: Map<string, VerificationFile | null>;
  /** content/whats-new.json, or `null` when absent. */
  whatsNew: WhatsNewInput | null;
  /**
   * The study routes and atom ids a build feed entry's `href` and `atom` are checked against
   * (FEED-01); `null` or absent when the tree has no route table or no roadmap: nothing to check.
   */
  feedRefs?: FeedRefs | null;
  /** content/glossary.json, or `null` when absent. */
  glossary: GlossaryInput | null;
  /** content/placement/placement.json, or `null` when absent. */
  placement: PlacementInput | null;
  /** content/pfsa/pfsa.json, or `null` when absent (the PFSA course list, ADR 0020). */
  pfsa: PfsaInput | null;
  /** content/roles/role-cards.json, or `null` when absent. */
  roleCards: RoleCardsInput | null;
  /** Every content/tracks/<track>/activities.json of the tree (empty when there is none). */
  activities: ActivitiesInput[];
  /** content/tracks/t01-the-game/chapters.json, or `null` when absent. */
  chapters: ChaptersInput | null;
  /** Every Watch Gym mission file of the tree (empty when there are none). */
  missions: MissionInput[];
  /** Every authored scene file of content/scenes/ (08-17); absent in a hand-built context means none. */
  authoredScenes?: AuthoredSceneInput[];
  /**
   * The scene files of the catalog, keyed `<dataset>/<version>/<scene id>`; a scene whose file
   * cannot be read has no key (the rule then skips the checks that need the file).
   */
  catalogScenes: Record<string, CatalogSceneInfo>;
}

export type Rule = (lesson: LessonInput, ctx: RuleContext) => Issue[];

export interface RuleEntry {
  id: string;
  run: Rule;
  /** A check of the shared inputs, run once per validation whatever the lessons (IN-04). */
  runOnce?: (ctx: RuleContext) => Issue[];
}

export const RULES: readonly RuleEntry[] = [
  ...structureRules,
  ...safetyRules,
  ...wordsRules,
  ...loopRules,
  ...idsRules,
  ...prereqRules,
  ...templateRules,
  ...shippableRules,
  ...whatsNewRules,
  ...claimsRules,
  ...suitableRules,
  ...dataRules,
  ...numbersRules,
  ...interactionsRules,
  ...offsideLineRules,
  ...lockInRules,
  ...glossaryRules,
  ...placementRules,
  ...pfsaRules,
  ...roleCardsRules,
  ...activitiesRules,
  ...chaptersRules, // chapters and chapter-end (08-14)
  ...watchGymRules,
  ...authoredScenesRules, // authored Law scenes (08-17)
];

export function compareIssues(a: Issue, b: Issue): number {
  if (a.file !== b.file) return a.file < b.file ? -1 : 1;
  if (a.line !== b.line) return a.line - b.line;
  if (a.ruleId !== b.ruleId) return a.ruleId < b.ruleId ? -1 : 1;
  return a.message < b.message ? -1 : a.message > b.message ? 1 : 0;
}

/** Every rule over every lesson, plus each rule's once-per-run check, sorted by file, line and rule id. */
export function runRules(ctx: RuleContext, rules: readonly RuleEntry[] = RULES): Issue[] {
  const issues: Issue[] = [];
  for (const rule of rules) if (rule.runOnce) issues.push(...rule.runOnce(ctx));
  for (const lesson of ctx.lessons) {
    for (const rule of rules) issues.push(...rule.run(lesson, ctx));
  }
  return issues.sort(compareIssues);
}

/** One output line: `<file>:<line> <rule-id>: <message>`. */
export function formatIssue(issue: Issue): string {
  return `${issue.file}:${issue.line} ${issue.ruleId}: ${issue.message}`;
}
