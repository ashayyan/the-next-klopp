// The shippable gate (QA-01, QA-04, 05-CONTEXT "Shippable gate location?", "Verification record
// format?"): a lesson marked shippable or shipped needs a verification.json written by someone
// other than its author, for the content as it is now (contentSha256), covering exactly the
// lesson's claims (extractClaims), each bound to the claim's own source, URL or data ref (WR-04),
// every claim supported, Opus as verifier when a <Rule> or <Stat>
// is present, every excerptId matching the registry excerpt hash, and non-empty roles and
// competencies. Every failing case is reported, in the order of UI-SPEC "Terminal copy".
// `excerpt-length` (T-05-13) runs on any lesson with a record: an excerpt is a paraphrase of at
// most 25 words, and the source passage word for word only when the registry licence allows
// derivatives (`yes` or `conditional`).
// Pure: the record and the registry come from the context. Erasable TypeScript only.
import {
  type ContentVerificationClaim,
  isNotRead,
} from "../../../../src/schemas/contentVerification.ts";
import { isLessonClaimNotRead, type VerificationRecord } from "../../../../src/schemas/lesson.ts";
import { excerptSha256 } from "../../../research/lib/excerpt-hash.ts";
import { countWords } from "../../words.ts";
import type { Claim } from "../claims.ts";
import { contentSha256 } from "../hash.ts";
import { lessonClaims, resolveSource } from "./claims.ts";
import { lineIn } from "./ids.ts";
import type { Issue, LessonInput, RuleContext, RuleEntry } from "./index.ts";

export const GATED_STATUSES: ReadonlySet<string> = new Set(["shippable", "shipped"]);

/** Components whose claims need an Opus verifier: regulations and metrics (Pattern 7). */
const OPUS_COMPONENTS: ReadonlySet<string> = new Set(["Rule", "Stat"]);
/** An Opus model id ("claude-opus-5-5"), anchored so "not-opus" or "opus-imitation" fail (IN-10). */
export const OPUS = /^claude-opus-\d/i;

export const EXCERPT_WORD_LIMIT = 25;

/** Licence values under which a short verbatim quote may be stored (05-RESEARCH Pattern 7). */
const QUOTABLE: ReadonlySet<string> = new Set(["yes", "conditional"]);

/**
 * The agent role of an actor id: the part before the first "/" ("gsd-verifier/05-18" is
 * "gsd-verifier"), lower case, with a trailing "-<n>" copy number dropped ("author-2" is "author").
 */
export function actorRole(id: string): string {
  const role = id.trim().toLowerCase().split("/")[0] ?? "";
  return role.replace(/-\d+$/, "");
}

/**
 * True when two actor ids name the same actor (IN-10): the same id, or the same agent role, so a
 * second run of the authoring agent ("author" and "author-2") cannot verify its own lesson.
 */
export const sameActor = (a: string, b: string) =>
  a.trim().toLowerCase() === b.trim().toLowerCase() || actorRole(a) === actorRole(b);

/** The registry excerpt sha256 a record claim names through `excerptId`, or `undefined`. */
export function registryExcerptSha(
  sourceId: string,
  excerptId: string,
  ctx: RuleContext,
): string | undefined {
  const excerpts = resolveSource(sourceId, ctx)?.excerpts;
  if (!Array.isArray(excerpts)) return undefined;
  const hit = excerpts.find((e) => (e as { id?: unknown } | null)?.id === excerptId) as
    | { sha256?: unknown }
    | undefined;
  return typeof hit?.sha256 === "string" ? hit.sha256 : undefined;
}

/** The fields of a record claim (or a verifier verdict) that bind it to the lesson's claim. */
export interface RecordBinding {
  claimId: string;
  sourceId: string;
  url: string;
  dataRef?: string | undefined;
  verdict: string;
}

/**
 * Why a record claim does not stand for the lesson claim of the same id (WR-04), as phrases that
 * follow "but". A claim citing a registry source must be verified against that source (alias or
 * id), at the registry entry's URL. A data-bound `<Stat>` must be verified against the same data
 * ref, at its `/data/` URL. Only a `<Contested>` side may carry the verdict `contested`.
 */
