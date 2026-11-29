// Verifier helper (QA-01, 05-CONTEXT "Who verifies in this run?"): the separate verifier sub-agent
// uses it to read a lesson's claims and to write the lesson's verification.json.
//   node scripts/content/verify-lesson.ts --worksheet <lessonId> [--root <dir>]
//     Writes test-results/verify/<lessonId>.worksheet.json: every claim (id, component, step,
//     text, sources with registry url, licence and excerpt ids), the current contentSha256 and a
//     verdicts template.
//   node scripts/content/verify-lesson.ts --record <lessonId> --verdicts <file> --verifier <id>
//       --model <model> [--root <dir>]
//     Reads the verdicts file (kept under test-results/, never committed):
//     [{ claimId, sourceId, dataRef?, url, fetchedAt, passage, excerpt, excerptId?, verdict }]
//     and writes <lesson>/verification.json with computed hashes. The passage is hashed with
//     excerptSha256 and never stored. Refuses (exit 1) when the verifier is the lesson author,
//     the claim set differs, a rule or stat lesson is not verified by Opus, an excerpt is too long
//     or quotes a source whose licence forbids it, or an excerptId hash differs from the registry.
// Writes only test-results/verify/ and the lesson's verification.json.
// Exit 0 ok, 1 refused, 2 bad arguments. Erasable TypeScript only.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { z } from "zod";
import {
  VERIFICATION_VERDICTS,
  type VerificationClaim,
  type VerificationRecord,
  verificationClaimSchema,
  verificationSchema,
} from "../../src/schemas/lesson.ts";
import { extractClaims } from "../lib/content/claims.ts";
import { discoverLessonDirs, loadContext, VERIFICATION_FILE } from "../lib/content/context.ts";
import { contentSha256 } from "../lib/content/hash.ts";
import { resolveSource } from "../lib/content/rules/claims.ts";
import type { LessonInput, RuleContext } from "../lib/content/rules/index.ts";
import {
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
  "       node scripts/content/verify-lesson.ts --record <lessonId> --verdicts <file> --verifier <id> --model <model> [--root <dir>]",
].join("\n");

export const WORKSHEET_DIR = "test-results/verify";

/** One verdict as the verifier writes it; `passage` is the fetched source text, hashed only. */
const verdictSchema = z.strictObject({
  claimId: verificationClaimSchema.shape.claimId,
  sourceId: verificationClaimSchema.shape.sourceId,
  dataRef: verificationClaimSchema.shape.dataRef,
  url: verificationClaimSchema.shape.url,
  fetchedAt: verificationClaimSchema.shape.fetchedAt,
  passage: z.string().min(1),
  excerpt: verificationClaimSchema.shape.excerpt,
  excerptId: verificationClaimSchema.shape.excerptId,
  verdict: z.enum(VERIFICATION_VERDICTS),
});
const verdictsSchema = z.array(verdictSchema).max(200);
type Verdict = z.infer<typeof verdictSchema>;

interface Args {
  mode: "worksheet" | "record";
  lessonId: string;
  root: string;
  verdicts?: string;
  verifier?: string;
  model?: string;
}

const FLAGS = new Set(["--worksheet", "--record", "--verdicts", "--verifier", "--model", "--root"]);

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
    return { mode: "worksheet", lessonId: worksheet, root };
  }
  const verdicts = values.get("--verdicts");
  const verifier = values.get("--verifier");
  const model = values.get("--model");
  if (verdicts === undefined || verifier === undefined || model === undefined) return null;
  return { mode: "record", lessonId: recordId as string, root, verdicts, verifier, model };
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
    if (claim)
      for (const problem of bindingProblems(claim, v, ctx)) out.push(`The verdict ${problem}.`);
  }
  for (const v of verdicts) {
    if (!resolveSource(v.sourceId, ctx)) {
      out.push(
        `Source “${v.sourceId}” of claim “${v.claimId}” is not in research/SOURCE_REGISTRY.json.`,
      );
      continue;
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
  const problems = refusals(ctx, lesson, verdicts, verifier, model);
  if (problems.length > 0) {
    for (const p of problems) console.error(`verify-lesson: refused: ${p}`);
    return 1;
  }

  const order = extractClaims(lesson.tree).map((c) => c.claimId);
  const claims: VerificationClaim[] = [...verdicts]
    .sort((a, b) => order.indexOf(a.claimId) - order.indexOf(b.claimId))
    .map((v) => {
      const claim: VerificationClaim = {
        claimId: v.claimId,
        sourceId: v.sourceId,
        url: v.url,
        fetchedAt: v.fetchedAt,
        excerptSha256: excerptSha256(v.passage),
        excerpt: v.excerpt,
        verdict: v.verdict,
      };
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
  console.log(
    `verify-lesson: ${rel} written (${claims.length} claims, ${unsupported} unsupported). Run npm run validate next.`,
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
