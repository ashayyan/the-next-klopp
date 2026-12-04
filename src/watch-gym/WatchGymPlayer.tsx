// The Watch Gym player (08-08, 08-11, UI-SPEC "Watch Gym player", D-31..D-33): the mission card with
// the one question (read before play), the clip stage playing only the mission window, and the pitch
// panel, where the learner answers, checks and sees the reveal.
//
// Three modes (UI-SPEC item 7, one accent fill):
// - `page` (/watch-gym/:missionId): DOM order is the card, the clip column, the panel column at every
//   width; the grid only places them (375: one column; 768: card across, then clip 3fr and panel
//   2fr; 1440: clip on the left over two rows, card and panel in a 400 px column on the right). After
//   the reveal: quiet "Watch it again", primary "Next clip" (nextClip: the first unplayed mission in
//   curriculum order) and the link "That’s enough"; once every clip is played, the primary is "Back
//   to Watch Gym" with the every-clip-played line.
// - `embedded` (a lesson step or a wrap-up page): one column, "Check answer" quiet so the page keeps
//   its own primary, and after the reveal only "Watch it again"; `onRevealed` tells the host.
// - `session` (a low-energy session, 08-31: `/session` or a clip opened with `?low=1`): after the
//   reveal the session's own actions, primary "Finish the session" (`onFinish`) and quiet "One more
//   clip" (`onAnother`, given the id of the clip to play; absent when no other clip exists). The
//   answer counts a `short-session` study unit, which sets studyDays.lowEnergy; any other mode counts
//   `watch-gym`.
//
// Each check writes one `watch-gym` attempt and counts a `watch-gym` study unit (record.ts); no review
// card; "Show the answer" writes a shown attempt (neither a tap nor a choiceId). A refused write
// keeps the answer and the reveal on screen and adds the save error line. At the reveal the clip
// clock moves to the question moment and the key event is traced (frozenFrame.ts revealMoment).
//
// A mission that declares `media.local` offers the learner's own recording of the moment (08-18, D-30,
// UI-SPEC item 8): "Use your own file of this moment" opens a file, the clip stage then plays it in a
// native <video> under the same playback bar, and "Use the reconstruction instead" goes back. The
// panel, the check and the reveal do not change. An unplayable file shows the error line and the
// mission keeps its reconstruction. The file is never uploaded, copied or stored.
import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { useAnswerTimer } from "../interactions/answerTimer.ts";
import { now as clockNow } from "../progress/clock.ts";
import { Button } from "../ui/Button.tsx";
import { Link } from "../ui/Link.tsx";
import { inAppClick } from "../ui/shell/Breadcrumb.tsx";
import { outcomeOf, type PanelAnswer, revealCopy } from "./answers.ts";
import { ClipStage } from "./ClipStage.tsx";
import { useClipScene } from "./clipScene.ts";
import { playerLabel, revealMoment } from "./frozenFrame.ts";
import { LocalFileBlock, useLocalFile } from "./LocalClipPicker.tsx";
import { MissionCard } from "./MissionCard.tsx";
import { type MissionEntry, missionIds } from "./missions.ts";
import { PitchPanel } from "./PitchPanel.tsx";
import { RevealPanel, revealLines } from "./RevealPanel.tsx";
import { recordWatchGymAttempt, SAVE_FAILED, unitForClip } from "./record.ts";
import { nextClip } from "./select.ts";

export type PlayerMode = "page" | "embedded" | "session";

export const WATCH_AGAIN = "Watch it again";
export const NEXT_CLIP = "Next clip";
export const THATS_ENOUGH = "That’s enough";
export const BACK_TO_WATCH_GYM = "Back to Watch Gym";
export const EVERY_CLIP_PLAYED =
  "You’ve played every Level 1 clip. Play any of them again from the list.";
export const FINISH_SESSION = "Finish the session";
export const ONE_MORE_CLIP = "One more clip";
export const WATCH_GYM_HREF = "/watch-gym";

export interface WatchGymPlayerProps {
  mission: MissionEntry;
  mode?: PlayerMode;
  /** Page mode: the missions in curriculum order (the shell's list by default). */
  order?: readonly string[];
  /** Page mode: when each clip was last played (ISO instants), for "Next clip". */
  lastPlayed?: ReadonlyMap<string, string>;
  /** Called once after the reveal (embedded: the lesson step is done). */
  onRevealed?: () => void;
  /** Session mode: "Finish the session". */
  onFinish?: () => void;
  /** Session mode: "One more clip"; receives the id of the clip to play (the next one in `nextClip` order). */
  onAnother?: (next: string) => void;
  /** The learner's own file started or stopped playing: its name, or null (the page's context line). */
  onLocalChange?: (name: string | null) => void;
}

