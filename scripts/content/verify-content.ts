// Verifier helper for a checked content file (D-25, 07-02), on the pattern of verify-lesson.ts: the
// separate verifier reads the claims of a checked content file (content/placement/placement.json,
// content/roles/role-cards.json, content/pfsa/pfsa.json) and writes its verification.json beside it.
// A Watch Gym mission (08-15, D-26) is a checked file of its own: the kind is `watch-gym/<mission id>`
// and its record is content/watch-gym/level-1/<id>/verification.json.
// A chapter wrap-up (08-19, D-22) is checked per chapter: the kind is `chapters/<chapterId>`, its claims
// are the task prompt, the scout prompt and each model-answer point, and its record is
// content/tracks/t01-the-game/verification/<chapterId>.json.
//   node scripts/content/verify-content.ts --worksheet <kind> [--root <dir>]
//     Writes test-results/verify/<kind>.worksheet.json: every claim (id, text, sources with
//     registry url, licence and excerpt ids), the current content hash and a verdicts template.
//   node scripts/content/verify-content.ts --record <kind> --verdicts <file> --verifier <id>
//       --model <model> [--manual-check <sourceId>[,<sourceId>...]] [--root <dir>]
//     Reads the verdicts file (kept under test-results/, never committed):
//     [{ claimId, sourceId, url, fetchedAt, passage, excerpt, excerptId?, verdict }
//      | { claimId, sourceId, url, read: "not-read" }]
//     and writes the record next to the file with computed hashes. The passage is hashed with
//     excerptSha256 and never stored. Each read claim records how it was read: `manual-check` for a
//     source named in --manual-check, else `automated-fetch`. A `not-read` entry (a 403, a crawler
//     challenge, terms that forbid robots and nobody to read it by hand) is recorded as
//     `read: "not-read"` with the verdict `unsupported` and no fetch time, so the validator keeps the
//     file from shipping until a person checks it. Refuses (exit 1) when the verifier is the file author, the
//     model is not Opus (a wrong fact in a placement item or a role card is a hard fact), the claim
//     set differs, a source or URL does not match the claim, a verdict is `contested`, an excerpt is
//     too long or quotes a source whose licence forbids it, or an excerptId hash differs from the
//     registry, or a source whose registry licence says automated_access "no" is not named in
//     --manual-check (its terms forbid robots and scrapers: read it by hand in a browser, then pass
//     the flag to say so), --manual-check names a source no read verdict cites, or a not-read entry
//     cites a source that --manual-check says a person read.
// Writes only test-results/verify/ and the record. Exit 0 ok, 1 refused, 2 bad arguments.
// Erasable TypeScript only.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { z } from "zod";
import {
  type ContentVerification,
  type ContentVerificationClaim,
  contentNotReadClaimSchema,
  contentReadClaimSchema,
  contentVerificationSchema,
} from "../../src/schemas/contentVerification.ts";
import { VERIFICATION_VERDICTS } from "../../src/schemas/lesson.ts";
import {
  asLessonClaim,
  type ContentClaim,
  chapterClaims,
  missionClaims,
  pfsaClaims,
  placementClaims,
  roleCardsClaims,
  roleTitles,
} from "../lib/content/contentClaims.ts";
import { type ContentKind, chapterSha256, contentFileSha256 } from "../lib/content/contentHash.ts";
import {
  CHAPTERS_PATH,
  loadChapters,
  loadMissionFile,
  loadPfsa,
  loadPlacement,
  loadRoleCards,
  loadSharedInputs,
} from "../lib/content/context.ts";
import { resolveSource } from "../lib/content/rules/claims.ts";
import type { RuleContext } from "../lib/content/rules/index.ts";
import {
  bindingProblems,
  copiesPassage,
  excerptProblems,
  OPUS,
  quoteAllowed,
  registryExcerptSha,
  sameActor,
} from "../lib/content/rules/shippable.ts";
import { excerptSha256 } from "../research/lib/excerpt-hash.ts";

