// Verifier helper (QA-01, 05-CONTEXT "Who verifies in this run?"): the separate verifier sub-agent
// uses it to read a lesson's claims and to write the lesson's verification.json.
//   node scripts/content/verify-lesson.ts --worksheet <lessonId> [--root <dir>]
//     Writes test-results/verify/<lessonId>.worksheet.json: every claim (id, component, step,
//     text, sources with registry url, licence and excerpt ids), the current contentSha256 and a
//     verdicts template.
//   node scripts/content/verify-lesson.ts --record <lessonId> --verdicts <file> --verifier <id>
//       --model <model> [--manual-check <sourceId>[,<sourceId>...]] [--root <dir>]
//     Reads the verdicts file (kept under test-results/, never committed):
//     [{ claimId, sourceId, dataRef?, url, fetchedAt, passage, excerpt, excerptId?, verdict }
//      | { claimId, sourceId, dataRef?, url, read: "not-read" }]
//     and writes <lesson>/verification.json with computed hashes. The passage is hashed with
//     excerptSha256 and never stored. A claim on a source named in --manual-check is recorded as
//     `read: "manual-check"` (a person read it in a browser; ADR 0017). A `not-read` entry (a 403,
//     a crawler challenge, nobody to read it by hand) is recorded as `read: "not-read"` with the
//     verdict `unsupported` and no fetch time, so the validator keeps the lesson from shipping.
//     Refuses (exit 1) when the verifier is the lesson author,
//     the claim set differs, a rule or stat lesson is not verified by Opus, an excerpt is too long
//     or quotes a source whose licence forbids it, an excerptId hash differs from the registry, a
//     source whose registry terms say automated_access "no" is not named in --manual-check,
//     --manual-check names a source no read verdict cites, or a not-read entry cites a source that
//     --manual-check says a person read (the same refusals as verify-content.ts).
// Writes only test-results/verify/ and the lesson's verification.json.
// Exit 0 ok, 1 refused, 2 bad arguments. Erasable TypeScript only.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { z } from "zod";
import {
  VERIFICATION_VERDICTS,
  type VerificationRecord,
  type VerificationRecordClaim,
  verificationClaimSchema,
  verificationNotReadClaimSchema,
  verificationSchema,
} from "../../src/schemas/lesson.ts";
import { extractClaims } from "../lib/content/claims.ts";
import { discoverLessonDirs, loadContext, VERIFICATION_FILE } from "../lib/content/context.ts";
import { contentSha256 } from "../lib/content/hash.ts";
import { resolveSource } from "../lib/content/rules/claims.ts";
import type { LessonInput, RuleContext } from "../lib/content/rules/index.ts";
import {
  automatedAccess,
  bindingProblems,
  excerptProblems,
  needsOpus,
  OPUS,
  registryExcerptSha,
  sameActor,
} from "../lib/content/rules/shippable.ts";
import { excerptSha256 } from "../research/lib/excerpt-hash.ts";

const USAGE = [
  "usage: node scripts/content/verify-lesson.ts --worksheet <lessonId> [--root <dir>]",
  "       node scripts/content/verify-lesson.ts --record <lessonId> --verdicts <file> --verifier <id> --model <model> [--manual-check <sourceId>[,<sourceId>...]] [--root <dir>]",
].join("\n");

export const WORKSHEET_DIR = "test-results/verify";

/** One verdict as the verifier writes it; `passage` is the fetched source text, hashed only. */
const readVerdictSchema = z.strictObject({
  claimId: verificationClaimSchema.shape.claimId,
  sourceId: verificationClaimSchema.shape.sourceId,
  dataRef: verificationClaimSchema.shape.dataRef,
  url: verificationClaimSchema.shape.url,
  // How it was read comes from --manual-check, never from the verdicts file.
  read: z.undefined().optional(),
  fetchedAt: verificationClaimSchema.shape.fetchedAt,
  passage: z.string().min(1),
  excerpt: verificationClaimSchema.shape.excerpt,
  excerptId: verificationClaimSchema.shape.excerptId,
  verdict: z.enum(VERIFICATION_VERDICTS),
});
/**
 * A claim the verifier could not read (a 403, a crawler challenge, no person to read it by hand): no
 * fetch time, passage or excerpt. It is recorded as `read: "not-read"` with the verdict
 * `unsupported`, so the validator keeps the lesson from shipping until a person checks it.
 */
const notReadVerdictSchema = z.strictObject({
  claimId: verificationNotReadClaimSchema.shape.claimId,
  sourceId: verificationNotReadClaimSchema.shape.sourceId,
  dataRef: verificationNotReadClaimSchema.shape.dataRef,
  url: verificationNotReadClaimSchema.shape.url,
  read: z.literal("not-read"),
});
const verdictSchema = z.discriminatedUnion("read", [readVerdictSchema, notReadVerdictSchema]);
const verdictsSchema = z.array(verdictSchema).max(200);
type Verdict = z.infer<typeof verdictSchema>;
type ReadVerdict = z.infer<typeof readVerdictSchema>;

