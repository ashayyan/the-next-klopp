import { type ReactNode, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useStageWidth } from "../../content/mdx/SceneStill.tsx";
import { circlePath, InkTrace } from "../../inkworks/InkTrace.tsx";
import {
  BallPlayedGlyph,
  LeadingPartGlyph,
  OffsideAttackerGlyph,
  OffsideLineGlyph,
} from "../../pitch/glyphs/LawGlyphs.tsx";
import { PlayerShape } from "../../pitch/glyphs/PlayerGlyph.tsx";
import { Pitch, usePitch } from "../../pitch/Pitch.tsx";
import { TouchDragAid } from "../../pitch/TouchDragAid.tsx";
import { useDraggableEntity } from "../../pitch/useDraggableEntity.ts";
import { autoOrientation, type Orientation } from "../../pitch/view.ts";
import { NumberInput } from "../../ui/Field.tsx";
import { CheckIcon, QuestionIcon } from "../../ui/icons/index.tsx";
import { QuizOption } from "../../ui/lesson/QuizOption.tsx";
import { Segmented } from "../../ui/Segmented.tsx";
import { SceneLegend } from "../SceneLegend.tsx";
import type { OffsideLineProps } from "../schemas.ts";
import type { InteractionComponentProps } from "../types.ts";
import {
  ANNOUNCE_DEBOUNCE_MS,
  CLAMP_DM,
  clampAttacker,
  fromDm,
  nudge,
  PRESETS,
  positionDetail,
  type Restart,
  SNAP_DM,
  toDm,
} from "./model.ts";

const Y = 34;
const RESTARTS = [
  ["throw-in", "Throw-in"],
  ["goal-kick", "Goal kick"],
  ["corner", "Corner kick"],
] as const;

type State = { attackerDm: number; defenderDm: number; ballDm: number; restart: Restart | null };

function initial(props: OffsideLineProps): State {
  const p = PRESETS[props.preset ?? "ahead"];
  return {
    attackerDm: props.start === undefined ? p.attackerDm : toDm(props.start),
    defenderDm: props.defenderX === undefined ? p.opponentsDm[1] : toDm(props.defenderX),
    ballDm: props.ballX === undefined ? p.ballDm : toDm(props.ballX),
    restart: p.restart ?? null,
  };
}

function inputOf(s: State) {
  return {
    attackerDm: s.attackerDm,
    ballDm: s.ballDm,
    opponentsDm: [1040, s.defenderDm],
    restart: s.restart,
  };
}

function restartName(id: Restart): string {
  return RESTARTS.find(([restart]) => restart === id)?.[1].toLowerCase() ?? id;
}

function signedMeters(distanceDm: number): string {
  const abs = (Math.abs(distanceDm) / 10).toFixed(1);
  return distanceDm === 0 ? "0.0" : `${distanceDm > 0 ? "+" : "−"}${abs}`;
}

function distanceWords(distanceDm: number): string {
  const abs = (Math.abs(distanceDm) / 10).toFixed(1);
  if (distanceDm === 0) return "level with the offside line";
  return `${abs} m ${distanceDm > 0 ? "ahead of" : "short of"} the offside line`;
}

export function copyFor(s: State) {
  const d = positionDetail(inputOf(s));
  let heading = "Offside position";
  let icon: "check" | "question" = "question";
  if (d.positionCase === "restart-no-offence" && s.restart) {
    heading = `From a ${restartName(s.restart)}: no offence`;
    icon = "check";
  } else if (d.positionCase !== "offside-position") {
    heading =
      d.positionCase === "in-own-half"
        ? "In own half: onside"
        : d.positionCase === "not-ahead-of-ball"
          ? "Not ahead of the ball: onside"
          : d.positionCase === "level"
            ? "Level: onside"
            : "Short of the offside line: onside";
    icon = "check";
  }
  const abs = (Math.abs(d.distanceDm) / 10).toFixed(1);
  return {
    d,
    heading,
    icon,
    signed: signedMeters(d.distanceDm),
    line:
      d.distanceDm === 0
        ? "Level with the offside line."
        : `${abs} m ${d.distanceDm > 0 ? "ahead of" : "short of"} the offside line.`,
    note: d.armOnly
      ? "The arm is past the line, but arms and hands never count."
      : d.positionCase === "offside-position"
        ? "Being here is not an offence on its own."
        : d.positionCase === "restart-no-offence" && s.restart
          ? `He is in an offside position, but no offence is possible straight from a ${restartName(s.restart)}.`
          : "This position is not an offside position.",
  };
}