const USAGE = [
  "usage: node scripts/content/verify-content.ts --worksheet <placement|role-cards|pfsa|watch-gym/<mission id>|chapters/<chapter id>> [--root <dir>]",
  "       node scripts/content/verify-content.ts --record <placement|role-cards|pfsa|watch-gym/<mission id>|chapters/<chapter id>> --verdicts <file> --verifier <id> --model <model> [--manual-check <sourceId,...>] [--root <dir>]",
].join("\n");

export const WORKSHEET_DIR = "test-results/verify";

/** What an extractor reads from a content file. */
interface Loaded {
  author: string;
  status: string;
  contentSha256: string;
  claims: ContentClaim[];
}

interface Extractor {
  /** Repo-relative path of the checked file, as the record names it. */
  file: ContentVerification["file"];
  /** Repo-relative path of the record, next to the file. */
  recordFile: string;
  /** The file's claims, or a plain-words problem. */
  load: (root: string) => Loaded | string;
}

/** One entry per checked content file. */
export const EXTRACTORS: Partial<Record<ContentKind, Extractor>> = {
  placement: {
    file: "content/placement/placement.json",
    recordFile: "content/placement/verification.json",
    load(root) {
      const placement = loadPlacement(root);
      if (placement === null) return "content/placement/placement.json not found.";
      if (placement.data === null) {
        return "content/placement/placement.json breaks its schema; run npm run validate first.";
      }
      const data = placement.data;
      return {
        author: data.author,
        status: data.status,
        contentSha256: contentFileSha256("placement", data),
        claims: placementClaims(data),
      };
    },
  },
  "role-cards": {
    file: "content/roles/role-cards.json",
    recordFile: "content/roles/verification.json",
    load(root) {
      const roleCards = loadRoleCards(root);
      if (roleCards === null) return "content/roles/role-cards.json not found.";
      if (roleCards.data === null) {
        return "content/roles/role-cards.json breaks its schema; run npm run validate first.";
      }
      const data = roleCards.data;
      return {
        author: data.author,
        status: data.status,
        contentSha256: contentFileSha256("role-cards", data),
        claims: roleCardsClaims(data, roleTitles(loadSharedInputs(root).roles)),
      };
    },
  },
  // The PFSA course list (ADR 0020): its page forbids robots, so its record needs --manual-check.
  pfsa: {
    file: "content/pfsa/pfsa.json",
    recordFile: "content/pfsa/verification.json",
    load(root) {
      const pfsa = loadPfsa(root);
      if (pfsa === null) return "content/pfsa/pfsa.json not found.";
      if (pfsa.data === null) {
        return "content/pfsa/pfsa.json breaks its schema; run npm run validate first.";
      }
      const data = pfsa.data;
      return {
        author: data.author,
        status: data.status,
        contentSha256: contentFileSha256("pfsa", data),
        claims: pfsaClaims(data),
      };
    },
  },
};

/** The kind prefix of a Watch Gym mission: `watch-gym/<mission id>`. */
export const MISSION_KIND_PREFIX = "watch-gym/";
const MISSION_ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** The extractor of one Level 1 mission, or `null` when the kind is not `watch-gym/<kebab id>`. */
export function missionExtractor(kind: string): Extractor | null {
  if (!kind.startsWith(MISSION_KIND_PREFIX)) return null;
  const id = kind.slice(MISSION_KIND_PREFIX.length);
  if (!MISSION_ID.test(id)) return null;
  const dir = `content/watch-gym/level-1/${id}`;
  return {
    file: `${dir}/mission.json`,
    recordFile: `${dir}/verification.json`,
    load(root) {
      const mission = loadMissionFile(root, `${dir}/mission.json`);
      if (mission === null) return `${dir}/mission.json not found.`;
      if (mission.data === null) {
        return `${dir}/mission.json breaks its schema; run npm run validate first.`;
      }
      const data = mission.data;
      return {
        author: data.author,
        status: data.status,
        contentSha256: contentFileSha256("watch-gym", data),
        claims: missionClaims(data),
      };
    },
  };
}

