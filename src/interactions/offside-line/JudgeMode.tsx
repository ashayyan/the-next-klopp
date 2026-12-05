// `offside-line` judge mode (08.1-16, UI-SPEC "Judge mode"): four authored frames frozen at
// "Ball played", answered as ordinary choice items. Expected verdicts always come from the model
// through `caseAtTime`; this component never copies a Law threshold or hardcodes an answer. State
// lives in the lesson-visit memory, so the Text version switch keeps the same assessment.
import { Radio as BaseRadio } from "@base-ui/react/radio";
import { RadioGroup as BaseRadioGroup } from "@base-ui/react/radio-group";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { useDataRef } from "../../content/data.ts";
import { useStageWidth } from "../../content/mdx/SceneStill.tsx";
import { InkTrace } from "../../inkworks/InkTrace.tsx";
import { discDiameter, unitsPerPx } from "../../pitch/glyphs/glyphSize.ts";
import {
  BallPlayedGlyph,
  LeadingPartGlyph,
  OffsideAttackerGlyph,
  OffsideLineGlyph,
} from "../../pitch/glyphs/LawGlyphs.tsx";
import { SceneLayer } from "../../pitch/glyphs/SceneLayer.tsx";
import { describeScene } from "../../pitch/legend/glyphIds.ts";
import { Pitch, usePitch } from "../../pitch/Pitch.tsx";
import { autoOrientation } from "../../pitch/view.ts";
import { createSampler } from "../../scene/playback/sample.ts";
import type { Scene } from "../../scene/schema.ts";
import { parseScene } from "../../scene/validate.ts";
import { Button } from "../../ui/Button.tsx";
import { CheckIcon, CrossIcon } from "../../ui/icons/index.tsx";
import {
  QuizOptionFace,
  type QuizOptionState,
  quizOptionClassName,
} from "../../ui/lesson/QuizOption.tsx";
import { Surface } from "../../ui/Surface.tsx";
import { useAnswerTimer } from "../answerTimer.ts";
import { SceneLegend } from "../SceneLegend.tsx";
import { SceneLoader } from "../scene-playback/ScenePlayback.tsx";
import type { OffsideLineProps } from "../schemas.ts";
import type { InteractionComponentProps } from "../types.ts";
import { fromDm, type JudgeVerdict, judgeVerdict, positionVerdict } from "./model.ts";
import { caseAtTime } from "./sceneCase.ts";

export const JUDGE_OPTIONS = [
  { id: "onside", label: "Onside" },
  { id: "offside-position-only", label: "Offside position only" },
  { id: "offside-offence", label: "Offside offence" },
] as const;

const ERROR_COPY =
  "The scene didn’t load: the data file is missing or invalid. Run npm run data, then reload this page.";
const STATE_KEY_PREFIX = "offside-line:judge:";

export interface JudgeFrameAnswer {
  selected: string | null;
  checked: boolean;
  correct: boolean;
  error?: boolean;
  caseLine?: string;
}

export interface JudgeState {
  frame: number;
  answers: JudgeFrameAnswer[];
  complete: boolean;
}

export function initialJudgeState(count: number): JudgeState {
  return {
    frame: 0,
    answers: Array.from({ length: count }, () => ({
      selected: null,
      checked: false,
      correct: false,
    })),
    complete: false,
  };
}

function cleanState(value: unknown, count: number): JudgeState | null {
  if (!value || typeof value !== "object") return null;
  const candidate = value as Partial<JudgeState>;
  if (!Array.isArray(candidate.answers) || candidate.answers.length !== count) return null;
  if (typeof candidate.frame !== "number" || candidate.frame < 0 || candidate.frame >= count) {
    return null;
  }
  return {
    frame: Math.floor(candidate.frame),
    complete: candidate.complete === true,
    answers: candidate.answers.map((answer) => ({
      selected: typeof answer?.selected === "string" ? answer.selected : null,
      checked: answer?.checked === true,
      correct: answer?.correct === true,
      error: answer?.error === true,
      caseLine: typeof answer?.caseLine === "string" ? answer.caseLine : undefined,
    })),
  };
}

function useJudgeState(stepId: string, count: number, visit: Map<string, unknown>) {
  const key = `${STATE_KEY_PREFIX}${stepId}`;
  const [state, setState] = useState(
    () => cleanState(visit.get(key), count) ?? initialJudgeState(count),
  );
  useEffect(() => {
    visit.set(key, state);
  }, [key, state, visit]);
  return [state, setState] as const;
}