function announce(s: State) {
  const c = copyFor(s);
  return `${c.heading}. ${c.line} Ball ${fromDm(s.ballDm).toFixed(1)} m from the goal line. Second-last defender ${fromDm(s.defenderDm).toFixed(1)} m from the goal line.`;
}

function LaneDrag({
  id,
  x,
  children,
  onMove,
  onEnd,
  onDraggingChange,
  label,
  valueText,
  aidText,
}: {
  id: string;
  x: number;
  children: ReactNode;
  onMove: (dm: number) => void;
  onEnd: (dm: number) => void;
  onDraggingChange: (dragging: boolean) => void;
  label: string;
  valueText?: string;
  aidText?: string;
}) {
  const { view } = usePitch();
  const u = 1 / view.pxPerMetre;
  const b = useDraggableEntity({
    position: { x, y: Y },
    view,
    pitch: { length: 105, width: 68 },
    runoff: 0,
    constrain: (p) => ({ x: fromDm(clampAttacker(toDm(p.x))), y: Y }),
    onMove: (p) => onMove(toDm(p.x)),
    onEnd: (p) => onEnd(toDm(p.x)),
    onDragChange: (start) => onDraggingChange(start !== null),
  });
  const keys = (e: React.KeyboardEvent<SVGGElement>) => {
    const moves = [
      "ArrowRight",
      "ArrowUp",
      "ArrowLeft",
      "ArrowDown",
      "PageUp",
      "PageDown",
      "Home",
      "End",
    ];
    if (!moves.includes(e.key)) return b.onKeyDown(e);
    e.preventDefault();
    const next = nudge(toDm(x), e.key, { shiftKey: e.shiftKey });
    onMove(next);
    onEnd(next);
  };
  return (
    <g
      data-draggable=""
      data-offside-draggable={id}
      tabIndex={0}
      role="slider"
      aria-label={label}
      aria-valuemin={CLAMP_DM.min / 10}
      aria-valuemax={CLAMP_DM.max / 10}
      aria-valuenow={x}
      aria-valuetext={valueText ?? `${label}: use the arrow keys to move.`}
      onKeyDown={keys}
    >
      {children}
      <circle
        data-focus-ring="inner"
        cx={x}
        cy={Y}
        r={1 + 2 * u}
        fill="none"
        stroke="var(--label-bg)"
        strokeWidth={2}
        vectorEffect="non-scaling-stroke"
        pointerEvents="none"
      />
      <circle
        data-focus-ring="outer"
        cx={x}
        cy={Y}
        r={1 + 4 * u}
        fill="none"
        stroke="var(--ink)"
        strokeWidth={2}
        vectorEffect="non-scaling-stroke"
        pointerEvents="none"
      />
      <circle
        data-hit=""
        cx={x}
        cy={Y}
        r={22 * u}
        fill="none"
        pointerEvents="all"
        style={{
          cursor: b.dragging ? "grabbing" : "grab",
          touchAction: "none",
          userSelect: "none",
        }}
        {...b.hit}
      />
      {b.lifted ? <TouchDragAid x={x} y={Y} text={aidText} label={id} /> : null}
    </g>
  );
}