/** The kind prefix of a chapter wrap-up: `chapters/<chapter id>`. */
export const CHAPTER_KIND_PREFIX = "chapters/";

/** The extractor of one chapter wrap-up, or `null` when the kind is not `chapters/<kebab id>`. */
export function chapterExtractor(kind: string): Extractor | null {
  if (!kind.startsWith(CHAPTER_KIND_PREFIX)) return null;
  const id = kind.slice(CHAPTER_KIND_PREFIX.length);
  if (!MISSION_ID.test(id)) return null;
  const trackDir = CHAPTERS_PATH.slice(0, CHAPTERS_PATH.lastIndexOf("/"));
  return {
    file: `${CHAPTERS_PATH}#${id}`,
    recordFile: `${trackDir}/verification/${id}.json`,
    load(root) {
      const chapters = loadChapters(root);
      if (chapters === null) return `${CHAPTERS_PATH} not found.`;
      if (chapters.data === null) {
        return `${CHAPTERS_PATH} breaks its schema; run npm run validate first.`;
      }
      const chapter = chapters.data.chapters.find((c) => c.id === id);
      if (chapter === undefined) return `chapter “${id}” is not in ${CHAPTERS_PATH}.`;
      if (chapter.end === undefined) return `chapter “${id}” has no wrap-up (end block) to verify.`;
      if (chapter.author === undefined) {
        return `chapter “${id}” names no author, so a verifier cannot be told apart from it. Add an author to the chapter.`;
      }
      return {
        author: chapter.author,
        status: "wrap-up",
        contentSha256: chapterSha256(chapter),
        claims: chapterClaims(chapter),
      };
    },
  };
}

const readShape = contentReadClaimSchema.shape;
/** One verdict as the verifier writes it; `passage` is the fetched source text, hashed only. */
const readVerdictSchema = z.strictObject({
  claimId: readShape.claimId,
  sourceId: readShape.sourceId,
  url: readShape.url,
  // How it was read comes from --manual-check, never from the verdicts file.
  read: z.undefined().optional(),
  fetchedAt: readShape.fetchedAt,
  passage: z.string().min(1),
  excerpt: readShape.excerpt,
  excerptId: readShape.excerptId,
  verdict: z.enum(VERIFICATION_VERDICTS),
});
/**
 * A claim the verifier could not read (a 403, a crawler challenge, terms that forbid robots and no
 * person to read it): no fetch time, passage or excerpt. It is recorded as `read: "not-read"` with
 * the verdict `unsupported`, so the validator keeps the file from shipping until a person checks it.
 */
const notReadVerdictSchema = z.strictObject({
  claimId: contentNotReadClaimSchema.shape.claimId,
  sourceId: contentNotReadClaimSchema.shape.sourceId,
  url: contentNotReadClaimSchema.shape.url,
  read: z.literal("not-read"),
});
const verdictSchema = z.discriminatedUnion("read", [readVerdictSchema, notReadVerdictSchema]);
const verdictsSchema = z.array(verdictSchema).max(400);
type Verdict = z.infer<typeof verdictSchema>;
type ReadVerdict = z.infer<typeof readVerdictSchema>;

function isReadVerdict(v: Verdict): v is ReadVerdict {
  return v.read !== "not-read";
}

interface Args {
  mode: "worksheet" | "record";
  kind: string;
  root: string;
  verdicts?: string;
  verifier?: string;
  model?: string;
  /** Source ids the verifier read by hand because their registry terms forbid automated access. */
  manualCheck: readonly string[];
}

const FLAGS = new Set([
  "--worksheet",
  "--record",
  "--verdicts",
  "--verifier",
  "--model",
  "--manual-check",
  "--root",
]);