function isReadVerdict(v: Verdict): v is ReadVerdict {
  return v.read !== "not-read";
}

interface Args {
  mode: "worksheet" | "record";
  lessonId: string;
  root: string;
  verdicts?: string;
  verifier?: string;
  model?: string;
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
  const recordId = values.get("--record");
  const root = values.get("--root") ?? ".";
  if ((worksheet === undefined) === (recordId === undefined)) return null;
  if (worksheet !== undefined) {
    if (values.size !== (values.has("--root") ? 2 : 1)) return null;
    return { mode: "worksheet", lessonId: worksheet, root, manualCheck: [] };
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
    lessonId: recordId as string,
    root,
    verdicts,
    verifier,
    model,
    manualCheck,
  };
}

function findLesson(ctx: RuleContext, lessonId: string): LessonInput | undefined {
  return ctx.lessons.find((l) => l.spec?.id === lessonId);
}

function sourceInfo(id: string, ctx: RuleContext) {
  const entry = resolveSource(id, ctx);
  if (!entry) return { id, url: null, derivative: null, excerptIds: [] as string[] };
  const derivative = (entry.license as { derivative?: { value?: unknown } } | undefined)?.derivative
    ?.value;
  const excerpts = Array.isArray(entry.excerpts) ? entry.excerpts : [];
  return {
    id: entry.id,
    url: entry.url,
    derivative: typeof derivative === "string" ? derivative : null,
    excerptIds: excerpts
      .map((e) => (e as { id?: unknown } | null)?.id)
      .filter((x): x is string => typeof x === "string"),
  };
}

function worksheet(root: string, ctx: RuleContext, lesson: LessonInput): number {
  const spec = lesson.spec;
  if (!spec) return 2;
  const claims = extractClaims(lesson.tree).map((c) => ({
    claimId: c.claimId,
    component: c.component,
    stepId: c.stepId,
    line: c.line,
    text: c.text,
    sourceIds: c.sourceIds,
    dataRef: c.dataRef,
    sources: c.sourceIds.map((id) => sourceInfo(id, ctx)),
  }));
  const sheet = {
    lessonId: spec.id,
    lessonVersion: spec.version,
    lessonDir: lesson.dir,
    status: spec.status,
    author: spec.author,
    contentSha256: contentSha256(spec, lesson.mdxText),
    opusRequired: needsOpus(extractClaims(lesson.tree)),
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
  const dir = join(root, ...WORKSHEET_DIR.split("/"));
  mkdirSync(dir, { recursive: true });
  const file = join(dir, `${spec.id}.worksheet.json`);
  writeFileSync(file, `${JSON.stringify(sheet, null, 2)}\n`, "utf8");
  console.log(
    `verify-lesson: worksheet for “${spec.id}” (${claims.length} claims) written to ${WORKSHEET_DIR}/${spec.id}.worksheet.json.`,
  );
  return 0;
}

function readVerdicts(file: string): Verdict[] | string {
  let raw: unknown;
  try {
    raw = JSON.parse(readFileSync(file, "utf8"));
  } catch {
    return `verify-lesson: cannot read the verdicts file ${file} as JSON.`;
  }
  const parsed = verdictsSchema.safeParse(raw);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    return `verify-lesson: the verdicts file breaks its shape at ${first?.path.join(".") || "(root)"}: ${first?.message ?? "invalid"}.`;
  }
  return parsed.data;
}

