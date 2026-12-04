// `pitch-size` (07 D-05, 07-UI-SPEC "pitch-size interaction"): the learner drags the corner of a real
// pitch inside a fixed 120 x 90 m frame, or types the two lengths in the steppers; both drive one
// value, the pitch `{ length, width }` in whole metres inside the Law 1 polygon, and a readout says
// whether that size is allowed under Law 1, for international matches and against Premier League
// Rule K.17. Everything on screen is a pure function of that one value (Inkworks rule 1): the field,
// the markings from `pitchGeometry(length, width)`, the handle, the zones and the readout. The
// thresholds live in model.ts and the walker oracle imports the same functions.
//
// The frame never rescales while the learner drags (Pitfall 6): the pitch is anchored at the frame's
// origin corner (top-left horizontal, bottom-left vertical) and the handle sits on the opposite
// corner at (length, width). The live region speaks on a drag release, a settled run of arrow
// presses or a stepper commit, never during a drag.
//
// Done when the value has moved away from `start`. Display mode (`mode: "display"`) draws the same
// board with dashed size outlines and their chips, no handle, steppers or readout, and reports done
// once on mount. The board itself is `PitchSizeBoard` (Board.tsx), reused by `<SizeStill>` (ADR 0016).
import { useLayoutEffect, useRef, useState } from "react";
import { useStageWidth } from "../../content/mdx/SceneStill.tsx";
import { unitsPerPx } from "../../pitch/glyphs/glyphSize.ts";
import { CornerHandleShape } from "../../pitch/glyphs/SizeGlyphs.tsx";
import { usePitch } from "../../pitch/Pitch.tsx";
import { TouchDragAid } from "../../pitch/TouchDragAid.tsx";
import { useDraggableEntity } from "../../pitch/useDraggableEntity.ts";
import { autoOrientation, type Pt } from "../../pitch/view.ts";
import { NumberInput } from "../../ui/Field.tsx";
import { CheckIcon, CrossIcon } from "../../ui/icons/index.tsx";
import type { PitchSizeProps } from "../schemas.ts";
import type { InteractionComponentProps } from "../types.ts";
import { PitchSizeBoard } from "./Board.tsx";
import {
  announcement,
  clampSize,
  constrainCorner,
  FRAME,
  handleName,
  internationalLine,
  k17Line,
  LAW1,
  law1Line,
  nextSize,
  readout,
  type PitchSize as Size,
  sizeLabel,
} from "./model.ts";

const DEFAULT_START: Size = { length: 90, width: 45 };

/** The invisible hit area around the corner handle, in screen pixels (a 44 px target). */
const HIT_PX = 44;
/** What the learner typed that sits outside the Law 1 range: kept on screen until the field commits. */
type Draft = { length?: number; width?: number };

function Line({ ok, children }: { ok: boolean; children: string }) {
  return (
    <span className="flex items-start gap-2">
      {ok ? <CheckIcon className="mt-0.5 size-4" /> : <CrossIcon className="mt-0.5 size-4" />}
      <span className="min-w-0">{children}</span>
    </span>
  );
}

/**
 * The draggable corner at (length, width): a focusable group with the visible handle glyph, a focus
 * ring and a 44 px hit area, in the interaction layer of the pitch (03-09). Pointer capture goes
 * through the inverse of the canonical-root matrix, so the same code is right in both orientations;
 * arrows nudge 1 m (Shift 5 m) in screen directions. Every drag and nudge result passes
 * `constrainCorner`, so the handle can only sit on the Law 1 polygon.
 */
function CornerHandle({
  size,
  snap,
  onMove,
  onEnd,
}: {
  size: Size;
  snap: number;
  onMove: (p: Pt) => void;
  onEnd: (p: Pt) => void;
}) {
  const { view } = usePitch();
  const u = unitsPerPx(view.pxPerMetre);
  const binding = useDraggableEntity({
    position: { x: size.length, y: size.width },
    view,
    // The handle can travel anywhere in the frame; `constrain` narrows that to the Law 1 polygon.
    pitch: { length: FRAME.length, width: FRAME.width },
    runoff: 0,
    constrain: (p) => constrainCorner(p, snap),
    onMove,
    onEnd,
  });
  const half = 11 * u;
  const x = size.length;
  const y = size.width;
  const ring = (extra: number) => ({
    x: x - half - extra * u,
    y: y - half - extra * u,
    width: 2 * half + 2 * extra * u,
    height: 2 * half + 2 * extra * u,
  });
  return (
    // A group, not a button: Enter and Space do nothing here, only arrows and Escape do.
    // biome-ignore lint/a11y/noInteractiveElementToNoninteractiveRole: a focus target that names itself and carries instructions, in an SVG
    // biome-ignore lint/a11y/useSemanticElements: SVG has no fieldset; the group is the focus target
    <g
      data-draggable=""
      data-pitch-corner=""
      tabIndex={0}
      role="group"
      aria-roledescription="draggable pitch corner"
      aria-label={handleName(size)}
      onKeyDown={binding.onKeyDown}
    >
      <rect
        data-focus-ring="inner"
        {...ring(2)}
        rx={4 * u}
        fill="none"
        stroke="var(--label-bg)"
        strokeWidth={2}
        vectorEffect="non-scaling-stroke"
        pointerEvents="none"
      />
      <rect
        data-focus-ring="outer"
        {...ring(4)}
        rx={5 * u}
        fill="none"
        stroke="var(--ink)"
        strokeWidth={2}
        vectorEffect="non-scaling-stroke"
        pointerEvents="none"
      />
      <CornerHandleShape x={x} y={y} u={u} />
      <rect
        data-hit=""
        x={x - (HIT_PX / 2) * u}
        y={y - (HIT_PX / 2) * u}
        width={HIT_PX * u}
        height={HIT_PX * u}
        fill="none"
        pointerEvents="all"
        style={{ cursor: binding.dragging ? "grabbing" : "grab", touchAction: "none" }}
        {...binding.hit}
      />
      {binding.lifted ? <TouchDragAid x={x} y={y} /> : null}
    </g>
  );
}