export function bindingProblems(claim: Claim, rec: RecordBinding, ctx: RuleContext): string[] {
  const problems: string[] = [];
  const canonical = (id: string) => ctx.aliases.aliases[id] ?? id;
  const id = claim.claimId;
  if (claim.dataRef !== null) {
    if (rec.dataRef !== claim.dataRef) {
      problems.push(
        `records data “${rec.dataRef ?? "none"}” for “${id}”, not the lesson's “${claim.dataRef}”`,
      );
    } else if (rec.url !== `/data/${claim.dataRef}`) {
      problems.push(`records URL “${rec.url}” for “${id}”, not /data/${claim.dataRef}`);
    }
  }
  if (claim.sourceIds.length > 0) {
    const cited = claim.sourceIds.map(canonical);
    if (!cited.includes(canonical(rec.sourceId))) {
      problems.push(
        `records source “${rec.sourceId}” for “${id}”, which cites “${claim.sourceIds.join("”, “")}”`,
      );
    } else if (claim.dataRef === null) {
      const url = resolveSource(rec.sourceId, ctx)?.url;
      if (typeof url === "string" && rec.url !== url) {
        problems.push(
          `records URL “${rec.url}” for “${id}”, not the registry URL of “${rec.sourceId}”`,
        );
      }
    }
  }
  if (rec.verdict === "contested" && claim.component !== "Contested") {
    problems.push(`records “${id}” as contested though it is not a <Contested> side`);
  }
  return problems;
}

/** True when the lesson has a <Rule> or <Stat> claim. */
export function needsOpus(claims: readonly Claim[]): boolean {
  return claims.some((c) => OPUS_COMPONENTS.has(c.component));
}

/** The one track whose concepts may be app-meta: the app tour and Start Here. */
const APP_META_TRACK = "t00-start-here";

/**
 * True unless the lesson is app-meta: every one of its concepts is in the concept map, in the Start
 * Here track, with an empty roles list and an empty competencies list (the app tour, 07-RESEARCH
 * Pitfall 5). The track test keeps an unfinished football entry, with no tags yet, from passing as
 * app-meta (WR-C-07). A football
 * concept, a concept the map does not list, or one app-meta concept next to a football one keeps
 * the roles check, so a lesson never passes the gate on tags it did not need.
 */
export function needsRoles(concepts: readonly string[], ctx: RuleContext): boolean {
  const map = new Map(ctx.conceptMap.concepts.map((c) => [c.id, c]));
  return !concepts.every((id) => {
    const concept = map.get(id);
    // A map entry without the two lists is not proven app-meta, so it keeps the check.
    return (
      concept !== undefined &&
      concept.track === APP_META_TRACK &&
      Array.isArray(concept.roles) &&
      concept.roles.length === 0 &&
      Array.isArray(concept.competencies) &&
      concept.competencies.length === 0
    );
  });
}

function shippable(lesson: LessonInput, ctx: RuleContext): Issue[] {
  const spec = lesson.spec;
  if (!spec || !GATED_STATUSES.has(spec.status)) return [];
  const issues: Issue[] = [];
  const statusLine = lineIn(lesson.specText, "status");
  const gate = (file: string, line: number, problem: string, fix: string) =>
    issues.push({
      file,
      line,
      ruleId: "shippable",
      message: `Lesson “${spec.id}” is marked ${spec.status} but ${problem}. ${fix}, then validate again.`,
    });

  const found = ctx.verification.get(lesson.dir) ?? null;
  if (found === null) {
    gate(lesson.specPath, statusLine, "has no verification.json", "Run the verifier sub-agent");
  } else if (found.record === null) {
    gate(
      found.file,
      1,
      "its verification.json is not a valid record",
      "Run the verifier sub-agent",
    );
  } else {
    checkRecord(lesson, ctx, found.file, found.text, found.record, statusLine, gate);
  }

  if (
    needsRoles(spec.concepts, ctx) &&
    (spec.roles.length === 0 || spec.competencies.length === 0)
  ) {
    const line = lineIn(lesson.specText, spec.roles.length === 0 ? "roles" : "competencies");
    gate(lesson.specPath, line, "has no roles or competencies", "Add roles and competencies");
  }
  return issues;
}