/** Every reason the record must not be written; empty when it may. */
function refusals(
  ctx: RuleContext,
  lesson: LessonInput,
  verdicts: readonly Verdict[],
  verifier: string,
  model: string,
  manualCheck: readonly string[],
): string[] {
  const spec = lesson.spec as NonNullable<LessonInput["spec"]>;
  const out: string[] = [];
  if (sameActor(verifier, spec.author)) {
    out.push(
      `Verifier “${verifier}” is the author of “${spec.id}”. A different agent must verify it.`,
    );
  }
  const claims = extractClaims(lesson.tree);
  const lessonIds = claims.map((c) => c.claimId);
  const seen = new Set<string>();
  for (const v of verdicts) {
    if (seen.has(v.claimId)) out.push(`Claim “${v.claimId}” appears twice in the verdicts.`);
    seen.add(v.claimId);
  }
  for (const id of lessonIds) if (!seen.has(id)) out.push(`Claim “${id}” has no verdict.`);
  for (const id of seen) {
    if (!lessonIds.includes(id)) out.push(`Claim “${id}” is not in the lesson.`);
  }
  if (needsOpus(claims) && !OPUS.test(model)) {
    out.push(
      `“${spec.id}” has rule or stat claims, so the verifier model must be Opus, not “${model}”.`,
    );
  }
  const byId = new Map(claims.map((c) => [c.claimId, c]));
  for (const v of verdicts) {
    const claim = byId.get(v.claimId);
    if (claim) {
      const binding = isReadVerdict(v) ? v : { ...v, verdict: "unsupported" };
      for (const problem of bindingProblems(claim, binding, ctx)) {
        out.push(`The verdict ${problem}.`);
      }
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
    if (automatedAccess(v.sourceId, ctx) === "no" && !manualCheck.includes(v.sourceId)) {
      out.push(
        `Source “${v.sourceId}” (claim “${v.claimId}”) forbids automated access in its terms. Read it by hand in a browser, then pass --manual-check ${v.sourceId}.`,
      );
    }
    const hash = excerptSha256(v.passage);
    out.push(...excerptProblems({ ...v, excerptSha256: hash }, ctx));
    if (v.excerptId !== undefined && registryExcerptSha(v.sourceId, v.excerptId, ctx) !== hash) {
      out.push(
        `The passage for “${v.claimId}” does not hash to registry excerpt “${v.excerptId}”. Fetch the same passage or drop excerptId.`,
      );
    }
  }
  return out;
}

function record(ctx: RuleContext, root: string, lesson: LessonInput, args: Args): number {
  const spec = lesson.spec;
  if (!spec) return 2;
  const verdicts = readVerdicts(resolve(args.verdicts as string));
  if (typeof verdicts === "string") {
    console.error(verdicts);
    return 2;
  }
  const verifier = (args.verifier as string).trim();
  const model = (args.model as string).trim();
  const problems = refusals(ctx, lesson, verdicts, verifier, model, args.manualCheck);
  if (problems.length > 0) {
    for (const p of problems) console.error(`verify-lesson: refused: ${p}`);
    return 1;
  }

  const order = extractClaims(lesson.tree).map((c) => c.claimId);
  const claims: VerificationRecordClaim[] = [...verdicts]
    .sort((a, b) => order.indexOf(a.claimId) - order.indexOf(b.claimId))
    .map((v): VerificationRecordClaim => {
      if (!isReadVerdict(v)) {
        const notRead: VerificationRecordClaim = {
          claimId: v.claimId,
          sourceId: v.sourceId,
          url: v.url,
          read: "not-read",
          verdict: "unsupported",
        };
        if (v.dataRef !== undefined) notRead.dataRef = v.dataRef;
        return notRead;
      }
      const claim: VerificationRecordClaim = {
        claimId: v.claimId,
        sourceId: v.sourceId,
        url: v.url,
        fetchedAt: v.fetchedAt,
        excerptSha256: excerptSha256(v.passage),
        excerpt: v.excerpt,
        verdict: v.verdict,
      };
      // How the source was read is kept in the record so a hand check is told apart from a fetch (ADR 0017).
      claim.read = args.manualCheck.includes(v.sourceId) ? "manual-check" : "automated-fetch";
      if (v.dataRef !== undefined) claim.dataRef = v.dataRef;
      if (v.excerptId !== undefined) claim.excerptId = v.excerptId;
      return claim;
    });
  const rec: VerificationRecord = verificationSchema.parse({
    lessonId: spec.id,
    lessonVersion: spec.version,
    contentSha256: contentSha256(spec, lesson.mdxText),
    author: spec.author,
    verifier,
    verifierModel: model,
    verifiedAt: new Date().toISOString().replace(/\.\d+Z$/, "Z"),
    claims,
  });
  const rel = `${lesson.dir}/${VERIFICATION_FILE}`;
  writeFileSync(join(root, ...rel.split("/")), `${JSON.stringify(rec, null, 2)}\n`, "utf8");
  const unsupported = claims.filter((c) => c.verdict === "unsupported").length;
  const notRead = claims.filter((c) => c.read === "not-read").length;
  console.log(
    `verify-lesson: ${rel} written (${claims.length} claims, ${unsupported} unsupported, ${notRead} not read and needing a manual check). Run npm run validate next.`,
  );
  return 0;
}

export function main(argv: string[]): number {
  const args = parseArgs(argv);
  if (args === null) {
    console.error(USAGE);
    return 2;
  }
  const root = resolve(args.root);
  if (discoverLessonDirs(root).length === 0) {
    console.error(`verify-lesson: no lessons under ${args.root}.`);
    return 2;
  }
  const ctx = loadContext(root);
  const lesson = findLesson(ctx, args.lessonId);
  if (!lesson) {
    console.error(`verify-lesson: lesson “${args.lessonId}” not found under content/.`);
    return 2;
  }
  if (lesson.parseError) {
    console.error(`verify-lesson: ${lesson.mdxPath} does not parse; run npm run validate first.`);
    return 2;
  }
  return args.mode === "worksheet" ? worksheet(root, ctx, lesson) : record(ctx, root, lesson, args);
}

if (import.meta.main) process.exit(main(process.argv.slice(2)));
