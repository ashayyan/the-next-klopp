// Test support for the Watch Gym list profiles (08-13): the `watch-gym` attempt rows of the three
// fixture missions, built through the real `toAttemptRow` so a profile never drifts from the rows the
// player writes. Never imported by app code.
import { readFileSync } from "node:fs";
import { type Mission, missionSchema } from "../../schemas/watchGym.ts";
import { toAttemptRow } from "../../watch-gym/attempt.ts";
import type { AttemptRow } from "../schema.ts";

/** The fixture missions in curriculum order (ids sort; none has a chapter). */
export const FIXTURE_MISSIONS = ["fx-wg-player", "fx-wg-tap", "fx-wg-zone"] as const;

function missionOf(id: string): Mission {
  const file = `content/_fixtures/watch-gym/level-1/${id}/mission.json`;
  return missionSchema.parse(JSON.parse(readFileSync(file, "utf8")));
}

/** One played clip: the question was answered with "Show the answer" at `at` (an ISO instant). */
export function playedAttempt(id: string, at: string): AttemptRow {
  const mission = missionOf(id);
  const question = mission.questions[0];
  if (!question) throw new Error(`${id} has no question`);
  return toAttemptRow(mission, question, { kind: "shown" }, { at, ms: 20_000 });
}