function checkRecord(
  lesson: LessonInput,
  ctx: RuleContext,
  file: string,
  text: string,
  record: VerificationRecord,
  statusLine: number,
  gate: (file: string, line: number, problem: string, fix: string) => void,
): void {
  const spec = lesson.spec;
  if (!spec) return;
  const at = (claimId: string) => lineIn(text, claimId);

  if (sameActor(record.verifier, spec.author) || sameActor(record.verifier, record.author)) {
    gate(
      file,
      lineIn(text, "verifier"),
      "was verified by its own author",
      "Run the verifier sub-agent",
    );
  }
  if (record.contentSha256 !== contentSha256(spec, lesson.mdxText)) {
    gate(lesson.specPath, statusLine, "changed after it was verified", "Re-verify");
  }
  for (const claim of record.claims) {
    if (claim.verdict !== "unsupported") continue;
    gate(file, at(claim.claimId), `has an unsupported claim “${claim.claimId}”`, "Fix the claim");
  }

  const claims = lessonClaims(lesson);
  const recorded = new Set(record.claims.map((c) => c.claimId));
  const current = new Set(claims.map((c) => c.claimId));
  for (const claim of claims) {
    if (recorded.has(claim.claimId)) continue;
    gate(
      lesson.mdxPath,
      claim.line,
      `has an unverified claim “${claim.claimId}”`,
      "Run the verifier sub-agent",
    );
  }
  const byId = new Map(claims.map((c) => [c.claimId, c]));
  for (const rec of record.claims) {
    const claim = byId.get(rec.claimId);
    if (!claim) continue;
    for (const problem of bindingProblems(claim, rec, ctx)) {
      gate(file, at(rec.claimId), problem, "Re-verify");
    }
  }
  for (const claim of record.claims) {
    if (current.has(claim.claimId)) continue;
    gate(
      file,
      at(claim.claimId),
      `has a stale claim “${claim.claimId}” in verification.json`,
      "Re-verify",
    );
  }

  if (needsOpus(claims) && !OPUS.test(record.verifierModel)) {
    gate(
      file,
      lineIn(text, "verifierModel"),
      "has rule or stat claims but was not verified by Opus",
      "Re-verify with Opus",
    );
  }
  for (const claim of record.claims) {
    if (isLessonClaimNotRead(claim) || claim.excerptId === undefined) continue;
    if (registryExcerptSha(claim.sourceId, claim.excerptId, ctx) === claim.excerptSha256) continue;
    gate(
      file,
      at(claim.claimId),
      `has an excerpt for “${claim.claimId}” that does not match registry excerpt “${claim.excerptId}”`,
      "Re-verify",
    );
  }
}

/** True when the registry licence of the source allows storing a short verbatim quote. */
export function quoteAllowed(sourceId: string, ctx: RuleContext): boolean {
  const license = resolveSource(sourceId, ctx)?.license as
    | { derivative?: { value?: unknown } }
    | undefined;
  const value = license?.derivative?.value;
  return typeof value === "string" && QUOTABLE.has(value);
}

/** The words of a text, lower case and without punctuation, for comparing a paraphrase with a passage. */
function plainWords(text: string): string[] {
  return text
    .normalize("NFC")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter((w) => w !== "");
}

/** Words in a row that make a copy rather than a coincidence. */
export const VERBATIM_RUN = 8;

/**
 * True when `excerpt` holds a run of `run` words that also appears, in the same order, in `passage`
 * (WR-C-04). The passage is only known when a record is written, so only the verifier helper can call
 * this; the validator sees the hash of the passage and can only tell when the excerpt IS the passage.
 */
export function copiesPassage(
  excerpt: string,
  passage: string,
  run: number = VERBATIM_RUN,
): boolean {
  const e = plainWords(excerpt);
  const p = ` ${plainWords(passage).join(" ")} `;
  if (e.length === 0) return false;
  const size = Math.min(run, e.length);
  for (let i = 0; i + size <= e.length; i += 1) {
    if (p.includes(` ${e.slice(i, i + size).join(" ")} `)) return true;
  }
  return false;
}

/**
 * The excerpt problems of one record claim, as messages (shared with the verifier helper). The quote
 * check here sees only the hash of the passage, so it catches an excerpt that is the whole passage.
 * A quote lifted from a longer passage is caught when the record is written (`copiesPassage`).
 */
