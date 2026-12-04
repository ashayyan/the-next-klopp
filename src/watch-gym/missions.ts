// Typed access to the Watch Gym missions of this build (08-08, D-26, ADR 0011). The shell module
// carries only the ordered id list; the missions themselves (titles, questions, clips, sources) are in
// the lazy `virtual:tnk-watch-gym` module, which only the /watch-gym routes import. A mission missing
// here was left out of the build on purpose (draft, fixture) and has no text in any chunk.
import { missionIds as moduleMissionIds } from "virtual:tnk-lessons";
import type { MissionClip, MissionEntry } from "virtual:tnk-watch-gym";
import { formatLongDate } from "../content/browse.ts";

export type { MissionClip, MissionEntry };

/** The ids of the included missions in curriculum order (shell). */
export const missionIds: readonly string[] = moduleMissionIds;

let walkerClipIds: readonly string[] | null = null;

/**
 * Only the fixtures-build walker hook (`?tnk-clips=none`, 08-31) calls this: it makes a short session
 * see no mission, so the Phase 6 session kinds (a low-effort lesson, early reviews, nothing to offer)
 * stay walkable in a build that has missions. Study builds never call it; `null` restores the build's list.
 */
export function setClipIdsForWalker(ids: readonly string[] | null): void {
  walkerClipIds = ids;
}

/** The mission ids a short session may play a clip from (D-36): the build's list unless the walker hook set one. */
export function sessionClipIds(): readonly string[] {
  return walkerClipIds ?? missionIds;
}

/** The status line `/watch-gym` shows after an unknown id in the address bar (UI-SPEC). */
export const UNKNOWN_MISSION_LINE = "This clip isn’t in the Watch Gym. Pick one from the list.";
/** Where an unknown mission id goes: the list, which shows {@link UNKNOWN_MISSION_LINE}. */
export const UNKNOWN_MISSION_HREF = "/watch-gym?missing=1";

/** True only for an id this build includes; any other text from the URL is never looked up. */
export function isMissionId(id: string | undefined): id is string {
  return id !== undefined && missionIds.includes(id);
}

/** The included missions in curriculum order, from their lazy chunk. Rejects when the chunk fails. */
export async function loadMissions(): Promise<readonly MissionEntry[]> {
  const mod = await import("virtual:tnk-watch-gym");
  return mod.missions;
}

/** The mission with this id, or undefined. */
export function missionById(
  missions: readonly MissionEntry[],
  id: string,
): MissionEntry | undefined {
  return missions.find((m) => m.id === id);
}

/**
 * The context line under the `h1`: "{League} {season}, {date}. Reconstruction from {source}." A clip
 * whose scene label names no date keeps the league alone. A non-PL clip names its own league (ADR 0008).
 * With the learner's own file playing (`own`) the second sentence is "Your own file of this moment."
 */
export function contextLine(
  mission: Pick<MissionEntry, "league">,
  clip: MissionClip,
  own = false,
): string {
  const { season, date } = clip.match;
  const when = season && date ? ` ${season}, ${formatLongDate(date)}` : "";
  if (own) return `${mission.league}${when}. Your own file of this moment.`;
  return `${mission.league}${when}. Reconstruction from ${clip.sourceWords}.`;
}
