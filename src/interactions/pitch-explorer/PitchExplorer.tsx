// `pitch-explorer` (08-09, D-11, 08-UI-SPEC "pitch-explorer interaction" and V1): the learner taps a
// Law 1 marking on the Pitch Standard, or steps through them in Law 1 order, and reads its name and
// its sizes in a Rule. One driver value, the selected marking id (Inkworks rule 1): the ink trace on
// the marking, the dimension glyphs and the readout are all a function of it. The sizes come from
// `LAW1` through model.ts, never from props or from this file.
//
// The explorer opens on the first marking with its trace and readout already shown. Previous and Next
// marking and the 8-stop Marking slider step through the list and stop at its ends (nothing wraps);
// a tap on the pitch picks the nearest marking within a 24 px hit stroke (the nearest wins where two
// overlap). Nothing moves on its own. The task is done once every marking has been selected.
//
// The Text version (PitchExplorerFallback.tsx) swaps the controls for a radio list of the marking
// names. It shares the stage, the readout and the state below, so both drive the same value.
import { lazy, Suspense, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Rule } from "../../content/mdx/Rule.tsx";
import { useStageWidth } from "../../content/mdx/SceneStill.tsx";
import { unitsPerPx } from "../../pitch/glyphs/glyphSize.ts";
import { DimensionGlyph } from "../../pitch/glyphs/SizeGlyphs.tsx";
import { Pitch, usePitch } from "../../pitch/Pitch.tsx";
import { autoOrientation, makeView, type Orientation } from "../../pitch/view.ts";
import { Button } from "../../ui/Button.tsx";
import { ChevronIcon } from "../../ui/icons/index.tsx";
import { Slider } from "../../ui/Slider.tsx";
import { SceneLegend } from "../SceneLegend.tsx";
import type { PitchExplorerProps } from "../schemas.ts";
import type { InteractionComponentProps } from "../types.ts";
import {
  announcement,
  HIT_REACH_PX,
  MARKING_IDS,
  type MarkingId,
  markingAtPosition,
  markingPosition,
  nearestMarking,
  readout,
  STAGE,
  segments,
  step,
  traceD,
} from "./model.ts";

// The Inkworks layer (ADR 0021) is its own chunk, loaded only when a board is drawn.
const InkTrace = lazy(() => import("../../inkworks/InkTrace.tsx"));

/** The Law 1 source every figure on this screen comes from (the readout's Rule cites it). */
export const LAW1_SOURCE = "src-ifab-laws-2026-27";

/** Radius, in screen pixels, of the ring that stands for a penalty mark (a dot) when it is traced. */
const MARK_RING_PX = 7;

export interface Explorer {
  order: readonly MarkingId[];
  selected: MarkingId;
  select: (id: MarkingId) => void;
  done: boolean;
}

/**
 * The state both versions share: the order of the stops, the selected marking, and whether every
 * marking has been selected. `onDone` fires once, in a layout effect, so the step's Continue appears
 * in the same commit as `data-done`.
 */
export function useExplorer(props: PitchExplorerProps, onDone: () => void): Explorer {
  const order = props.markings ?? MARKING_IDS;
  const first = props.start && order.includes(props.start) ? props.start : (order[0] ?? "goal");
  const [selected, setSelected] = useState<MarkingId>(first);
  const [seen, setSeen] = useState<ReadonlySet<MarkingId>>(() => new Set([first]));
  const done = order.every((id) => seen.has(id));
  const called = useRef(false);

  useLayoutEffect(() => {
    if (!done || called.current) return;
    called.current = true;
    onDone();
  }, [done, onDone]);

  const select = (id: MarkingId) => {
    if (!order.includes(id)) return;
    setSelected(id);
    setSeen((prev) => (prev.has(id) ? prev : new Set(prev).add(id)));
  };
  return { order, selected, select, done };
}

/**
 * The trace, then the dimension glyphs over it (a value chip is opaque and must stay readable where a
 * marking runs under it): drawn inside the Pitch, a function of `selected` and nothing else.
 */
function MarkingLayer({ selected }: { selected: MarkingId }) {
  const { view } = usePitch();
  const u = unitsPerPx(view.pxPerMetre);
  return (
    <g data-layer="explorer">
      <Suspense fallback={null}>
        <InkTrace d={traceD(selected, MARK_RING_PX * u)} phase={selected} u={u} />
      </Suspense>
      {segments(selected).map((seg) => (
        <DimensionGlyph
          key={`${seg.from.x}-${seg.from.y}-${seg.to.x}-${seg.to.y}`}
          from={seg.from}
          to={seg.to}
          value={seg.value}
          chipAt={seg.chip}
        />
      ))}
    </g>
  );
}

