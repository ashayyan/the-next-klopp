// `loop-steps` (07-17, D-15, 07-UI-SPEC "Loop lesson" and V4): the Lesson Loop drawn as eight marks
// clockwise from 12 o'clock. One driver value, the stage index 0-7 (Inkworks rule 1), decides the
// whole picture: which mark is the filled 16 px ink disc, which name is Label 600, and which screen
// of the golden lesson the stage card shows. Previous stage and Next stage step, the 8-stop Stage
// slider scrubs and Play advances one stage every 3 s (1x) or 6 s (1/2) and stops at Connect it.
// The drawing opens at Hook with nothing moving. The task is done once every stage has been shown.
//
// The stages and their order come from the runtime (model.ts reads stages.ts), so the diagram can
// never disagree with the real Lesson Loop. The current mark moves over `--duration-ui`, which the
// global reduced-motion rule sets to 0 ms (index.css); the play timer is not a motion, so it keeps
// its interval. A polite live region names the stage after a step, a rested scrub or a pause.
//
// Already keyboard and screen-reader complete (buttons, one slider, a live region), so the registry
// gives it no separate text version.
import { useEffect, useLayoutEffect, useReducer, useRef, useState } from "react";
import { useStageWidth } from "../../content/mdx/SceneStill.tsx";
import { PauseIcon, PlayIcon } from "../../scene/playback/icons.tsx";
import { Button } from "../../ui/Button.tsx";
import { ChevronIcon } from "../../ui/icons/index.tsx";
import { Segmented } from "../../ui/Segmented.tsx";
import { Slider } from "../../ui/Slider.tsx";
import type { LoopStepsProps } from "../schemas.ts";
import type { InteractionComponentProps } from "../types.ts";
import {
  allStagesSeen,
  CURRENT_RADIUS,
  clampStage,
  goTo,
  LAST_STAGE,
  type LoopLayout,
  type LoopSpeed,
  type LoopState,
  MARK_RADIUS,
  nextStage,
  pause,
  play,
  playIntervalMs,
  previousStage,
  REVIEWS_LABEL,
  STAGE_COUNT,
  STAGE_NAMES,
  START_STATE,
  setSpeed,
  stageAnnouncement,
  stageLayout,
  tick,
} from "./model.ts";
import { StageCard } from "./StageCard.tsx";

type Action =
  | { type: "go"; stage: number }
  | { type: "play" }
  | { type: "pause" }
  | { type: "tick"; from: number }
  | { type: "speed"; speed: LoopSpeed };

function reduce(state: LoopState, action: Action): LoopState {
  switch (action.type) {
    case "go":
      return goTo(state, action.stage);
    case "play":
      return play(state);
    case "pause":
      return pause(state);
    case "tick":
      // A timer armed on another stage is stale: only the one for this stage moves it on.
      return action.from === state.stage ? tick(state) : state;
    case "speed":
      return setSpeed(state, action.speed);
  }
}

const SPEED_OPTIONS = [
  { value: "0.5", label: "1/2" },
  { value: "1", label: "1x" },
] as const;

/** The drawing: arcs, bracket, Reviews branch, eight marks, their names and the current mark. */
function LoopDiagram({ layout, stage }: { layout: LoopLayout; stage: number }) {
  const { marks, arcs, bracket, nextLesson, reviews } = layout;
  const current = marks[stage];
  const label = `Lesson Loop diagram, stage ${stage + 1} of ${STAGE_COUNT}: ${STAGE_NAMES[stage]}`;
  return (
    <svg
      role="img"
      aria-label={label}
      viewBox={`0 0 ${layout.width} ${layout.height}`}
      width="100%"
      style={{ maxWidth: layout.width, fontSize: 14 }}
      className="block"
      data-loop-diagram=""
    >
      <title>{label}</title>
      <desc>
        {`${STAGE_NAMES.join(", ")}. Predict and Reveal are one step on the rail. After Connect it the next lesson starts. Lock it in also leads to Reviews, which come back on later days.`}
      </desc>

      {arcs.map((arc) => (
        <g key={arc.d} className="stroke-control-border">
          <path
            d={arc.d}
            fill="none"
            strokeWidth={1.5}
            strokeDasharray={arc.dashed ? "5 4" : undefined}
          />
          <polygon points={arc.head} strokeWidth={0} className="fill-control-border" />
        </g>
      ))}

      <g className="stroke-control-border" fill="none">
        <path d={bracket.d} strokeWidth={2} strokeLinejoin="round" />
        <path d={bracket.leader} strokeWidth={1} />
      </g>
      <g data-loop-bracket="">
        {bracket.note.lines.map((line) => (
          <text
            key={line.text}
            x={line.x}
            y={line.y}
            textAnchor={line.anchor}
            className="fill-ink-muted"
          >
            {line.text}
          </text>
        ))}
      </g>

      <g data-loop-next-lesson="">
        {nextLesson.lines.map((line) => (
          <text
            key={line.text}
            x={line.x}
            y={line.y}
            textAnchor={line.anchor}
            className="fill-ink-muted"
          >
            {line.text}
          </text>
        ))}
      </g>

      <g data-loop-reviews="">
        <path
          d={reviews.branch}
          fill="none"
          strokeWidth={2}
          strokeLinecap="round"
          strokeDasharray="0.1 5"
          className="stroke-ink-muted"
        />
        <rect
          x={reviews.mark.x - 5}
          y={reviews.mark.y - 5}
          width={10}
          height={10}
          rx={2}
          fill="none"
          strokeWidth={1.5}
          className="stroke-ink-muted"
        />
        <text
          x={reviews.label.lines[0]?.x}
          y={reviews.label.lines[0]?.y}
          textAnchor="middle"
          className="fill-ink font-semibold"
        >
          {REVIEWS_LABEL}
        </text>
        {reviews.note.lines.map((line) => (
          <text
            key={line.text}
            x={line.x}
            y={line.y}
            textAnchor={line.anchor}
            className="fill-ink-muted"
          >
            {line.text}
          </text>
        ))}
      </g>

      {marks.map((mark) => (
        <g key={mark.name}>
          <circle
            cx={mark.x}
            cy={mark.y}
            r={MARK_RADIUS}
            strokeWidth={1.5}
            className="fill-surface-page stroke-ink-muted"
          />
          <text
            x={mark.labelX}
            y={mark.labelY}
            textAnchor={mark.anchor}
            data-loop-stage-name={mark.index === stage ? "current" : undefined}
            className={mark.index === stage ? "fill-ink font-semibold" : "fill-ink-muted"}
          >
            {mark.name}
          </text>
        </g>
      ))}

      {current ? (
        <g
          data-loop-current=""
          style={{
            transform: `translate(${current.x}px, ${current.y}px)`,
            transition: "transform var(--duration-ui) var(--ease-ui)",
          }}
        >
          <circle r={CURRENT_RADIUS} className="fill-ink" />
        </g>
      ) : null}
    </svg>
  );
}

