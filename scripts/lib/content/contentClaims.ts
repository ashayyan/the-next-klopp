// The claims of a checked content file (D-25, 07-02): what a separate verifier must read against
// a source. One claim per placement item (id = the item id) and one for the PFSA course names
// (`pfsa/courses`). Shared by the validator (placement-verified: the record must cover exactly
// these ids) and by the verifier helper (scripts/content/verify-content.ts: the worksheet).
// Pure. Erasable TypeScript only.
import type { Placement, PlacementItem } from "../../../src/schemas/placement.ts";
import type { Claim } from "./claims.ts";

/** The claim id of the PFSA course names. */
export const PFSA_CLAIM_ID = "pfsa/courses";

export interface ContentClaim {
  claimId: string;
  /** What the learner is told, in words a verifier can check against a source. */
  text: string;
  /** Registry ids the claim cites. */
  sourceIds: string[];
}

const metres = (n: number) => String(Math.round(n * 100) / 100);

/** A tap-pitch answer in words, in canonical metres (x along the 105 m length, y across the 68 m width). */
export function describeTapAnswer(item: Extract<PlacementItem, { type: "tap-pitch" }>): string {
  const attack =
    item.attack === "minus-x" ? "attacking towards x = 0" : "attacking towards x = 105";
  if (item.answer.kind === "point") {
    const tolerance =
      item.answer.tolerance === undefined ? "" : `, within ${item.answer.tolerance} m`;
    return `the point x = ${metres(item.answer.x)} m, y = ${metres(item.answer.y)} m${tolerance} (${attack})`;
  }
  const xs = item.answer.polygon.map((p) => p[0]);
  const ys = item.answer.polygon.map((p) => p[1]);
  return `the zone x from ${metres(Math.min(...xs))} to ${metres(Math.max(...xs))} m, y from ${metres(Math.min(...ys))} to ${metres(Math.max(...ys))} m (${attack})`;
}

function itemClaim(item: PlacementItem): ContentClaim {
  const answer =
    item.type === "choice"
      ? (item.options.find((o) => o.id === item.answer)?.label ?? "(no such option)")
      : describeTapAnswer(item);
  return {
    claimId: item.id,
    text: `Question: ${item.question} Correct answer: ${answer}. Shown to the learner: ${item.explanation}`,
    sourceIds: item.sources,
  };
}

/** Every claim of a placement file: its items in file order, then the PFSA course names. */
export function placementClaims(data: Placement): ContentClaim[] {
  return [
    ...data.parts.flatMap((p) => p.items.map(itemClaim)),
    {
      claimId: PFSA_CLAIM_ID,
      text: `The PFSA public course page lists these course names: ${data.pfsa.courses.map((c) => c.name).join("; ")}.`,
      sourceIds: [data.pfsa.source],
    },
  ];
}

/** A content claim as the lesson binding check sees a plain fact: no data ref, never a `<Contested>` side. */
export function asLessonClaim(c: ContentClaim): Claim {
  return {
    claimId: c.claimId,
    component: "Fact",
    stepId: "",
    line: 0,
    sourceIds: c.sourceIds,
    dataRef: null,
    text: c.text,
  };
}