/** Choosing an option clears the pick-first error; after checking the frame is frozen. */
export function selectJudgeOption(state: JudgeState, id: string): JudgeState {
  const answers = state.answers.slice();
  const current = answers[state.frame];
  if (!current || current.checked || state.complete) return state;
  answers[state.frame] = { ...current, selected: id, error: false };
  return { ...state, answers };
}

/** Check the current frame once against the model verdict. The last check completes the assessment. */
export function checkJudgeFrame(
  state: JudgeState,
  expected: string,
  caseLine = "",
): { state: JudgeState; done: boolean } {
  const answers = state.answers.slice();
  const current = answers[state.frame];
  if (!current || current.checked) return { state, done: false };
  if (current.selected === null) {
    answers[state.frame] = { ...current, error: true };
    return { state: { ...state, answers }, done: false };
  }
  answers[state.frame] = {
    ...current,
    checked: true,
    error: false,
    correct: current.selected === expected,
    caseLine,
  };
  return {
    state: { ...state, answers, complete: state.frame === state.answers.length - 1 },
    done: true,
  };
}

/** Move to the next frame; calling it on the last frame closes the assessment defensively. */
export function nextJudgeFrame(state: JudgeState): JudgeState {
  if (state.frame >= state.answers.length - 1) return { ...state, complete: true };
  return { ...state, frame: state.frame + 1 };
}

/** The UI-SPEC case line, from the model position case and involvement. */
export function judgeCaseLine(
  positionCase: string,
  verdict: JudgeVerdict,
  involvement: string,
): string {
  if (positionCase === "level") return "Level: onside.";
  if (verdict === "onside") return "Onside.";
  if (verdict === "offside-position-only") return "Offside position, but he stays out of it.";
  if (involvement === "blocks-view") return "Offside offence: interfering with an opponent.";
  if (involvement === "plays-ball") return "Offside offence: interfering with play.";
  return "Offside offence: gaining an advantage.";
}

type Frame = NonNullable<OffsideLineProps["frames"]>[number];

const EMPTY_FRAME: Frame = {
  itemId: "missing-frame",
  scene: "authored:missing-frame",
  t: 0,
  // biome-ignore lint/suspicious/noThenProperty: a frame narration field of the Law content, never a Promise
  then: "",
  description: "",
  involvement: "stays-out",
};

interface JudgeCase {
  status: "loading" | "error" | "ready";
  lineDm?: number;
  verdict?: JudgeVerdict;
  caseLine?: string;
}

function useJudgeCase(sceneRef: string | undefined, frame: Frame, attacker: string): JudgeCase {
  const state = useDataRef(sceneRef);
  return useMemo(() => {
    if (state === null || state.status === "loading") return { status: "loading" };
    if (state.status !== "ready") return { status: "error" };
    const parsed = parseScene(state.value);
    if (!parsed.ok) return { status: "error" };
    const input = caseAtTime(parsed.scene, attacker, frame.t);
    if (!input) return { status: "error" };
    const positionCase = positionVerdict(input);
    const verdict = judgeVerdict(positionCase, frame.involvement);
    return {
      status: "ready",
      lineDm: input.lineDm,
      verdict,
      caseLine: judgeCaseLine(positionCase, verdict, frame.involvement),
    };
  }, [state, attacker, frame]);
}

function linePath(x: number, width: number): string {
  return `M${x} 0V${width}`;
}