function parseArgs(argv: string[]): Args | null {
  const values = new Map<string, string>();
  for (let i = 0; i < argv.length; i += 2) {
    const flag = argv[i] as string;
    const value = argv[i + 1];
    if (!FLAGS.has(flag) || values.has(flag) || value === undefined || value.startsWith("--")) {
      return null;
    }
    values.set(flag, value);
  }
  const worksheet = values.get("--worksheet");
  const recordKind = values.get("--record");
  const root = values.get("--root") ?? ".";
  if ((worksheet === undefined) === (recordKind === undefined)) return null;
  if (worksheet !== undefined) {
    if (values.size !== (values.has("--root") ? 2 : 1)) return null;
    return { mode: "worksheet", kind: worksheet, root, manualCheck: [] };
  }
  const verdicts = values.get("--verdicts");
  const verifier = values.get("--verifier");
  const model = values.get("--model");
  if (verdicts === undefined || verifier === undefined || model === undefined) return null;
  const manualCheck = (values.get("--manual-check") ?? "")
    .split(",")
    .map((id) => id.trim())
    .filter((id) => id !== "");
  return {
    mode: "record",
    kind: recordKind as string,
    root,
    verdicts,
    verifier,
    model,
    manualCheck,
  };
}

function sourceInfo(id: string, ctx: RuleContext) {
  const entry = resolveSource(id, ctx);
  if (!entry) {
    return { id, url: null, derivative: null, automatedAccess: null, excerptIds: [] as string[] };
  }
  const licence = entry.license as
    | { derivative?: { value?: unknown }; automated_access?: { value?: unknown } }
    | undefined;
  const derivative = licence?.derivative?.value;
  const automatedAccess = licence?.automated_access?.value;
  const excerpts = Array.isArray(entry.excerpts) ? entry.excerpts : [];
  return {
    id: entry.id,
    url: entry.url,
    derivative: typeof derivative === "string" ? derivative : null,
    // "no" means the source's terms forbid robots and scrapers: the verifier reads it by hand.
    automatedAccess: typeof automatedAccess === "string" ? automatedAccess : null,
    excerptIds: excerpts
      .map((e) => (e as { id?: unknown } | null)?.id)
      .filter((x): x is string => typeof x === "string"),
  };
}

function worksheet(root: string, ctx: RuleContext, kind: string, loaded: Loaded, file: string) {
  const claims = loaded.claims.map((c) => ({
    claimId: c.claimId,
    text: c.text,
    sourceIds: c.sourceIds,
    sources: c.sourceIds.map((id) => sourceInfo(id, ctx)),
  }));
  const sheet = {
    kind,
    file,
    status: loaded.status,
    author: loaded.author,
    contentSha256: loaded.contentSha256,
    opusRequired: true,
    claims,
    verdictsTemplate: claims.map((c) => ({
      claimId: c.claimId,
      sourceId: c.sources[0]?.id ?? "",
      url: c.sources[0]?.url ?? "",
      fetchedAt: "",
      passage: "",
      excerpt: "",
      verdict: "",
    })),
  };
  // A mission kind is `watch-gym/<id>`: its worksheet sits in a watch-gym folder.
  const out = join(root, ...WORKSHEET_DIR.split("/"), ...`${kind}.worksheet.json`.split("/"));
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, `${JSON.stringify(sheet, null, 2)}\n`, "utf8");
  console.log(
    `verify-content: worksheet for “${kind}” (${claims.length} claims) written to ${WORKSHEET_DIR}/${kind}.worksheet.json.`,
  );
  return 0;
}

function readVerdicts(file: string): Verdict[] | string {
  let raw: unknown;
  try {
    raw = JSON.parse(readFileSync(file, "utf8"));
  } catch {
    return `verify-content: cannot read the verdicts file ${file} as JSON.`;
  }
  const parsed = verdictsSchema.safeParse(raw);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    return `verify-content: the verdicts file breaks its shape at ${first?.path.join(".") || "(root)"}: ${first?.message ?? "invalid"}.`;
  }
  return parsed.data;
}

