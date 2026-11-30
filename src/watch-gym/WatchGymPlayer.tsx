// The Watch Gym player (08-08, UI-SPEC "Watch Gym player", D-31..D-33): the mission card with the one
// question (read before play), the clip stage playing only the mission window, and the pitch panel
// beside it. DOM order is the card, the clip column, the panel column at every width; the grid only
// places them (375: one column; 768: card across, then clip 3fr and panel 2fr; 1440: clip on the
// left over two rows, card and panel in a 400 px column on the right), so focus order follows the
// reading order of each layout.
import { useCallback, useState } from "react";
import { ClipStage } from "./ClipStage.tsx";
import { MissionCard } from "./MissionCard.tsx";
import type { MissionEntry } from "./missions.ts";

/** `page` on /watch-gym/:missionId; later plans add `session` and `embedded`. */
export type PlayerMode = "page";

export interface WatchGymPlayerProps {
  mission: MissionEntry;
  mode?: PlayerMode;
}

export function WatchGymPlayer({ mission, mode = "page" }: WatchGymPlayerProps) {
  // Level 1 asks one question (validator rule `watch-gym`).
  const question = mission.questions[0];
  // The panel takes answers once the clip has been played, stepped or scrubbed (UI-SPEC item 4).
  const [started, setStarted] = useState(false);
  const onStart = useCallback(() => setStarted(true), []);
  if (!question) return null;
  return (
    <div
      data-watch-gym-player={mode}
      data-mission={mission.id}
      data-clip-started={started ? "true" : "false"}
      className="grid grid-cols-1 gap-6 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:grid-cols-[minmax(0,1fr)_400px] lg:grid-rows-[auto_1fr] lg:gap-8"
    >
      <div className="md:col-span-2 lg:col-span-1 lg:col-start-2 lg:row-start-1">
        <MissionCard question={question.prompt} watch={mission.watch} />
      </div>
      <div className="min-w-0 lg:col-start-1 lg:row-span-2 lg:row-start-1">
        <ClipStage clip={mission.clip} onStart={onStart} />
      </div>
    </div>
  );
}
