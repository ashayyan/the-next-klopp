// The Watch Gym player (08-08, UI-SPEC "Watch Gym player", D-31..D-33): the mission card with the one
// question (read before play), the clip stage playing only the mission window, and the pitch panel
// beside it, where the learner answers, checks and sees the reveal. DOM order is the card, the clip
// column, the panel column at every width; the grid only places them (375: one column; 768: card
// across, then clip 3fr and panel 2fr; 1440: clip on the left over two rows, card and panel in a
// 400 px column on the right), so focus order follows the reading order of each layout.
//
// Each check writes one `watch-gym` attempt and counts a `watch-gym` study unit (record.ts); no review
// card. A refused write keeps the answer and the reveal on screen and adds the save error line.
import { useCallback, useEffect, useRef, useState } from "react";
import { useAnswerTimer } from "../interactions/answerTimer.ts";
import { toleranceOf } from "../interactions/tap-pitch/grade.ts";
import { ClipStage } from "./ClipStage.tsx";
import { MissionCard } from "./MissionCard.tsx";
import type { MissionEntry } from "./missions.ts";
import { missionAnswerToTapItem, type PanelAnswer, PitchPanel } from "./PitchPanel.tsx";
import { RevealPanel, revealLines } from "./RevealPanel.tsx";
import { recordWatchGymAttempt, SAVE_FAILED } from "./record.ts";

/** `page` on /watch-gym/:missionId; later plans add `session` and `embedded`. */
export type PlayerMode = "page";

export interface WatchGymPlayerProps {
  mission: MissionEntry;
  mode?: PlayerMode;
}

export function WatchGymPlayer({ mission, mode = "page" }: WatchGymPlayerProps) {
  // Level 1 asks one question (validator rule `watch-gym`).
  const question = mission.questions[0];
  const item = question ? missionAnswerToTapItem(question) : null;
  // The panel takes answers once the clip has been played, stepped or scrubbed (UI-SPEC item 4).
  const [started, setStarted] = useState(false);
  const onStart = useCallback(() => setStarted(true), []);
  const [checked, setChecked] = useState<PanelAnswer | null>(null);
  const [saveFailed, setSaveFailed] = useState(false);
  const elapsed = useAnswerTimer();
  const revealRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (checked) revealRef.current?.focus();
  }, [checked]);

  if (!question) return null;

  const check = (answer: PanelAnswer) => {
    if (checked) return;
    setChecked(answer);
    const { tap, result } = answer;
    void recordWatchGymAttempt(
      mission,
      question,
      { kind: "tap", tap, errorM: result.errorM, correct: result.correct },
      { ms: elapsed() },
    ).then((saved) => setSaveFailed(!saved));
  };

  const tolerance = item ? toleranceOf(item) : 0;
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
      <div className="flex min-w-0 flex-col gap-4 lg:col-start-2 lg:row-start-2">
        {item ? (
          <PitchPanel item={item} started={started} checked={checked} onCheck={check} />
        ) : null}
        {checked ? (
          <RevealPanel
            correct={checked.result.correct}
            errorM={checked.result.errorM}
            toleranceM={tolerance}
            revealText={question.revealText}
            sourceIds={question.sources}
            sources={mission.sources}
            panelRef={revealRef}
          />
        ) : null}
        {saveFailed ? (
          <p data-save-error="" className="text-danger text-label">
            {SAVE_FAILED}
          </p>
        ) : null}
        <p data-reveal-live="" aria-live="polite" className="sr-only">
          {checked
            ? revealLines(checked.result.correct, checked.result.errorM, tolerance).join(" ")
            : ""}
        </p>
      </div>
    </div>
  );
}
