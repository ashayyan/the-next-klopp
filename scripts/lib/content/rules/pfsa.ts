// PFSA course list rules (D-26, ADR 0020). The course names of the once-only PFSA question are their
// own content unit, content/pfsa/pfsa.json, checked once per validation (`runOnce`) like the
// placement file. `pfsa-items` holds the file cases: a file that breaks its schema (reported once,
// here) and a source that is not in the registry. `pfsa-verified` gates status `shipped` on the
// placement-verified pattern: a verification.json from a verifier who is not the author, for the list
// as it is now, covering the one claim `pfsa/courses`, the claim supported, Opus as verifier. The PFSA
// page forbids robots (registry `automated_access: no`), so that claim passes only when a person read
// the page and the record says `read: "manual-check"`; a `not-read` claim keeps the file from
// shipping. A draft list is left out of the study and Vercel builds, and the PFSA question with it.
// Erasable TypeScript only.
import { isNotRead } from "../../../../src/schemas/contentVerification.ts";
import { pfsaSchema } from "../../../../src/schemas/pfsa.ts";
import { asLessonClaim, pfsaClaims } from "../contentClaims.ts";
import { contentFileSha256 } from "../contentHash.ts";
import { lineIn } from "./ids.ts";
import type { Issue, PfsaInput, RuleContext, RuleEntry } from "./index.ts";
import {
  bindingProblems,
  contentReadProblem,
  excerptProblems,
  OPUS,
  recordTimeProblems,
  registryExcerptSha,
  sameActor,
} from "./shippable.ts";

const FILE = "content/pfsa/pfsa.json";

/** The first problem of a file that does not parse as a PFSA list, in plain words. */
export function pfsaSchemaProblem(text: string): string {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return "it is not valid JSON";
  }
  const parsed = pfsaSchema.safeParse(raw);
  if (parsed.success) return "it breaks the schema";
  const first = parsed.error.issues[0];
  const where = first?.path.join(".") ?? "";
  return `${where === "" ? "(root)" : where}: ${first?.message ?? "invalid"}`;
}

function pfsaItems(ctx: RuleContext): Issue[] {
  const input: PfsaInput | null | undefined = ctx.pfsa;
  if (input == null) return [];
  const data = input.data;
  if (data === null) {
    return [
      {
        file: input.file,
        line: 1,
        ruleId: "pfsa-items",
        message: `${FILE} does not match schemas/pfsa.schema.json: ${pfsaSchemaProblem(input.text)}. Fix the file, then validate again.`,
      },
    ];
  }
  const known = new Set(ctx.registry.map((r) => r.id));
  if (known.has(ctx.aliases.aliases[data.source] ?? data.source)) return [];
  return [
    {
      file: input.file,
      line: lineIn(input.text, "source"),
      ruleId: "pfsa-items",
      message: `The PFSA course list cites “${data.source}”, which is not in research/SOURCE_REGISTRY.json. Add it to the registry first.`,
    },
  ];
}

function pfsaVerified(ctx: RuleContext): Issue[] {
  const input = ctx.pfsa;
  const data = input?.data;
  if (input == null || data == null || data.status !== "shipped") return [];
  const issues: Issue[] = [];
  const gate = (file: string, line: number, problem: string) =>
    issues.push({
      file,
      line,
      ruleId: "pfsa-verified",
      message: `The PFSA course list is marked shipped but ${problem}. Run the PFSA verifier, then validate again.`,
    });
  const statusLine = lineIn(input.text, "status");

  const found = input.verification;
  if (found === null) {
    gate(input.file, statusLine, "has no verification.json");
    return issues;
  }
  const record = found.record;
  if (record === null) {
    gate(found.file, 1, "its verification.json is not a valid record");
    return issues;
  }
  const at = (needle: string) => lineIn(found.text, needle);

  if (record.file !== FILE) {
    gate(found.file, at("file"), `its verification.json is for “${record.file}”`);
  }
  if (sameActor(record.verifier, data.author) || sameActor(record.verifier, record.author)) {
    gate(found.file, at("verifier"), "was verified by its own author");
  }
  if (record.contentSha256 !== contentFileSha256("pfsa", data)) {
    gate(input.file, statusLine, "changed after it was verified");
  }
  if (!OPUS.test(record.verifierModel)) {
    gate(found.file, at("verifierModel"), "was not verified by Opus");
  }

  for (const t of recordTimeProblems(record)) {
    gate(found.file, t.claimId === null ? at("verifiedAt") : at(t.claimId), t.message);
  }

  const claims = pfsaClaims(data);
  const recorded = new Map(record.claims.map((c) => [c.claimId, c]));
  for (const claim of claims) {
    if (recorded.has(claim.claimId)) continue;
    gate(input.file, lineIn(input.text, "courses"), `has an unverified claim “${claim.claimId}”`);
  }
  const byId = new Map(claims.map((c) => [c.claimId, c]));
  for (const rec of record.claims) {
    const claim = byId.get(rec.claimId);
    if (claim === undefined) {
      gate(found.file, at(rec.claimId), `has a stale claim “${rec.claimId}” in verification.json`);
      continue;
    }
    // How the source was read: not at all, or by a fetch its terms forbid (WR-C-01 follow-up).
    const readProblem = contentReadProblem(rec, ctx);
    if (readProblem !== null) gate(found.file, at(rec.claimId), `has ${readProblem}`);
    if (rec.verdict !== "supported" && !isNotRead(rec)) {
      gate(
        found.file,
        at(rec.claimId),
        `has ${rec.verdict === "unsupported" ? "an unsupported" : "a contested"} claim “${rec.claimId}”`,
      );
    }
    for (const problem of bindingProblems(asLessonClaim(claim), rec, ctx)) {
      gate(found.file, at(rec.claimId), problem);
    }
    if (isNotRead(rec)) continue;
    // The 25-word cap and the quoting licence hold for a record however it was written (WR-C-03).
    for (const message of excerptProblems(rec, ctx)) {
      issues.push({ file: found.file, line: at(rec.claimId), ruleId: "pfsa-verified", message });
    }
    if (
      rec.excerptId !== undefined &&
      registryExcerptSha(rec.sourceId, rec.excerptId, ctx) !== rec.excerptSha256
    ) {
      gate(
        found.file,
        at(rec.claimId),
        `has an excerpt for “${rec.claimId}” that does not match registry excerpt “${rec.excerptId}”`,
      );
    }
  }
  return issues;
}

const none = (): Issue[] => [];

export const pfsaRules: readonly RuleEntry[] = [
  { id: "pfsa-items", run: none, runOnce: pfsaItems },
  { id: "pfsa-verified", run: none, runOnce: pfsaVerified },
];
