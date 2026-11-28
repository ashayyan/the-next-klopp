// The shippable gate (QA-01, QA-04, 05-CONTEXT "Shippable gate location?", "Verification record
// format?"): a lesson marked shippable or shipped needs a verification.json written by someone
// other than its author, for the content as it is now (contentSha256), covering exactly the
// lesson's claims (extractClaims), every claim supported, Opus as verifier when a <Rule> or <Stat>
// is present, every excerptId matching the registry excerpt hash, and non-empty roles and
// competencies. Every failing case is reported, in the order of UI-SPEC "Terminal copy".
// `excerpt-length` (T-05-13) runs on any lesson with a record: an excerpt is a paraphrase of at
// most 25 words, and the source passage word for word only when the registry licence allows
// derivatives (`yes` or `conditional`).
// Pure: the record and the registry come from the context. Erasable TypeScript only.
import type { VerificationRecord } from "../../../../src/schemas/lesson.ts";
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
export const OPUS = /opus/i;

export const EXCERPT_WORD_LIMIT = 25;

/** Licence values under which a short verbatim quote may be stored (05-RESEARCH Pattern 7). */
const QUOTABLE: ReadonlySet<string> = new Set(["yes", "conditional"]);

export const sameActor = (a: string, b: string) =>
  a.trim().toLowerCase() === b.trim().toLowerCase();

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

/** True when the lesson has a <Rule> or <Stat> claim. */
export function needsOpus(claims: readonly Claim[]): boolean {
  return claims.some((c) => OPUS_COMPONENTS.has(c.component));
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

  if (spec.roles.length === 0 || spec.competencies.length === 0) {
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
    if (claim.excerptId === undefined) continue;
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

/** The excerpt problems of one record claim, as messages (shared with the verifier helper). */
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

function excerptLength(lesson: LessonInput, ctx: RuleContext): Issue[] {
  const found = ctx.verification.get(lesson.dir) ?? null;
  if (found?.record == null) return [];
  const issues: Issue[] = [];
  for (const claim of found.record.claims) {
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