/** The frozen Law layer: orange attacker, chalk ball-played mark and dashed offside line. */
function JudgeLawLayer({
  scene,
  frame,
  attacker,
  lineDm,
  traced,
}: {
  scene: Scene;
  frame: Frame;
  attacker: string;
  lineDm: number;
  traced: boolean;
}) {
  const { view } = usePitch();
  const u = unitsPerPx(view.pxPerMetre);
  const sample = useMemo(() => createSampler(scene)(frame.t, "stepped"), [scene, frame.t]);
  const now = sample.entities.find((entity) => entity.id === attacker);
  const entity = scene.entities.find((item) => item.id === attacker);
  const ballEntity = scene.entities.find((item) => item.type === "ball");
  const ball = ballEntity ? sample.entities.find((item) => item.id === ballEntity.id) : undefined;
  const frontX = now ? now.x + discDiameter(view.pxPerMetre) / 2 : 0;
  return (
    <>
      <OffsideLineGlyph x={fromDm(lineDm)} label="Offside line" />
      {ball ? <BallPlayedGlyph x={ball.x} y={ball.y} /> : null}
      {now ? (
        <g pointerEvents="none">
          <OffsideAttackerGlyph x={frontX} y={now.y} number={entity?.number ?? 9} />
          <LeadingPartGlyph x={frontX} y={now.y} />
        </g>
      ) : null}
      {traced ? (
        <InkTrace
          d={linePath(fromDm(lineDm), scene.pitch.width)}
          phase={`judge-${frame.itemId}`}
          u={u}
        />
      ) : null}
    </>
  );
}

function JudgeStage({
  frame,
  attacker,
  lineDm,
  traced,
  onUnavailable,
}: {
  frame: Frame;
  attacker: string;
  lineDm?: number;
  traced: boolean;
  onUnavailable: () => void;
}) {
  const [stageRef, width] = useStageWidth(720);
  return (
    <div ref={stageRef} data-judge-stage className="flex min-w-0 flex-col gap-2">
      <SceneLoader key={frame.scene} sceneRef={frame.scene} onUnavailable={onUnavailable}>
        {(scene) => (
          <>
            <Pitch
              title={scene.label}
              desc={describeScene(scene)}
              orientation={autoOrientation(width)}
              length={scene.pitch.length}
              width={scene.pitch.width}
            >
              <SceneLayer scene={scene} t={frame.t} mode="stepped" notes="chips" />
              {lineDm === undefined ? null : (
                <JudgeLawLayer
                  scene={scene}
                  frame={frame}
                  attacker={attacker}
                  lineDm={lineDm}
                  traced={traced}
                />
              )}
            </Pitch>
            <SceneLegend scene={scene} />
          </>
        )}
      </SceneLoader>
    </div>
  );
}

function optionLook(
  answer: JudgeFrameAnswer,
  optionId: string,
  expected?: string,
): QuizOptionState {
  if (!answer.checked) return answer.selected === optionId ? "selected" : "idle";
  if (optionId === expected) return "correct";
  if (optionId === answer.selected) return "incorrect";
  return "disabled";
}

function SummaryMarks({
  answers,
  itemIds,
}: {
  answers: readonly JudgeFrameAnswer[];
  itemIds: readonly string[];
}) {
  const matched = answers.filter((answer) => answer.checked && answer.correct).length;
  return (
    <div data-judge-summary className="flex flex-col gap-2">
      <div className="flex gap-2" aria-hidden="true">
        {itemIds.map((itemId, index) => {
          const answer = answers[index];
          return (
            <span
              key={itemId}
              data-judge-mark={answer?.correct ? "matched" : "unmatched"}
              className={`size-4 ${answer?.correct ? "bg-ink" : "border-[1.5px] border-ink bg-transparent"}`}
            />
          );
        })}
      </div>
      <p className="text-label text-ink-muted">{matched} of 4 match the Law.</p>
    </div>
  );
}