/**
 * What "Next clip" opens after this mission's reveal: the first mission in `order` not played yet,
 * counting this one as just played; null once every clip has been played ("Back to Watch Gym").
 */
export function nextAfter(
  current: string,
  order: readonly string[],
  lastPlayed: ReadonlyMap<string, string>,
  at: string,
): string | null {
  const played = new Map(lastPlayed);
  played.set(current, at);
  if (order.every((id) => played.has(id))) return null;
  return nextClip(order, played);
}

/**
 * What "One more clip" opens in a session: `nextClip` over `order` counting this clip as just played,
 * or null when no other clip exists (a one-mission build).
 */
export function anotherAfter(
  current: string,
  order: readonly string[],
  lastPlayed: ReadonlyMap<string, string>,
  at: string,
): string | null {
  const played = new Map(lastPlayed);
  played.set(current, at);
  const next = nextClip(order, played);
  return next === null || next === current ? null : next;
}

/** The page's after-reveal actions: Watch it again, then Next clip (or Back to Watch Gym), That's enough. */
function PageActions({ next, onReplay }: { next: string | null; onReplay: () => void }) {
  const navigate = useNavigate();
  return (
    <div data-after-reveal="page" className="flex flex-col gap-2">
      {next === null ? (
        <p data-every-clip-played="" className="text-label text-ink-muted">
          {EVERY_CLIP_PLAYED}
        </p>
      ) : null}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <Button variant="quiet" onClick={onReplay}>
          {WATCH_AGAIN}
        </Button>
        <Button
          variant="primary"
          data-primary=""
          data-next-clip={next ?? undefined}
          onClick={() => navigate(next === null ? WATCH_GYM_HREF : `/watch-gym/${next}`)}
        >
          {next === null ? BACK_TO_WATCH_GYM : NEXT_CLIP}
        </Button>
        {next === null ? null : (
          <Link
            variant="standalone"
            href={WATCH_GYM_HREF}
            onClick={inAppClick(navigate, WATCH_GYM_HREF)}
          >
            {THATS_ENOUGH}
          </Link>
        )}
      </div>
    </div>
  );
}

const GRID: Record<PlayerMode, string> = {
  page: "grid grid-cols-1 gap-6 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:grid-cols-[minmax(0,1fr)_400px] lg:grid-rows-[auto_1fr] lg:gap-8",
  session:
    "grid grid-cols-1 gap-6 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:grid-cols-[minmax(0,1fr)_400px] lg:grid-rows-[auto_1fr] lg:gap-8",
  // Inside a 720 px column (a lesson step, a wrap-up page): stacked at every width.
  embedded: "grid grid-cols-1 gap-6",
};

