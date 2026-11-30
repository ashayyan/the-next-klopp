// Placement rules (T0-02, D-16..D-25). The questions are content, not code: the file
// content/placement/placement.json is checked once per validation (`runOnce`), whatever the
// lessons. `placement-items` holds the item cases (part and item counts, 3 options, concept in the
// concept map, a registry source, the word limits, the pitch-item and answer-position limits);
// messages are the 07-UI-SPEC terminal copy. A file that breaks its schema is reported once, here.
// `placement-concepts` holds the shape of the slate (3 concepts with 2 questions in each part, 12
// distinct concepts in all) and skips a part whose question count is wrong, so each case prints
// only its own rule. `placement-verified` gates status `shipped`: a verification.json from a
// verifier who is not the author, for the content as it is now, covering every item and the PFSA
// course names, every claim supported, Opus as verifier (QA-01 pattern, T-07-04).
// Erasable TypeScript only.
import { isNotRead } from "../../../../src/schemas/contentVerification.ts";
import { PART_IDS, type Placement, placementSchema } from "../../../../src/schemas/placement.ts";
import { countWords } from "../../words.ts";
import { asLessonClaim, PFSA_CLAIM_ID, placementClaims } from "../contentClaims.ts";
import { contentFileSha256 } from "../contentHash.ts";
import { lineIn } from "./ids.ts";
import type { Issue, PlacementInput, RuleContext, RuleEntry } from "./index.ts";
import {
  bindingProblems,
  contentReadProblem,
  excerptProblems,
  OPUS,
  recordTimeProblems,
  registryExcerptSha,
  sameActor,
} from "./shippable.ts";

/** Questions per part (D-16). */
export const ITEMS_PER_PART = 6;
/** Concepts per part (D-20, 07-RESEARCH decision 1): 3 concepts with 2 questions each. */
export const CONCEPTS_PER_PART = 3;
/** Options in the data; the UI adds “Not sure yet” as a fourth row (D-25). */
export const OPTIONS_PER_ITEM = 3;
/** 07-UI-SPEC "Lengths that keep the scale honest", in words. */
export const PLACEMENT_LIMITS = { question: 25, option: 12, answer: 20 } as const;
/** Pitch items: at most one per part, only in these parts (D-17, 07-RESEARCH Pattern 7). */
export const TAP_PITCH_PARTS: readonly string[] = ["the-game", "space-and-phases"];
/**
 * No answer position (a, b, c) may hold the key of more than this many of `choiceCount` choice
 * items: an even share plus one. A fixed 10 let 10/10/2 pass with 22 items (IN-C-04).
 */
export const maxKeysPerPosition = (choiceCount: number): number => Math.ceil(choiceCount / 3) + 1;

const FILE = "content/placement/placement.json";

/** The first problem of a file that does not parse as a placement file, in plain words. */
export function schemaProblem(text: string): string {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return "it is not valid JSON";
  }
  const parsed = placementSchema.safeParse(raw);
  if (parsed.success) return "it breaks the schema";
  const first = parsed.error.issues[0];
  const where = first?.path.join(".") ?? "";
  return `${where === "" ? "(root)" : where}: ${first?.message ?? "invalid"}`;
}

function brokenFile(placement: PlacementInput): Issue {
  return {
    file: placement.file,
    line: 1,
    ruleId: "placement-items",
    message: `${FILE} does not match schemas/placement.schema.json: ${schemaProblem(placement.text)}. Fix the file, then validate again.`,
  };
}

function over(what: string, text: string, limit: number): string | null {
  const n = countWords(text);
  return n > limit ? `${what} has ${n} words; keep it to ${limit}.` : null;
}

