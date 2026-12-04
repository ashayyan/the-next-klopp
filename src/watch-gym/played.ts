// Which Watch Gym clips were played (08-13): the latest attempt instant of every clip with a stored
// `watch-gym` attempt. The clip page and the list both read it in their loaders, before the first
// render, so a "Played" badge is there with its row and never after it. Never throws: a store that
// cannot be read is "nothing played".
import { getProgressStore } from "../progress/store.ts";

export async function lastPlayedClips(): Promise<Record<string, string>> {
  try {
    const store = await getProgressStore();
    const latest: Record<string, string> = {};
    for (const row of await store.attempts.toArray()) {
      if (row.kind !== "watch-gym") continue;
      const id = row.payload.clipId;
      const seen = latest[id];
      if (seen === undefined || row.at > seen) latest[id] = row.at;
    }
    return latest;
  } catch {
    return {};
  }
}
