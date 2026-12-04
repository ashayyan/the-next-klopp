// Attempt mapping of the Watch Gym (WG-04, D-25, D-33): every answer kind of every level is stored as
// one row of kind `watch-gym` in the existing `attempts` table, so src/progress/schema.ts needs no
// change. The mapping (08-RESEARCH Pattern 4): `payload.clipId` is the mission id and `itemId` the
// question id (Level 3 has two questions); a tap-point answer carries `payload.tap` and
// `payload.errorM`; a pick-zone, pick-player or choice answer carries `choiceId` (the cell id, the
// entity id or the option id); "Show the answer" has `correct: false` and neither a tap nor a
// `choiceId`, so a graded check always has one of them and "shown" can be derived. The id
// `own-clip` is reserved for the Practise with your own clip page: `correct: false`, no `errorM`.
// Pure: no React, Dexie or zod import, only types (the reserved id lives in ./ids.ts). Grading itself is the tap-pitch grader; this
// file only turns a finished answer into a row.
import type { AttemptRow } from "../progress/schema.ts";
import type { Mission, MissionAnswer, MissionQuestion } from "../schemas/watchGym.ts";
import { OWN_CLIP_ID } from "./ids.ts";

/** The `watch-gym` variant of an attempt row. */
export type WatchGymAttemptRow = Extract<AttemptRow, { kind: "watch-gym" }>;

/** A finished answer, as the player builds it from the grader. */
export type AnswerOutcome =
  | { kind: "tap"; tap: { x: number; y: number }; errorM: number; correct: boolean }
  | { kind: "zone"; cell: string; correct: boolean }
  | { kind: "player"; entity: string; correct: boolean }
  | { kind: "choice"; optionId: string; correct: boolean }
  /** "Show the answer" was pressed: nothing was graded. */
  | { kind: "shown" };

/** What the caller knows and a pure module may not read: the instant and the time spent. */
export interface AttemptMeta {
  /** ISO instant of the answer. */
  at: string;
  /** Milliseconds from the question to the answer. */
  ms: number;
}

/** The outcome kind each question answer kind accepts. */
const OUTCOME_FOR: Record<MissionAnswer["kind"], Exclude<AnswerOutcome["kind"], "shown">> = {
  "tap-point": "tap",
  "pick-zone": "zone",
  "pick-player": "player",
  choice: "choice",
};

function base(clipId: string, meta: AttemptMeta, skills: string[]) {
  return {
    kind: "watch-gym" as const,
    skills,
    ms: Math.max(0, Math.round(meta.ms)),
    at: meta.at,
    clipId,
  };
}

/**
 * The attempt row of one answered question. `shown` fits every question kind; any other outcome
 * must match the question's answer kind (a tap result for a pick-zone question is a bug and throws).
 * A mission with the reserved id `own-clip` always maps to an ungraded row.
 */
export function toAttemptRow(
  mission: Pick<Mission, "id" | "concepts">,
  question: Pick<MissionQuestion, "id" | "answer">,
  outcome: AnswerOutcome,
  meta: AttemptMeta,
): WatchGymAttemptRow {
  const skills = [...mission.concepts];
  const { clipId, ...shared } = base(mission.id, meta, skills);
  const shown: WatchGymAttemptRow = {
    ...shared,
    itemId: question.id,
    correct: false,
    payload: { clipId },
  };
  if (outcome.kind === "shown" || mission.id === OWN_CLIP_ID) return shown;

  const expected = OUTCOME_FOR[question.answer.kind];
  if (outcome.kind !== expected) {
    throw new RangeError(
      `Question “${question.id}” takes a ${expected} answer, not a ${outcome.kind} answer.`,
    );
  }
  const graded = { ...shown, correct: outcome.correct };
  switch (outcome.kind) {
    case "tap":
      return {
        ...graded,
        payload: { clipId, tap: { x: outcome.tap.x, y: outcome.tap.y }, errorM: outcome.errorM },
      };
    case "zone":
      return { ...graded, choiceId: outcome.cell };
    case "player":
      return { ...graded, choiceId: outcome.entity };
    case "choice":
      return { ...graded, choiceId: outcome.optionId };
  }
}

/** The row of the Practise with your own clip page: one ungraded note, `clipId` `own-clip`, no `errorM`. */
export function ownClipAttemptRow(meta: AttemptMeta): WatchGymAttemptRow {
  const { clipId, ...shared } = base(OWN_CLIP_ID, meta, []);
  return { ...shared, correct: false, payload: { clipId } };
}