export function JudgeModeBody({
  interaction,
  showDescription,
}: {
  interaction: InteractionComponentProps<OffsideLineProps>;
  /** True in the Text version: the authored frame description replaces the pitch. */
  showDescription: boolean;
}) {
  const { props, stepId, visit, onAnswer, onDone } = interaction;
  const frames = props.frames ?? [];
  const attacker = props.attacker ?? "attacking-9";
  const [state, setState] = useJudgeState(stepId, frames.length, visit);
  const frame = frames[state.frame];
  const fallbackFrame = frame ?? frames[0];
  const judgeCase = useJudgeCase(fallbackFrame?.scene, fallbackFrame ?? EMPTY_FRAME, attacker);
  const [unavailable, setUnavailable] = useState(false);
  const elapsed = useAnswerTimer();
  const panelRef = useRef<HTMLDivElement>(null);
  const id = useId();

  const answer = state.answers[state.frame];
  useEffect(() => {
    if (answer?.checked) panelRef.current?.focus();
  }, [answer?.checked]);

  if (frames.length !== 4 || !frame || !answer || judgeCase.status === "error" || unavailable) {
    return (
      <p data-offside-line="error" role="alert" className="text-label">
        {ERROR_COPY}
      </p>
    );
  }

  const expected = judgeCase.verdict;
  const correct = answer.checked && answer.correct;
  const announcement = answer.checked
    ? `${correct ? "Matches the Law." : "Not what the Law says."} ${answer.caseLine ?? ""}`
    : "";

  return (
    <div
      data-offside-line=""
      {...(showDescription ? { "data-offside-line-text": "" } : {})}
      data-version={showDescription ? "text" : "main"}
      data-mode="judge"
      className="flex w-full min-w-0 flex-col gap-4"
    >
      <div className="flex flex-col gap-1">
        <p data-judge-frame-label className="text-label text-ink-muted">
          Frame {state.frame + 1} of 4
        </p>
        <p className="text-label text-ink-muted">Then: {frame.then}</p>
      </div>
      {showDescription ? (
        <p data-judge-description className="max-w-prose text-body text-ink">
          {frame.description}
        </p>
      ) : (
        <JudgeStage
          frame={frame}
          attacker={attacker}
          lineDm={judgeCase.lineDm}
          traced={answer.checked}
          onUnavailable={() => setUnavailable(true)}
        />
      )}
      <BaseRadioGroup
        aria-labelledby={`${id}-question`}
        aria-describedby={answer.error ? `${id}-error` : undefined}
        value={answer.selected}
        onValueChange={(value) => setState((current) => selectJudgeOption(current, String(value)))}
        className="flex max-w-180 flex-col gap-2"
      >
        <p id={`${id}-question`} className="font-semibold text-body text-ink">
          What does the Law say?
        </p>
        {JUDGE_OPTIONS.map((option) => {
          const look = optionLook(answer, option.id, expected);
          return (
            <BaseRadio.Root
              key={option.id}
              value={option.id}
              data-judge-option={option.id}
              readOnly={answer.checked || undefined}
              disabled={answer.checked && look === "disabled" ? true : undefined}
              className={quizOptionClassName(look)}
            >
              <QuizOptionFace label={option.label} state={look} />
            </BaseRadio.Root>
          );
        })}
      </BaseRadioGroup>
      {answer.error ? (
        <p id={`${id}-error`} data-judge-error className="text-danger text-label">
          Pick an answer first.
        </p>
      ) : null}
      {!answer.checked ? (
        <Button
          variant="primary"
          className="self-start"
          onClick={() => {
            if (!expected) return;
            const next = checkJudgeFrame(state, expected, judgeCase.caseLine ?? "");
            setState(next.state);
            if (next.done) {
              const chosen = next.state.answers[state.frame]?.selected;
              if (chosen !== null && chosen !== undefined) {
                onAnswer?.({
                  itemId: frame.itemId,
                  correct: chosen === expected,
                  choiceId: chosen,
                  ms: elapsed(),
                });
              }
              if (state.frame === 3) onDone();
            }
          }}
        >
          Check answer
        </Button>
      ) : null}
      {answer.checked ? (
        <div ref={panelRef} tabIndex={-1} data-judge-feedback className="focus:outline-none">
          <Surface level="panel" className="flex max-w-180 flex-col gap-2 rounded-md px-6 py-4">
            <p
              data-judge-result={correct ? "correct" : "incorrect"}
              className="flex items-center gap-2 font-semibold text-body"
            >
              {correct ? <CheckIcon className="size-4" /> : <CrossIcon className="size-4" />}
              <span>{correct ? "Matches the Law." : "Not what the Law says."}</span>
            </p>
            <p data-judge-case className="text-body">
              {answer.caseLine}
            </p>
            {state.frame < 3 ? (
              <Button
                variant="primary"
                className="self-start"
                onClick={() => setState((current) => nextJudgeFrame(current))}
              >
                Next frame
              </Button>
            ) : null}
          </Surface>
        </div>
      ) : null}
      {state.complete ? (
        <SummaryMarks answers={state.answers} itemIds={frames.map((item) => item.itemId)} />
      ) : null}
      <p data-interaction-readout aria-live="polite" className="sr-only">
        {announcement}
      </p>
    </div>
  );
}

export default function JudgeMode(interaction: InteractionComponentProps<OffsideLineProps>) {
  return <JudgeModeBody interaction={interaction} showDescription={false} />;
}