export function WatchGymPlayer({
  mission,
  mode = "page",
  order = missionIds,
  lastPlayed,
  onRevealed,
  onFinish,
  onAnother,
  onLocalChange,
}: WatchGymPlayerProps) {
  // Level 1 asks one question (validator rule `watch-gym`).
  const question = mission.questions[0];
  // The panel takes answers once the clip has been played, stepped or scrubbed (UI-SPEC item 4).
  const [started, setStarted] = useState(false);
  const onStart = useCallback(() => setStarted(true), []);
  const [checked, setChecked] = useState<PanelAnswer | null>(null);
  // The instant of the reveal, so "Next clip" counts this clip as just played.
  const [checkedAt, setCheckedAt] = useState<string | null>(null);
  const [saveFailed, setSaveFailed] = useState(false);
  const [replay, setReplay] = useState(0);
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
  const revealed = useRef(false);
  // The learner's own file of this moment (D-30): its object URL lives and dies with this player.
  const { local, choose, clear } = useLocalFile();
  const [localFailed, setLocalFailed] = useState(false);
  const onFile = useCallback(
    (file: File) => {
      setLocalFailed(false);
      choose(file);
    },
    [choose],
  );
  const onLocalError = useCallback(() => {
    clear();
    setLocalFailed(true);
  }, [clear]);
  const onBack = useCallback(() => {
    clear();
    setLocalFailed(false);
  }, [clear]);
  const localChange = useRef(onLocalChange);
  localChange.current = onLocalChange;
  const localName = local?.name ?? null;
  useEffect(() => {
    localChange.current?.(localName);
    return () => localChange.current?.(null);
  }, [localName]);

  // Focus moves to the reveal once, when the answer is checked. The host's callback is read through a
  // ref: a lesson frame hands in a new function on every render, and an effect that depended on it would
  // pull focus back to the reveal after every later frame change (WR-02).
  const onRevealedRef = useRef(onRevealed);
  onRevealedRef.current = onRevealed;
  useEffect(() => {
    if (!checked) return;
    revealRef.current?.focus();
    if (!revealed.current) {
      revealed.current = true;
      onRevealedRef.current?.();
    }
  }, [checked]);

  if (!question) return null;

  const check = (answer: PanelAnswer) => {
    if (checked) return;
    const at = clockNow();
    setChecked(answer);
    setCheckedAt(at.toISOString());
    void recordWatchGymAttempt(mission, question, outcomeOf(answer), {
      ms: elapsed(),
      at,
      unit: unitForClip(mode === "session"),
    }).then((saved) => setSaveFailed(!saved));
  };

  const show = () => check({ kind: "shown" });
  const answer = question.answer;
  const answerEntity =
    answer.kind === "pick-player" && scene
      ? scene.entities.find((e) => e.id === answer.entity)
      : undefined;
  const copy = checked
    ? revealCopy(question, checked, answerEntity ? playerLabel(answerEntity) : null)
    : null;
  const embedded = mode === "embedded";
  const onReplay = () => setReplay((n) => n + 1);

  let after: ReactNode = null;
  if (checked && checkedAt) {
    if (mode === "page") {
      after = (
        <PageActions
          next={nextAfter(mission.id, order, lastPlayed ?? new Map(), checkedAt)}
          onReplay={onReplay}
        />
      );
    } else if (mode === "session") {
      const another = onAnother
        ? anotherAfter(mission.id, order, lastPlayed ?? new Map(), checkedAt)
        : null;
      after = (
        <div data-after-reveal="session" className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <Button variant="quiet" onClick={onReplay}>
            {WATCH_AGAIN}
          </Button>
          {onFinish ? (
            <Button variant="primary" data-primary="" onClick={onFinish}>
              {FINISH_SESSION}
            </Button>
          ) : null}
          {another !== null ? (
            <Button variant="quiet" onClick={() => onAnother?.(another)}>
              {ONE_MORE_CLIP}
            </Button>
          ) : null}
        </div>
      );
    } else {
      after = (
        <div data-after-reveal="embedded" className="flex">
          <Button variant="quiet" onClick={onReplay}>
            {WATCH_AGAIN}
          </Button>
        </div>
      );
    }
  }

  return (
    <div
      data-watch-gym-player={mode}
      data-mission={mission.id}
      data-clip-started={started ? "true" : "false"}
      className={GRID[mode]}
    >
      <div
        className={
          embedded ? "min-w-0" : "md:col-span-2 lg:col-span-1 lg:col-start-2 lg:row-start-1"
        }
      >
        <MissionCard
          question={question.prompt}
          watch={mission.watch}
          headingLevel={embedded ? 3 : 2}
        />
      </div>
      <div className={embedded ? "min-w-0" : "min-w-0 lg:col-start-1 lg:row-span-2 lg:row-start-1"}>
        <div className="flex min-w-0 flex-col gap-4">
          <ClipStage
            clip={clip}
            onStart={onStart}
            reveal={reveal}
            replay={replay}
            local={local}
            onLocalError={onLocalError}
            hideReadout={mode === "session"}
          />
          {mission.local ? (
            <LocalFileBlock
              hint={mission.local}
              local={local}
              failed={localFailed}
              onFile={onFile}
              onBack={onBack}
            />
          ) : null}
        </div>
      </div>
      <div
        className={`flex min-w-0 flex-col gap-4${embedded ? "" : " lg:col-start-2 lg:row-start-2"}`}
      >
        <PitchPanel
          question={question}
          scene={scene}
          started={started}
          checked={checked}
          onCheck={check}
          onShow={show}
          checkVariant={embedded ? "quiet" : "primary"}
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
        {after}
        <p data-reveal-live="" aria-live="polite" className="sr-only">
          {copy ? revealLines(copy).join(" ") : ""}
        </p>
      </div>
    </div>
  );
}