/** Every reason the record must not be written; empty when it may. */
function refusals(
  ctx: RuleContext,
  kind: string,
  loaded: Loaded,
  verdicts: readonly Verdict[],
  verifier: string,
  model: string,
  manualCheck: readonly string[] = [],
): string[] {
  const out: string[] = [];
  if (sameActor(verifier, loaded.author)) {
    out.push(
      `Verifier “${verifier}” is the author of the ${kind} file. A different agent must verify it.`,
    );
  }
  if (!OPUS.test(model)) {
    out.push(
      `The ${kind} file holds hard facts, so the verifier model must be Opus, not “${model}”.`,
    );
  }
  const ids = loaded.claims.map((c) => c.claimId);
  const seen = new Set<string>();
  for (const v of verdicts) {
    if (seen.has(v.claimId)) out.push(`Claim “${v.claimId}” appears twice in the verdicts.`);
    seen.add(v.claimId);
  }
  for (const id of ids) if (!seen.has(id)) out.push(`Claim “${id}” has no verdict.`);
  for (const id of seen)
    if (!ids.includes(id)) out.push(`Claim “${id}” is not in the ${kind} file.`);

  const byId = new Map(loaded.claims.map((c) => [c.claimId, c]));
  for (const v of verdicts) {
    const claim = byId.get(v.claimId);
    if (claim) {
      const binding = isReadVerdict(v) ? v : { ...v, verdict: "unsupported" };
      for (const problem of bindingProblems(asLessonClaim(claim), binding, ctx)) {
        out.push(`The verdict ${problem}.`);
      }
    }
    if (isReadVerdict(v) && v.verdict === "contested") {
      out.push(
        `Claim “${v.claimId}” is marked contested; a ${kind} answer must be settled. Fix the item, then verify again.`,
      );
    }
  }
  for (const id of manualCheck) {
    // The flag is persisted as read: "manual-check", so it must name a source a read verdict cites.
    if (!verdicts.some((v) => isReadVerdict(v) && v.sourceId === id)) {
      out.push(
        `--manual-check names “${id}”, but no read verdict cites it. Name only sources a person read by hand.`,
      );
    }
  }
  for (const v of verdicts) {
    if (!resolveSource(v.sourceId, ctx)) {
      out.push(
        `Source “${v.sourceId}” of claim “${v.claimId}” is not in research/SOURCE_REGISTRY.json.`,
      );
      continue;
    }
    if (!isReadVerdict(v)) {
      if (manualCheck.includes(v.sourceId)) {
        out.push(
          `Claim “${v.claimId}” is marked not-read, but --manual-check says a person read “${v.sourceId}”. Record the verdict, or drop the flag.`,
        );
      }
      continue;
    }
    if (sourceInfo(v.sourceId, ctx).automatedAccess === "no" && !manualCheck.includes(v.sourceId)) {
      out.push(
        `Source “${v.sourceId}” (claim “${v.claimId}”) forbids automated access in its terms. Read it by hand in a browser, then pass --manual-check ${v.sourceId}.`,
      );
    }
    const hash = excerptSha256(v.passage);
    out.push(...excerptProblems({ ...v, excerptSha256: hash }, ctx));
    if (!quoteAllowed(v.sourceId, ctx) && copiesPassage(v.excerpt, v.passage)) {
      out.push(
        `The excerpt for “${v.claimId}” copies a run of the passage word for word, and the licence of “${v.sourceId}” does not allow quoting it. Paraphrase it.`,
      );
    }
    if (v.excerptId !== undefined && registryExcerptSha(v.sourceId, v.excerptId, ctx) !== hash) {
      out.push(
        `The passage for “${v.claimId}” does not hash to registry excerpt “${v.excerptId}”. Fetch the same passage or drop excerptId.`,
      );
    }
  }
  return out;
}