function CloseUp({ attackerDm, lineDm }: { attackerDm: number; lineDm: number }) {
  const a = 64;
  const l = 64 + (fromDm(lineDm) - fromDm(attackerDm)) * 72;
  return (
    <figure data-close-up="">
      <svg
        viewBox="0 0 128 96"
        className="h-32 w-full rounded-md border border-control-border bg-surface-panel"
        role="img"
        aria-label="Close-up at the line"
      >
        <line
          x1={l}
          x2={l}
          y1={8}
          y2={82}
          stroke="var(--pitch-line)"
          strokeWidth={2}
          strokeDasharray="8 4"
        />
        <line x1={a} x2={a} y1={16} y2={76} stroke="var(--ink)" strokeWidth={2} />
        <ellipse
          cx={a - 18}
          cy={46}
          rx={18}
          ry={25}
          fill="none"
          stroke="var(--ink)"
          strokeWidth={2}
        />
        <path
          d={`M${a - 8} 28Q${a + 10} 30 ${a + 12} 40M${a - 8} 64Q${a + 10} 62 ${a + 12} 52`}
          fill="none"
          stroke="var(--ink)"
          strokeWidth={2}
          strokeDasharray="4 3"
        />
      </svg>
      <figcaption className="mt-1 text-label text-ink-muted">
        Illustration, not match data.
      </figcaption>
    </figure>
  );
}

interface Controller {
  s: State;
  c: ReturnType<typeof copyFor>;
  lineDm: number;
  moved: boolean;
  spoken: string;
  tracePhase: string | null;
  stageRef: React.RefObject<HTMLDivElement | null>;
  width: number;
  orientation: Orientation;
  setDragging: (dragging: boolean) => void;
  setPart: (part: "attackerDm" | "defenderDm" | "ballDm", dm: number, end?: boolean) => void;
  chooseRestart: (restart: Restart | null) => void;
}

export function usePositionMode(props: OffsideLineProps, onDone: () => void): Controller {
  const start = initial(props);
  const [s, setS] = useState(start);
  const current = useRef(s);
  const [spoken, setSpoken] = useState("");
  const [dragging, setDragging] = useState(false);
  const [tracePhase, setTracePhase] = useState<string | null>(null);
  const called = useRef(false);
  const [stageRef, width] = useStageWidth(720);
  const c = copyFor(s);
  const lineDm = c.d.lineDm;
  const moved = s.attackerDm !== start.attackerDm;
  const orientation = autoOrientation(width);

  useLayoutEffect(() => {
    if (!moved || called.current) return;
    called.current = true;
    onDone();
  }, [moved, onDone]);

  useEffect(() => {
    if (dragging) return;
    const t = window.setTimeout(() => setSpoken(announce(s)), ANNOUNCE_DEBOUNCE_MS);
    return () => window.clearTimeout(t);
  }, [s, dragging]);

  const commit = (next: State, end: boolean) => {
    const before = copyFor(current.current).heading;
    current.current = next;
    setS(next);
    if (!end) return;
    const after = copyFor(next).heading;
    if (after !== before) setTracePhase(after);
  };

  const setPart: Controller["setPart"] = (part, dm, end = false) => {
    commit({ ...current.current, [part]: clampAttacker(dm) }, end);
  };
  const chooseRestart = (restart: Restart | null) => {
    commit({ ...current.current, restart }, true);
  };

  return {
    s,
    c,
    lineDm,
    moved,
    spoken,
    tracePhase,
    stageRef,
    width,
    orientation,
    setDragging,
    setPart,
    chooseRestart,
  };
}

function rootAttributes(p: Controller) {
  return {
    "data-done": p.moved ? "true" : undefined,
    "data-verdict": p.c.d.positionCase,
    "data-attacker-dm": p.s.attackerDm,
    "data-defender-dm": p.s.defenderDm,
    "data-ball-dm": p.s.ballDm,
    "data-orientation": p.orientation,
  } as const;
}

