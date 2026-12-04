// The claims of a checked content file (D-25, 07-02): what a separate verifier must read against
// a source. One claim per placement item (id = the item id); for the PFSA course list
// (content/pfsa/pfsa.json, its own unit since ADR 0020) one claim for the course names
// (`pfsa/courses`); for role cards, one claim per stated or typical line (`<roleId>/<field>/<n>`,
// 07-06); for a Watch Gym mission (08-15) the match facts, the watch items, and per question the
// question with its answer key and the reveal text. Shared by the validator (placement-verified, pfsa-verified: the record must cover exactly
// these ids) and by the verifier helper (scripts/content/verify-content.ts: the worksheet).
// Pure. Erasable TypeScript only.
import { cellName } from "../../../src/interactions/tap-pitch/cells.ts";
import type { Chapter } from "../../../src/schemas/chapters.ts";
import type { Pfsa } from "../../../src/schemas/pfsa.ts";
import type { Placement, PlacementItem } from "../../../src/schemas/placement.ts";
import type { RoleCards, RoleLine } from "../../../src/schemas/roleCards.ts";
import type { Mission, MissionAnswer } from "../../../src/schemas/watchGym.ts";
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

/** The claim id of the match facts of a mission (title, dataset, league, local file details, credit). */
export const MISSION_MATCH_CLAIM_ID = "match-facts";

/** A mission answer in words, in the scene's metres, so a verifier can check it against the scene file. */
export function describeMissionAnswer(answer: MissionAnswer): string {
  switch (answer.kind) {
    case "tap-point":
      return `a tap at x = ${metres(answer.x)} m, y = ${metres(answer.y)} m (x along the 105 m length, y across the 68 m width of the scene), counted right within ${answer.tolerance} m`;
    case "pick-zone": {
      const cells = answer.cells
        .map((id) => {
          const m = /^c(d)-r(d)$/.exec(id);
          return m ? `${id} (${cellName({ col: Number(m[1]), row: Number(m[2]) })})` : id;
        })
        .join("; ");
      const attack = answer.attack === "minus-x" ? "towards x = 0" : "towards x = 105";
      return `the zone “${answer.zoneName}”, grid cells ${cells}, in the frame of the team attacking ${attack}`;
    }
    case "pick-player":
      return `the player “${answer.entity}”, picked from the positions at their last touch at ${metres(answer.at)} s`;
    case "choice": {
      const key = answer.options.find((o) => o.id === answer.answer)?.label ?? "(no such option)";
      const options = answer.options.map((o) => `${o.id}) ${o.label}`).join("; ");
      return `the option “${key}” (options shown: ${options})`;
    }
  }
}

/**
 * Every claim of a Watch Gym mission file: what the match facts say (the title, dataset, league,
 * local-file details and credit), each watch item, and per question the prompt with its answer key and
 * the reveal text. A mission cites sources per question, so the match facts and the watch items cite the
 * union of them. The verifier checks each against the scene file the mission names (08-15, D-26).
 */
export function missionClaims(data: Mission): ContentClaim[] {
  const all = [...new Set(data.questions.flatMap((q) => q.sources))];
  const recon = data.media.reconstruction ?? data.fallback;
  const clip = `Clip: scene “${recon.scene}” of ${recon.dataset} ${recon.version}, window ${metres(recon.window[0])}–${metres(recon.window[1])} s.`;
  const local = data.media.local
    ? ` Local recording hint: ${data.media.local.match}, ${data.media.local.date}, minute ${data.media.local.minute}.`
    : "";
  const claims: ContentClaim[] = [
    {
      claimId: MISSION_MATCH_CLAIM_ID,
      text: `Mission title “${data.title}”, dataset ${data.dataset}, league “${data.league}”. ${clip}${local} Credit shown: ${data.credits}`,
      sourceIds: all,
    },
  ];
  data.mission.forEach((item, i) => {
    claims.push({
      claimId: `watch-items/${i + 1}`,
      text: `Watch item shown before play: ${item}`,
      sourceIds: all,
    });
  });
  for (const q of data.questions) {
    claims.push(
      {
        claimId: `${q.id}/question`,
        text: `Question asked ${q.askAt === "before" ? "before play" : `at ${q.askAt} s`}: ${q.prompt} Correct answer: ${describeMissionAnswer(q.answer)}. ${clip}`,
        sourceIds: q.sources,
      },
      {
        claimId: `${q.id}/reveal`,
        text: `Reveal text shown to the learner: ${q.revealText}`,
        sourceIds: q.sources,
      },
    );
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

/**
 * Every claim of a chapter wrap-up (08-19, D-22): the task prompt, the scout prompt and each model
 * answer point. Claim ids are `task`, `scout-prompt` and `scout-answer/<n>`. The two prompts cite the
 * union of the points' sources; each point cites its own. A chapter with no end block has no claims.
 */
export function chapterClaims(chapter: Chapter): ContentClaim[] {
  const end = chapter.end;
  if (end === undefined) return [];
  const all = [...new Set(end.scout.modelAnswer.flatMap((p) => p.sources))];
  const claims: ContentClaim[] = [
    {
      claimId: "task",
      text: `Task shown after the clip of mission “${end.missionId}” at the end of the chapter “${chapter.title}”: ${end.task.prompt}`,
      sourceIds: all,
    },
    {
      claimId: "scout-prompt",
      text: `Scout prompt shown at the end of the chapter “${chapter.title}”: ${end.scout.prompt}`,
      sourceIds: all,
    },
  ];
  end.scout.modelAnswer.forEach((point, i) => {
    claims.push({
      claimId: `scout-answer/${i + 1}`,
      text: `Model answer point ${i + 1} for the scout prompt “${end.scout.prompt}”: ${point.text}`,
      sourceIds: point.sources,
    });
  });
  return claims;
}
