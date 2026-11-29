// Placement rules (T0-02, D-16..D-25). The questions are content, not code: the file
// content/placement/placement.json is checked once per validation (`runOnce`), whatever the
// lessons. `placement-items` holds the item cases (part and item counts, 3 options, concept in the
// concept map, a registry source, the word limits, the pitch-item and answer-position limits);
// messages are the 07-UI-SPEC terminal copy. A file that breaks its schema is reported once, here.
// Erasable TypeScript only.
import { PART_IDS, type Placement, placementSchema } from "../../../../src/schemas/placement.ts";
import { countWords } from "../../words.ts";
import { lineIn } from "./ids.ts";
import type { Issue, PlacementInput, RuleContext, RuleEntry } from "./index.ts";

/** Questions per part (D-16). */
export const ITEMS_PER_PART = 6;
/** Options in the data; the UI adds “Not sure yet” as a fourth row (D-25). */
export const OPTIONS_PER_ITEM = 3;
/** 07-UI-SPEC "Lengths that keep the scale honest", in words. */
export const PLACEMENT_LIMITS = { question: 25, option: 12, answer: 20 } as const;
/** Pitch items: at most one per part, only in these parts (D-17, 07-RESEARCH Pattern 7). */
export const TAP_PITCH_PARTS: readonly string[] = ["the-game", "space-and-phases"];
/** No answer position may hold the key of more than this many choice items. */
export const MAX_KEYS_PER_POSITION = 10;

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
        `Placement part “${part.id}” has ${taps} pitch questions; allow at most 1, and only in ${TAP_PITCH_PARTS.join(" and ")}.`,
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
  keyPositions.forEach((n, i) => {
    if (n > MAX_KEYS_PER_POSITION) {
      add(
        at("answer"),
        `Placement answers sit in position ${i + 1} for ${n} questions; spread them so no position holds more than ${MAX_KEYS_PER_POSITION}.`,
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

const none = (): Issue[] => [];

export const placementRules: readonly RuleEntry[] = [
  { id: "placement-items", run: none, runOnce: placementItems },
];
