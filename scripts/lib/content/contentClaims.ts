// The claims of a checked content file (D-25, 07-02): what a separate verifier must read against
// a source. One claim per placement item (id = the item id); for the PFSA course list
// (content/pfsa/pfsa.json, its own unit since ADR 0020) one claim for the course names
// (`pfsa/courses`); for role cards, one claim per stated or typical line (`<roleId>/<field>/<n>`,
// 07-06). Shared by the validator (placement-verified, pfsa-verified: the record must cover exactly
// these ids) and by the verifier helper (scripts/content/verify-content.ts: the worksheet).
// Pure. Erasable TypeScript only.
import type { Pfsa } from "../../../src/schemas/pfsa.ts";
import type { Placement, PlacementItem } from "../../../src/schemas/placement.ts";
import type { RoleCards, RoleLine } from "../../../src/schemas/roleCards.ts";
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
  // The vertices too: an L-shaped or triangular zone is not its bounding box (WR-C-05).
  const corners = item.answer.polygon.map((p) => `(${metres(p[0])}, ${metres(p[1])})`).join(", ");
  return `the zone x from ${metres(Math.min(...xs))} to ${metres(Math.max(...xs))} m, y from ${metres(Math.min(...ys))} to ${metres(Math.max(...ys))} m (${attack}), with corners ${corners} in metres`;
}

function itemClaim(item: PlacementItem): ContentClaim {
  const answer =
    item.type === "choice"
      ? (item.options.find((o) => o.id === item.answer)?.label ?? "(no such option)")
      : describeTapAnswer(item);
  // The wrong options are shown to the verifier too, so a second correct or an ambiguous option is
  // caught (WR-C-05). This changes the worksheet text only: claim ids and the content hash do not move.
  const options =
    item.type === "choice"
      ? ` Options shown: ${item.options.map((o) => `${o.id}) ${o.label}`).join("; ")}; only the correct answer is right.`
      : "";
  return {
    claimId: item.id,
    text: `Question: ${item.question}${options} Correct answer: ${answer}. Shown to the learner: ${item.explanation}`,
    sourceIds: item.sources,
  };
}

/** Every claim of a placement file: its items in file order. The PFSA list has its own record (ADR 0020). */
export function placementClaims(data: Placement): ContentClaim[] {
  return data.parts.flatMap((p) => p.items.map(itemClaim));
}

/** The one claim of the PFSA course list (content/pfsa/pfsa.json): the course names the page lists. */
export function pfsaClaims(data: Pfsa): ContentClaim[] {
  return [
    {
      claimId: PFSA_CLAIM_ID,
      text: `The PFSA public course page lists these course names: ${data.courses.map((c) => c.name).join("; ")}.`,
      sourceIds: [data.source],
    },
  ];
}

/** The fields of a role card whose lines are claims, in card order. */
export const ROLE_CARD_CLAIM_FIELDS = [
  "purpose",
  "reportsTo",
  "responsibilities",
  "decisions",
] as const;

/** Role titles by id from research/roles.json; an id with no title reads as itself. */
export function roleTitles(roles: readonly unknown[]): Map<string, string> {
  const titles = new Map<string, string>();
  for (const role of roles) {
    const r = role as { id?: unknown; title?: unknown } | null;
    if (typeof r?.id === "string" && typeof r.title === "string") titles.set(r.id, r.title);
  }
  return titles;
}

/** The field name inside a claim id: a claim id is kebab-case, so `reportsTo` reads `reports-to`. */
export const ROLE_CARD_CLAIM_FIELD_IDS: Record<(typeof ROLE_CARD_CLAIM_FIELDS)[number], string> = {
  purpose: "purpose",
  reportsTo: "reports-to",
  responsibilities: "responsibilities",
  decisions: "decisions",
};

const FIELD_LABELS: Record<(typeof ROLE_CARD_CLAIM_FIELDS)[number], string> = {
  purpose: "purpose",
  reportsTo: "reports to",
  responsibilities: "responsibility",
  decisions: "decision they own",
};

/**
 * Every claim of a role-cards file: one per line that a source states or shows as typical, never for
 * a `notStated` field. The claim id is `<roleId>/<field>/<n>`, n counting from 1 within the field.
 */
export function roleCardsClaims(
  data: RoleCards,
  titles: ReadonlyMap<string, string>,
): ContentClaim[] {
  const claims: ContentClaim[] = [];
  for (const card of data.roles) {
    const title = titles.get(card.id) ?? card.id;
    for (const field of ROLE_CARD_CLAIM_FIELDS) {
      const value = card[field];
      const lines: readonly (RoleLine | typeof card.reportsTo)[] =
        value === undefined ? [] : Array.isArray(value) ? value : [value];
      lines.forEach((line, i) => {
        if ("notStated" in line) return;
        const target = "to" in line ? ` (to “${line.to}”)` : "";
        const flag = line.stated ? "stated by a source" : "typical, varies by club";
        claims.push({
          claimId: `${card.id}/${ROLE_CARD_CLAIM_FIELD_IDS[field]}/${i + 1}`,
          text: `Role “${title}”, ${FIELD_LABELS[field]}${target}, ${flag}: ${line.text}`,
          sourceIds: line.sources,
        });
      });
    }
  }
  return claims;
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