function Readout({ c }: { c: ReturnType<typeof copyFor> }) {
  return (
    <div
      data-interaction-readout=""
      className="rounded-md bg-surface-highlight p-4 min-[768px]:p-6"
    >
      <h3 className="flex items-center gap-2 font-semibold text-heading text-ink">
        {c.icon === "check" ? (
          <CheckIcon className="size-5 pointer-events-none" />
        ) : (
          <QuestionIcon className="size-5 pointer-events-none" />
        )}
        {c.heading}
      </h3>
      <p
        className="mt-3 font-mono text-display font-semibold tabular-nums text-ink"
        aria-hidden="true"
      >
        {c.signed} <span className="ml-1 font-sans text-label font-normal">m</span>
      </p>
      <p className="mt-1 text-label text-ink">{c.line}</p>
      <p className="mt-1 text-label text-ink-muted">{c.note}</p>
      <p className="mt-2 text-label text-ink-muted">
        Law 11, IFAB Laws of the Game 2026/27. Positions snap to 10 cm.
      </p>
    </div>
  );
}

function RestartControl({ p }: { p: Controller }) {
  const options = [
    { id: null, value: "open", label: "Open play" } as const,
    ...RESTARTS.map(([id, label]) => ({ id, value: id as string, label })),
  ];
  if (p.width >= 480) {
    return (
      <div data-restart-control="">
        <Segmented
          label="Restart"
          options={options}
          value={p.s.restart ?? "open"}
          onValueChange={(value) =>
            p.chooseRestart(options.find((r) => r.value === value)?.id ?? null)
          }
        />
      </div>
    );
  }
  return (
    <div
      data-restart-control=""
      className="flex flex-col gap-2"
      role="radiogroup"
      aria-label="Restart"
    >
      {options.map((r) => (
        <QuizOption
          key={r.value}
          label={r.label}
          state={p.s.restart === r.id ? "selected" : "idle"}
          onSelect={() => p.chooseRestart(r.id)}
        />
      ))}
    </div>
  );
}

function Controls({ props, p }: { props: OffsideLineProps; p: Controller }) {
  const dx = fromDm(p.s.defenderDm);
  const bx = fromDm(p.s.ballDm);
  const free = props.preset === "free";
  const restartUi = free || props.preset === "restart";
  const step = (v: number | null) =>
    v !== null && p.setPart("attackerDm", p.lineDm + toDm(v), true);
  return (
    <>
      <div className="grid grid-cols-1 gap-4 min-[768px]:grid-cols-2">
        <NumberInput
          label="Metres ahead of the offside line"
          value={Number((p.c.d.distanceDm / 10).toFixed(1))}
          onValueChange={step}
          onValueCommit={step}
          min={(CLAMP_DM.min - p.lineDm) / 10}
          max={(CLAMP_DM.max - p.lineDm) / 10}
          step={SNAP_DM / 10}
        />
        {free ? (
          <>
            <NumberInput
              label="Second-last defender: metres from the goal line"
              value={dx}
              onValueChange={(v) => v !== null && p.setPart("defenderDm", toDm(v), true)}
              min={40}
              max={104}
              step={0.1}
            />
            <NumberInput
              label="Ball: metres from the goal line"
              value={bx}
              onValueChange={(v) => v !== null && p.setPart("ballDm", toDm(v), true)}
              min={40}
              max={104}
              step={0.1}
            />
          </>
        ) : null}
      </div>
      {restartUi ? <RestartControl p={p} /> : null}
    </>
  );
}

function LiveReadout({ spoken }: { spoken: string }) {
  return (
    <p data-readout-announcement="" role="status" aria-live="polite" className="sr-only">
      {spoken}
    </p>
  );
}

export function PositionTextMode({ props, onDone }: InteractionComponentProps<OffsideLineProps>) {
  const p = usePositionMode(props, onDone);
  return (
    <div
      ref={p.stageRef}
      data-offside-line=""
      data-offside-line-text=""
      data-version="text"
      {...rootAttributes(p)}
      className="flex w-full min-w-0 flex-col gap-4"
    >
      {props.prompt ? <p className="text-body text-ink">{props.prompt}</p> : null}
      <Readout c={p.c} />
      <Controls props={props} p={p} />
      <LiveReadout spoken={p.spoken} />
    </div>
  );
}