/** The Pitch Standard with the selected marking traced; a tap picks the nearest marking. */
export function ExplorerStage({
  order,
  selected,
  select,
  orientation,
  stageWidth,
}: {
  order: readonly MarkingId[];
  selected: MarkingId;
  select: (id: MarkingId) => void;
  orientation: Orientation;
  stageWidth: number;
}) {
  // The same view the Pitch builds, so a tap's reach in metres is 12 screen pixels at any width.
  const pxPerMetre = useMemo(
    () =>
      makeView({
        length: STAGE.length,
        width: STAGE.width,
        runoff: 3,
        orientation,
        cssWidth: stageWidth,
      }).pxPerMetre,
    [orientation, stageWidth],
  );
  return (
    <div data-explorer-stage="" className="min-w-0">
      <Pitch
        title="Law 1 markings"
        length={STAGE.length}
        width={STAGE.width}
        orientation={orientation}
        initialCssWidth={stageWidth}
        onPitchClick={(p) => {
          const id = nearestMarking(p, HIT_REACH_PX / pxPerMetre, order);
          if (id) select(id);
        }}
      >
        <MarkingLayer selected={selected} />
      </Pitch>
    </div>
  );
}

/** The marking name, its Law 1 sizes and one line on what it is, in a Rule; read out politely. */
export function ExplorerReadout({ selected }: { selected: MarkingId }) {
  const r = readout(selected);
  return (
    <>
      <div data-interaction-readout="" data-readout-marking={selected}>
        <Rule source={LAW1_SOURCE} law="Law 1">
          <h3
            data-readout-name=""
            className="font-display text-heading [font-stretch:var(--font-display-stretch)]"
          >
            {r.name}
          </h3>
          {r.measures.length > 0 ? (
            <ul className="flex flex-col gap-1 text-label">
              {r.measures.map((m) => (
                <li key={m.measure} data-readout-line="">
                  {m.measure}:{" "}
                  <span className="font-mono font-semibold tabular-nums">{m.value}</span> m
                </li>
              ))}
            </ul>
          ) : null}
          <p className="text-label text-ink-muted">{r.note}</p>
        </Rule>
      </div>
      <p data-readout-announcement="" role="status" aria-live="polite" className="sr-only">
        {announcement(selected)}
      </p>
    </>
  );
}

/** What the explorer root carries so the walker oracle and the tests can read it. */
export function explorerAttributes(selected: MarkingId, done: boolean, orientation: Orientation) {
  return {
    "data-pitch-explorer": "",
    "data-marking": selected,
    "data-done": done ? "true" : undefined,
    "data-orientation": orientation,
  } as const;
}

export default function PitchExplorer({
  props,
  onDone,
}: InteractionComponentProps<PitchExplorerProps>) {
  const { order, selected, select, done } = useExplorer(props, onDone);
  const [stageRef, stageWidth] = useStageWidth(720);
  const orientation = autoOrientation(stageWidth);
  const at = order.indexOf(selected);
  const last = order.length - 1;
  const drawn = segments(selected).length > 0;

  return (
    <div
      {...explorerAttributes(selected, done, orientation)}
      data-version="main"
      className="flex w-full min-w-0 flex-col gap-4"
    >
      {props.prompt ? <p className="text-body text-ink">{props.prompt}</p> : null}
      <div ref={stageRef} className="min-w-0">
        <ExplorerStage
          order={order}
          selected={selected}
          select={select}
          orientation={orientation}
          stageWidth={stageWidth}
        />
      </div>
      <SceneLegend scene={null} sizeGlyphs={drawn ? ["dimension"] : undefined} />
      {order.length > 1 ? (
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="quiet"
              disabled={at <= 0}
              onClick={() => select(step(selected, -1, order))}
            >
              <ChevronIcon className="rotate-180" />
              Previous marking
            </Button>
            <Button
              variant="quiet"
              disabled={at >= last}
              onClick={() => select(step(selected, 1, order))}
            >
              Next marking
              <ChevronIcon />
            </Button>
          </div>
          <Slider
            label="Marking"
            min={1}
            max={order.length}
            step={1}
            value={at + 1}
            valueText={(value) => markingPosition(order, markingAtPosition(order, value))}
            onValueChange={(value) => select(markingAtPosition(order, value))}
          />
        </div>
      ) : null}
      <ExplorerReadout selected={selected} />
    </div>
  );
}
