// The Watch Gym player (08-08, UI-SPEC "Watch Gym player", D-31..D-33): the mission card with the one
// question (read before play), the clip stage playing only the mission window, and the pitch panel
// beside it, where the learner answers, checks and sees the reveal. DOM order is the card, the clip
// column, the panel column at every width; the grid only places them (375: one column; 768: card
// across, then clip 3fr and panel 2fr; 1440: clip on the left over two rows, card and panel in a
// 400 px column on the right), so focus order follows the reading order of each layout.
//
// Each check writes one `watch-gym` attempt and counts a `watch-gym` study unit (record.ts); no review
// card; "Show the answer" writes a shown attempt (neither a tap nor a choiceId). A refused write
// keeps the answer and the reveal on screen and adds the save error line. At the reveal the clip
// clock moves to the question moment and the key event is traced (frozenFrame.ts revealMoment).
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useAnswerTimer } from "../interactions/answerTimer.ts";
import { outcomeOf, type PanelAnswer, revealCopy } from "./answers.ts";
import { ClipStage } from "./ClipStage.tsx";
import { useClipScene } from "./clipScene.ts";
import { playerLabel, revealMoment } from "./frozenFrame.ts";
import { MissionCard } from "./MissionCard.tsx";
import type { MissionEntry } from "./missions.ts";
import { PitchPanel } from "./PitchPanel.tsx";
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
  // The panel takes answers once the clip has been played, stepped or scrubbed (UI-SPEC item 4).
  const [started, setStarted] = useState(false);
  const onStart = useCallback(() => setStarted(true), []);
  const [checked, setChecked] = useState<PanelAnswer | null>(null);
  const [saveFailed, setSaveFailed] = useState(false);
  const elapsed = useAnswerTimer();
  const revealRef = useRef<HTMLDivElement>(null);
  // The scene of the clip (one cached request with the clip stage): the frozen frame, player labels
  // and the reveal moment come from it.
  const clip = mission.clip;
  const sceneState = useClipScene(clip?.path ?? "", clip?.sha256 ?? "");
  const scene = sceneState.status === "ready" ? sceneState.scene : null;
  const reveal = useMemo(
    () =>
      checked && scene && clip && question
        ? revealMoment(scene, question.answer, clip.window)
        : null,
    [checked, scene, clip, question],
  );

  useEffect(() => {
    if (checked) revealRef.current?.focus();
  }, [checked]);

  if (!question) return null;

  const check = (answer: PanelAnswer) => {
    if (checked) return;
    setChecked(answer);
    void recordWatchGymAttempt(mission, question, outcomeOf(answer), { ms: elapsed() }).then(
      (saved) => setSaveFailed(!saved),
    );
  };

  const show = () => check({ kind: "shown" });
  const answerEntity =
    question.answer.kind === "pick-player" && scene
      ? scene.entities.find((e) => e.id === (question.answer as { entity: string }).entity)
      : undefined;
  const copy = checked
    ? revealCopy(question, checked, answerEntity ? playerLabel(answerEntity) : null)
    : null;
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
        <ClipStage clip={clip} onStart={onStart} reveal={reveal} />
      </div>
      <div className="flex min-w-0 flex-col gap-4 lg:col-start-2 lg:row-start-2">
        <PitchPanel
          question={question}
          scene={scene}
          started={started}
          checked={checked}
          onCheck={check}
          onShow={show}
        />
        {checked && copy ? (
          <RevealPanel
            copy={copy}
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
          {copy ? revealLines(copy).join(" ") : ""}
        </p>
      </div>
    </div>
  );
}