function record(
  ctx: RuleContext,
  root: string,
  extractor: Extractor,
  loaded: Loaded,
  args: Args,
): number {
  const verdicts = readVerdicts(resolve(args.verdicts as string));
  if (typeof verdicts === "string") {
    console.error(verdicts);
    return 2;
  }
  const verifier = (args.verifier as string).trim();
  const model = (args.model as string).trim();
  const problems = refusals(ctx, args.kind, loaded, verdicts, verifier, model, args.manualCheck);
  if (problems.length > 0) {
    for (const p of problems) console.error(`verify-content: refused: ${p}`);
    return 1;
  }

  const order = loaded.claims.map((c) => c.claimId);
  const claims = [...verdicts]
    .sort((a, b) => order.indexOf(a.claimId) - order.indexOf(b.claimId))
    .map((v): ContentVerificationClaim => {
      if (!isReadVerdict(v)) {
        return {
          claimId: v.claimId,
          sourceId: v.sourceId,
          url: v.url,
          read: "not-read",
          verdict: "unsupported",
        };
      }
      return {
        claimId: v.claimId,
        sourceId: v.sourceId,
        url: v.url,
        // --manual-check is kept in the record, so a reader can tell a hand check from a fetch (ADR 0017).
        read: args.manualCheck.includes(v.sourceId) ? "manual-check" : "automated-fetch",
        fetchedAt: v.fetchedAt,
        excerptSha256: excerptSha256(v.passage),
        excerpt: v.excerpt,
        verdict: v.verdict,
        ...(v.excerptId !== undefined ? { excerptId: v.excerptId } : {}),
      };
    });
  const parsed = contentVerificationSchema.safeParse({
    file: extractor.file,
    contentSha256: loaded.contentSha256,
    author: loaded.author,
    verifier,
    verifierModel: model,
    verifiedAt: new Date().toISOString().replace(/\.\d+Z$/, "Z"),
    claims,
  });
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    console.error(
      `verify-content: refused: the record breaks its schema at ${first?.path.join(".") || "(root)"}: ${first?.message ?? "invalid"}.`,
    );
    return 1;
  }
  const rec = parsed.data;
  mkdirSync(dirname(join(root, ...extractor.recordFile.split("/"))), { recursive: true });
  writeFileSync(
    join(root, ...extractor.recordFile.split("/")),
    `${JSON.stringify(rec, null, 2)}\n`,
    "utf8",
  );
  const unsupported = claims.filter((c) => c.verdict === "unsupported").length;
  const notRead = claims.filter((c) => c.read === "not-read").length;
  console.log(
    `verify-content: ${extractor.recordFile} written (${claims.length} claims, ${unsupported} unsupported, ${notRead} not read and needing a manual check). Run npm run validate next.`,
  );
  return 0;
}

export function main(argv: string[]): number {
  const args = parseArgs(argv);
  if (args === null) {
    console.error(USAGE);
    return 2;
  }
  const extractor = Object.hasOwn(EXTRACTORS, args.kind)
    ? EXTRACTORS[args.kind as ContentKind]
    : (missionExtractor(args.kind) ?? chapterExtractor(args.kind) ?? undefined);
  if (extractor === undefined) {
    console.error(`verify-content: unknown content file “${args.kind}”.\n${USAGE}`);
    return 2;
  }
  const root = resolve(args.root);
  const loaded = extractor.load(root);
  if (typeof loaded === "string") {
    console.error(`verify-content: ${loaded}`);
    return 2;
  }
  const ctx = loadSharedInputs(root);
  return args.mode === "worksheet"
    ? worksheet(root, ctx, args.kind, loaded, extractor.file)
    : record(ctx, root, extractor, loaded, args);
}

if (import.meta.main) process.exit(main(process.argv.slice(2)));