export function excerptProblems(
  claim: { claimId: string; sourceId: string; excerpt: string; excerptSha256: string },
  ctx: RuleContext,
): string[] {
  const problems: string[] = [];
  const n = countWords(claim.excerpt);
  if (n > EXCERPT_WORD_LIMIT) {
    problems.push(
      `The excerpt for “${claim.claimId}” has ${n} words; the limit is ${EXCERPT_WORD_LIMIT}. Shorten the paraphrase in verification.json.`,
    );
  }
  if (excerptSha256(claim.excerpt) === claim.excerptSha256 && !quoteAllowed(claim.sourceId, ctx)) {
    problems.push(
      `The excerpt for “${claim.claimId}” is the source passage word for word, and the licence of “${claim.sourceId}” does not allow quoting it. Paraphrase it in verification.json.`,
    );
  }
  return problems;
}

/** How far past "now" a record time may be: clocks differ a little between machines. */
const CLOCK_SKEW_MS = 5 * 60_000;

/**
 * The time problems of a content record (WR-C-02): a source fetched after the verification was written,
 * and a verification dated in the future. These cheap checks do not authenticate a record; they stop
 * the careless forgery (docs/decisions/0017). `fetchedAt` and `verifiedAt` are schema-valid instants.
 */
export function recordTimeProblems(
  record: {
    verifiedAt: string;
    claims: readonly { claimId: string; fetchedAt?: string | undefined }[];
  },
  now: number = Date.now(),
): { claimId: string | null; message: string }[] {
  const out: { claimId: string | null; message: string }[] = [];
  const verified = Date.parse(record.verifiedAt);
  if (verified > now + CLOCK_SKEW_MS) {
    out.push({ claimId: null, message: "verification.json is dated in the future" });
  }
  for (const claim of record.claims) {
    // A claim nobody has read has no fetch time to compare.
    if (claim.fetchedAt === undefined) continue;
    if (Date.parse(claim.fetchedAt) > verified) {
      out.push({
        claimId: claim.claimId,
        message: `verification.json says “${claim.claimId}” was fetched after the verification was written`,
      });
    }
  }
  return out;
}

/** The registry `automated_access` value of a source, or null when the source or field is absent. */
export function automatedAccess(sourceId: string, ctx: RuleContext): string | null {
  const license = resolveSource(sourceId, ctx)?.license as
    | { automated_access?: { value?: unknown } }
    | undefined;
  const value = license?.automated_access?.value;
  return typeof value === "string" ? value : null;
}

/**
 * Why a content record claim was not read the way its source allows, as a noun phrase that follows
 * "has" or "have" (07 review follow-up to WR-C-01; docs/decisions/0017), or null when it was:
 * - `read: "not-read"`: nobody read the source, so the claim needs a manual check;
 * - a source whose registry terms say `automated_access: no` must be read by a person
 *   (`read: "manual-check"`). A claim without `read` is an automated fetch, so an older record that
 *   cites such a source without saying a person read it fails here.
 */
export function contentReadProblem(
  claim: ContentVerificationClaim,
  ctx: RuleContext,
): string | null {
  if (isNotRead(claim)) {
    return `a claim “${claim.claimId}” that no verifier has read; a person must check “${claim.sourceId}” by hand`;
  }
  if (automatedAccess(claim.sourceId, ctx) === "no" && claim.read !== "manual-check") {
    return `a claim “${claim.claimId}” recorded as an automated fetch of “${claim.sourceId}”, whose terms forbid automated access; a person must read it in a browser and the verifier must record it with --manual-check`;
  }
  return null;
}

function excerptLength(lesson: LessonInput, ctx: RuleContext): Issue[] {
  const found = ctx.verification.get(lesson.dir) ?? null;
  if (found?.record == null) return [];
  const issues: Issue[] = [];
  for (const claim of found.record.claims) {
    if (isLessonClaimNotRead(claim)) continue;
    for (const message of excerptProblems(claim, ctx)) {
      issues.push({
        file: found.file,
        line: lineIn(found.text, claim.claimId),
        ruleId: "excerpt-length",
        message,
      });
    }
  }
  return issues;
}

export const shippableRules: readonly RuleEntry[] = [
  { id: "shippable", run: shippable },
  { id: "excerpt-length", run: excerptLength },
];