export default function PositionMode({
  props,
  onDone,
}: InteractionComponentProps<OffsideLineProps>) {
  const p = usePositionMode(props, onDone);
  const x = fromDm(p.s.attackerDm);
  const dx = fromDm(p.s.defenderDm);
  const bx = fromDm(p.s.ballDm);
  const free = props.preset === "free";
  const attackerAid = `ATTACKER ${signedMeters(p.c.d.distanceDm)} M`;
  const attackerValueText = `Attacker: ${distanceWords(p.c.d.distanceDm)}. Use the arrow keys to move.`;

  return (
    <div
      ref={p.stageRef}
      data-offside-line=""
      data-version="main"
      {...rootAttributes(p)}
      className="flex w-full min-w-0 flex-col gap-4"
    >
      {props.prompt ? <p className="text-body text-ink">{props.prompt}</p> : null}
      <Pitch
        crop={{ from: 40, to: 105 }}
        orientation={p.orientation}
        title="Attacking half"
        interactive
      >
        <OffsideLineGlyph x={fromDm(p.lineDm)} label="Offside line" />
        <PlayerShape id="goalkeeper-b" x={104} y={Y} d={2} u={1 / 12} text="1" title="Goalkeeper" />
        {[22, 46, 58].map((y) => (
          <PlayerShape key={y} id="player-b" x={dx} y={y} d={2} u={1 / 12} title="Defender" />
        ))}
        {free ? (
          <LaneDrag
            id="defender"
            x={dx}
            label="Second-last defender"
            onDraggingChange={p.setDragging}
            onMove={(v) => p.setPart("defenderDm", v)}
            onEnd={(v) => p.setPart("defenderDm", v, true)}
          >
            <PlayerShape
              id="player-b"
              x={dx}
              y={Y}
              d={2}
              u={1 / 12}
              text="5"
              title="Second-last defender"
            />
          </LaneDrag>
        ) : (
          <PlayerShape
            id="player-b"
            x={dx}
            y={Y}
            d={2}
            u={1 / 12}
            text="5"
            title="Second-last defender"
          />
        )}
        {free ? (
          <LaneDrag
            id="ball"
            x={bx}
            label="Ball"
            onDraggingChange={p.setDragging}
            onMove={(v) => p.setPart("ballDm", v)}
            onEnd={(v) => p.setPart("ballDm", v, true)}
          >
            <BallPlayedGlyph x={bx} y={Y + 8} />
          </LaneDrag>
        ) : (
          <BallPlayedGlyph x={bx} y={Y + 8} />
        )}
        <LaneDrag
          id="attacker"
          x={x}
          label="Attacker"
          valueText={attackerValueText}
          aidText={attackerAid}
          onDraggingChange={p.setDragging}
          onMove={(v) => p.setPart("attackerDm", v)}
          onEnd={(v) => p.setPart("attackerDm", v, true)}
        >
          <OffsideAttackerGlyph x={x} y={Y} number={9} />
        </LaneDrag>
        <g pointerEvents="none">
          <LeadingPartGlyph x={x} y={Y} />
        </g>
        {p.moved && p.tracePhase ? (
          <InkTrace d={circlePath(x, Y, 2.2)} phase={p.tracePhase} />
        ) : null}
      </Pitch>
      <SceneLegend
        scene={null}
        lawGlyphs={["offside-line", "offside-attacker", "leading-part", "ball-played", "arm-zone"]}
        lead={<p className="text-label text-ink-muted">Illustration, not match data.</p>}
      />
      <div className="grid grid-cols-1 gap-4 min-[768px]:grid-cols-[1fr_14rem]">
        <Readout c={p.c} />
        <CloseUp attackerDm={p.s.attackerDm} lineDm={p.lineDm} />
      </div>
      <Controls props={props} p={p} />
      <LiveReadout spoken={p.spoken} />
    </div>
  );
}