function placementItems(ctx: RuleContext): Issue[] {
  const placement = ctx.placement;
  if (placement === null) return [];
  const data: Placement | null = placement.data;
  if (data === null) return [brokenFile(placement)];

  const issues: Issue[] = [];
  const add = (line: number, message: string) =>
    issues.push({ file: placement.file, line, ruleId: "placement-items", message });
  const at = (needle: string) => lineIn(placement.text, needle);

  const order = data.parts.map((p) => p.id);
  if (order.join(",") !== PART_IDS.join(",")) {
    add(
      at("parts"),
      `Placement has ${data.parts.length} parts, in the order ${order.join(", ") || "none"}; it needs exactly 4: ${PART_IDS.join(", ")}, in that order. Fix ${FILE}.`,
    );
  }

  const concepts = new Set(ctx.conceptMap.concepts.map((c) => c.id));
  const registry = new Set(ctx.registry.map((r) => r.id));
  const known = (id: string) => registry.has(ctx.aliases.aliases[id] ?? id);
  let tapTotal = 0;
  const keyPositions = [0, 0, 0];

  for (const part of data.parts) {
    if (part.items.length !== ITEMS_PER_PART) {
      add(
        at(part.id),
        `Placement part “${part.id}” has ${part.items.length} questions; it needs exactly ${ITEMS_PER_PART}. Add or remove items in ${FILE}.`,
      );
    }
    const taps = part.items.filter((i) => i.type === "tap-pitch").length;
    tapTotal += taps;
    if (taps > 1 || (taps > 0 && !TAP_PITCH_PARTS.includes(part.id))) {
      add(
        at(part.id),
        `Placement part “${part.id}” has ${taps === 1 ? "a pitch question" : `${taps} pitch questions`}; pitch questions are allowed only in ${TAP_PITCH_PARTS.join(" and ")}, at most one each.`,
      );
    }
    for (const item of part.items) {
      const line = at(item.id);
      if (item.type === "choice") {
        if (item.options.length !== OPTIONS_PER_ITEM) {
          add(
            line,
            `Placement item “${item.id}” has ${item.options.length} options; it needs exactly ${OPTIONS_PER_ITEM} plus “Not sure yet”.`,
          );
        }
        const key = item.options.findIndex((o) => o.id === item.answer);
        if (key >= 0 && key < keyPositions.length) keyPositions[key] = (keyPositions[key] ?? 0) + 1;
      }
      if (!concepts.has(item.concept)) {
        add(
          line,
          `Placement item “${item.id}” tags “${item.concept}”, which is not in research/concept-map.json. Fix the id.`,
        );
      }
      if (item.sources.length === 0 || !item.sources.every(known)) {
        add(
          line,
          `Placement item “${item.id}” has no source. Its answer is a factual claim; add a registry id.`,
        );
      }
      const words = [
        over("the question", item.question, PLACEMENT_LIMITS.question),
        ...(item.type === "choice"
          ? item.options.map((o) => over(`option “${o.id}”`, o.label, PLACEMENT_LIMITS.option))
          : []),
        over("the answer line", item.explanation, PLACEMENT_LIMITS.answer),
      ];
      for (const w of words) if (w !== null) add(line, `Placement item “${item.id}”: ${w}`);
    }
  }

  if (data.parts.length === PART_IDS.length && (tapTotal < 2 || tapTotal > 4)) {
    add(at("parts"), `Placement has ${tapTotal} pitch questions; it needs 2 to 4 in all.`);
  }
  const maxKeys = maxKeysPerPosition(keyPositions.reduce((a, b) => a + b, 0));
  keyPositions.forEach((n, i) => {
    if (n > maxKeys) {
      add(
        at("answer"),
        `Placement answers sit in position ${i + 1} for ${n} questions; spread them so no position holds more than ${maxKeys}.`,
      );
    }
  });

  if (!known(data.pfsa.source)) {
    add(
      at("pfsa"),
      `Placement PFSA list cites “${data.pfsa.source}”, which is not in research/SOURCE_REGISTRY.json. Add it to the registry first.`,
    );
  }
  return issues;
}

/** Concepts a part tags, with how many questions tag each, in first-use order. */
function conceptCounts(part: Placement["parts"][number]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const item of part.items) counts.set(item.concept, (counts.get(item.concept) ?? 0) + 1);
  return counts;
}

function placementConcepts(ctx: RuleContext): Issue[] {
  const data = ctx.placement?.data;
  if (ctx.placement == null || data == null) return [];
  const { file, text } = ctx.placement;
  const issues: Issue[] = [];
  const add = (line: number, message: string) =>
    issues.push({ file, line, ruleId: "placement-concepts", message });

  const firstPart = new Map<string, string>();
  for (const part of data.parts) {
    // A part with the wrong question count is reported by placement-items, once.
    if (part.items.length === ITEMS_PER_PART) {
      const counts = conceptCounts(part);
      const ok = counts.size === CONCEPTS_PER_PART && [...counts.values()].every((n) => n === 2);
      if (!ok) {
        const list = [...counts].map(([concept, n]) => `${concept} (${n})`).join(", ");
        add(
          lineIn(text, part.id),
          `Placement part “${part.id}” tags ${list}; it needs ${CONCEPTS_PER_PART} concepts with 2 questions each. Retag items in ${FILE}.`,
        );
      }
    }
    for (const concept of conceptCounts(part).keys()) {
      const before = firstPart.get(concept);
      if (before === undefined) {
        firstPart.set(concept, part.id);
      } else if (before !== part.id) {
        add(
          lineIn(text, part.id),
          `Placement tags “${concept}” in parts “${before}” and “${part.id}”; each of the 12 concepts belongs to one part. Retag items in ${FILE}.`,
        );
      }
    }
  }
  return issues;
}

function placementVerified(ctx: RuleContext): Issue[] {
  const placement = ctx.placement;
  const data = placement?.data;
  if (placement == null || data == null || data.status !== "shipped") return [];
  const issues: Issue[] = [];
  const gate = (file: string, line: number, problem: string) =>
    issues.push({
      file,
      line,
      ruleId: "placement-verified",
      message: `Placement is marked shipped but ${problem}. Run the placement verifier, then validate again.`,
    });
  const statusLine = lineIn(placement.text, "status");

  const found = placement.verification;
  if (found === null) {
    gate(placement.file, statusLine, "has no verification.json");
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
  if (record.contentSha256 !== contentFileSha256("placement", data)) {
    gate(placement.file, statusLine, "changed after it was verified");
  }
  if (!OPUS.test(record.verifierModel)) {
    gate(found.file, at("verifierModel"), "was not verified by Opus");
  }

  for (const t of recordTimeProblems(record)) {
    gate(found.file, t.claimId === null ? at("verifiedAt") : at(t.claimId), t.message);
  }

  const claims = placementClaims(data);
  const recorded = new Map(record.claims.map((c) => [c.claimId, c]));
  for (const claim of claims) {
    if (recorded.has(claim.claimId)) continue;
    gate(
      placement.file,
      lineIn(placement.text, claim.claimId === PFSA_CLAIM_ID ? "pfsa" : claim.claimId),
      `has an unverified claim “${claim.claimId}”`,
    );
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
      issues.push({
        file: found.file,
        line: at(rec.claimId),
        ruleId: "placement-verified",
        message,
      });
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

export const placementRules: readonly RuleEntry[] = [
  { id: "placement-items", run: none, runOnce: placementItems },
  { id: "placement-concepts", run: none, runOnce: placementConcepts },
  { id: "placement-verified", run: none, runOnce: placementVerified },
];
