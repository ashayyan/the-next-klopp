// Test support for the Watch Gym list profiles (08-13, 08-23): the `watch-gym` attempt rows of the
// Level 1 missions in the fixtures build, built through the real `toAttemptRow` so a profile never
// drifts from the rows the player writes. Never imported by app code.
import { existsSync, readFileSync } from "node:fs";
import { type Mission, missionSchema } from "../../schemas/watchGym.ts";
import { toAttemptRow } from "../../watch-gym/attempt.ts";
import type { AttemptRow } from "../schema.ts";

/** The three fixture missions (08-08, 08-11), ids in sort order; none has a chapter. */
export const FIXTURE_MISSIONS = ["fx-wg-player", "fx-wg-tap", "fx-wg-zone"] as const;

/**
 * Every Level 1 mission the fixtures build lists, in the list's order (08-23): the real missions
 * that are shippable or shipped join the three fixtures. The list orders by chapter order, then id,
 * and a mission whose chapter is not in chapters.json comes last (08-25): shot-spot (the-pitch) first,
 * then scorer (the-match-and-its-officials), then the fixtures, then flank (no chapter yet).
 */
export const BUILD_MISSIONS = [
  "wg1-city-liverpool-shot-spot",
  "wg1-city-liverpool-scorer",
  "fx-wg-player",
  "fx-wg-tap",
  "fx-wg-zone",
  "wg1-city-liverpool-flank",
] as const;

function missionOf(id: string): Mission {
  const fixture = `content/_fixtures/watch-gym/level-1/${id}/mission.json`;
  const file = existsSync(fixture) ? fixture : `content/watch-gym/level-1/${id}/mission.json`;
  return missionSchema.parse(JSON.parse(readFileSync(file, "utf8")));
}

/** One played clip: the question was answered with "Show the answer" at `at` (an ISO instant). */
export function playedAttempt(id: string, at: string): AttemptRow {
  const mission = missionOf(id);
  const question = mission.questions[0];
  if (!question) throw new Error(`${id} has no question`);
  return toAttemptRow(mission, question, { kind: "shown" }, { at, ms: 20_000 });
}