export default function PitchSize({ props, onDone }: InteractionComponentProps<PitchSizeProps>) {
  const start = props.start ?? DEFAULT_START;
  const snap = props.snap ?? 1;
  const interactive = (props.mode ?? "interactive") === "interactive";
  // The size the board opens at. "Moved" compares with this, never the raw `start`, so a start the clamp
  // or the snap changes cannot finish the task on mount (WR-A-02).
  const origin = clampSize(start, snap);
  const [size, setSizeState] = useState<Size>(origin);
  const [draft, setDraft] = useState<Draft>({});
  // What the live region says: set on a drag release, a settled run of arrows or a stepper commit.
  const [announced, setAnnounced] = useState("");
  const sizeRef = useRef(size);
  const called = useRef(false);
  const [stageRef, stageWidth] = useStageWidth(720);
  const orientation = autoOrientation(stageWidth);
  const moved = size.length !== origin.length || size.width !== origin.width;
  const done = interactive ? moved : true;

  const setSize = (next: Size) => {
    sizeRef.current = next;
    setSizeState(next);
  };

  // A layout effect, so the step CTA appears in the same commit as data-done (no frame between).
  useLayoutEffect(() => {
    if (!done || called.current) return;
    called.current = true;
    onDone();
  }, [done, onDone]);

  if (!interactive) {
    return (
      <div
        ref={stageRef}
        data-pitch-size=""
        data-mode="display"
        data-done="true"
        data-orientation={orientation}
        className="flex w-full min-w-0 flex-col gap-2"
      >
        <PitchSizeBoard
          size={size}
          outlines={props.bounds ?? []}
          title="Pitch size limits"
          orientation={orientation}
        />
      </div>
    );
  }

  const change = (field: keyof Size) => (value: number | null) => {
    if (value === null) return;
    const next = nextSize(sizeRef.current, { ...sizeRef.current, [field]: value }, snap);
    setSize(next);
    // A typed value outside the range stays in the box until the field commits, so typing "105"
    // is not rewritten to "90" at the first key.
    setDraft((prev) => ({ ...prev, [field]: value === next[field] ? undefined : value }));
  };
  const commit = () => {
    setDraft({});
    setAnnounced(announcement(sizeRef.current));
  };

  const moveCorner = (p: Pt) => setSize({ length: p.x, width: p.y });
  const releaseCorner = (p: Pt) => {
    const next = { length: p.x, width: p.y };
    setSize(next);
    setDraft({});
    setAnnounced(announcement(next));
  };

  const verdict = readout(size);
  const widthMax = Math.min(LAW1.width[1], size.length - 1);

  return (
    <div
      ref={stageRef}
      data-pitch-size=""
      data-done={done ? "true" : undefined}
      data-length={size.length}
      data-width={size.width}
      data-orientation={orientation}
      className="flex w-full min-w-0 flex-col gap-4"
    >
      {props.prompt ? <p className="text-body text-ink">{props.prompt}</p> : null}
      <PitchSizeBoard
        size={size}
        zones
        handle={<CornerHandle size={size} snap={snap} onMove={moveCorner} onEnd={releaseCorner} />}
        title="Drag the corner to change the size"
        orientation={orientation}
      />
      <div className="grid min-w-0 grid-cols-1 gap-4 min-[480px]:grid-cols-2">
        <NumberInput
          label="Touchline length (m)"
          value={draft.length ?? size.length}
          onValueChange={change("length")}
          onValueCommit={commit}
          min={LAW1.length[0]}
          max={LAW1.length[1]}
          step={snap}
        />
        <NumberInput
          label="Goal line length (m)"
          value={draft.width ?? size.width}
          onValueChange={change("width")}
          onValueCommit={commit}
          min={LAW1.width[0]}
          max={widthMax}
          step={snap}
        />
      </div>
      <div data-interaction-readout="" className="text-label">
        <span
          data-readout-size=""
          className="block font-mono text-body font-semibold tabular-nums text-ink"
        >
          {sizeLabel(size)}
        </span>
        <span className="mt-1 flex flex-col gap-1">
          <Line ok={verdict.law1.allowed}>{law1Line(size)}</Line>
          <Line ok={verdict.international.allowed}>{internationalLine(size)}</Line>
          <Line ok={verdict.k17.matches}>{k17Line(size)}</Line>
        </span>
      </div>
      <p data-readout-announcement="" role="status" aria-live="polite" className="sr-only">
        {announced}
      </p>
    </div>
  );
}