/** The stage a rested scrub, a step or a pause names, after a short rest so a drag is not read out. */
function useAnnouncement(stage: number, playing: boolean): string {
  const [said, setSaid] = useState("");
  const first = useRef(true);
  const wasPlaying = useRef(false);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const id = setTimeout(() => setSaid(stageAnnouncement(stage)), 250);
    return () => clearTimeout(id);
  }, [stage]);
  useEffect(() => {
    if (wasPlaying.current && !playing && stage < LAST_STAGE) {
      setSaid(`Paused. ${stageAnnouncement(stage)}`);
    }
    wasPlaying.current = playing;
  }, [playing, stage]);
  return said;
}

export default function LoopSteps({ props, onDone }: InteractionComponentProps<LoopStepsProps>) {
  const [state, dispatch] = useReducer(reduce, START_STATE);
  const [stageRef, width] = useStageWidth(720);
  const layout = stageLayout(width);
  const { stage, playing, speed } = state;
  const done = allStagesSeen(state);
  const said = useAnnouncement(stage, playing);

  // Play: one timer per stage; it ends on arriving at Connect it (the reducer stops play there).
  useEffect(() => {
    if (!playing) return;
    const id = setTimeout(() => dispatch({ type: "tick", from: stage }), playIntervalMs(speed));
    return () => clearTimeout(id);
  }, [playing, stage, speed]);

  // A layout effect, so the step CTA appears in the same commit as `data-done`.
  const called = useRef(false);
  useLayoutEffect(() => {
    if (!done || called.current) return;
    called.current = true;
    onDone();
  }, [done, onDone]);

  return (
    <div
      data-loop-steps=""
      data-stage={stage}
      data-stage-name={STAGE_NAMES[stage]}
      data-playing={playing ? "true" : undefined}
      data-done={done ? "true" : undefined}
      className="@container w-full min-w-0"
    >
      <div className="grid min-w-0 gap-6 @min-[40rem]:grid-cols-[minmax(0,1fr)_15rem] @min-[40rem]:items-start">
        <div className="flex min-w-0 flex-col gap-4">
          <div ref={stageRef} className="min-w-0">
            <LoopDiagram layout={layout} stage={stage} />
          </div>
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="quiet"
                disabled={stage === 0}
                onClick={() => dispatch({ type: "go", stage: previousStage(stage) })}
              >
                <ChevronIcon className="rotate-180" />
                Previous stage
              </Button>
              <Button
                variant="quiet"
                disabled={stage === LAST_STAGE}
                onClick={() => dispatch({ type: "go", stage: nextStage(stage) })}
              >
                Next stage
                <ChevronIcon />
              </Button>
              {/* Playback, not the screen's primary action: like the scene PlaybackBar it is an accent
                  fill with no data-variant="primary", so the step's Continue stays the one primary. */}
              <button
                type="button"
                data-fill-edge="always"
                disabled={!playing && stage === LAST_STAGE}
                onClick={() => dispatch({ type: playing ? "pause" : "play" })}
                className="inline-flex min-h-11 min-w-11 cursor-pointer select-none items-center justify-center gap-2 rounded-md border-2 border-transparent bg-accent px-6 text-label font-semibold text-accent-ink outline-offset-2 transition-[opacity,transform,translate] duration-(--duration-ui) ease-(--ease-ui) hov:bg-accent-strong act:translate-y-px fv:outline-2 fv:outline-focus-ring disabled:cursor-not-allowed disabled:opacity-50"
              >
                {playing ? <PauseIcon /> : <PlayIcon />}
                {playing ? "Pause" : "Play"}
              </button>
              <Segmented<"0.5" | "1">
                label="Speed"
                options={SPEED_OPTIONS}
                value={speed === 1 ? "1" : "0.5"}
                onValueChange={(next) => dispatch({ type: "speed", speed: next === "1" ? 1 : 0.5 })}
              />
            </div>
            <Slider
              label="Stage"
              min={1}
              max={STAGE_COUNT}
              step={1}
              value={stage + 1}
              onValueChange={(value) => dispatch({ type: "go", stage: clampStage(value - 1) })}
            />
          </div>
        </div>
        <StageCard props={props} stage={stage} />
      </div>
      <p data-loop-announcement="" role="status" aria-live="polite" className="sr-only">
        {said}
      </p>
    </div>
  );
}
