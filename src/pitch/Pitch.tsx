import {
  type CSSProperties,
  createContext,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { rootClientToCanonical } from "./drag.ts";
import { type PitchGeometry, pitchGeometry } from "./geometry.ts";
import { zoomTransform } from "./pinchZoom.ts";
import { usePinchZoom } from "./usePinchZoom.ts";
import { makeView, type Orientation, type View } from "./view.ts";

export interface PitchProps {
  /** Field length in metres. Default 105 (PL Handbook Rule K.17). */
  length?: number;
  /** Field width in metres. Default 68. */
  width?: number;
  orientation?: Orientation;
  /** Run-off margin in metres. Default 3. */
  runoff?: number;
  /**
   * A fixed stage in metres, at least as big as the field. The stage never rescales when the field
   * changes size inside it; the field is anchored at the origin corner and the rest is run-off
   * (ADR 0016, `pitch-size`). Omitted: the stage is the field plus run-off, as before.
   */
  frame?: { length: number; width: number };
  /**
   * Shows only part of the stage along its length: canonical x from `from` to `to` metres, with
   * 0 <= from < to <= the stage length (ADR 0023, the offside board). Positions stay canonical metres
   * in both orientations and the pointer inverse is unchanged; only the viewBox narrows. Omitted: the
   * whole stage, as before.
   */
  crop?: { from: number; to: number };
  /** Scene label used in the accessible name. */
  title: string;
  desc?: string;
  /** True when the pitch holds focusable children (draggable players): role="group". */
  interactive?: boolean;
  /** The Canvas layer slot, rendered between the bottom and the top SVG. */
  canvas?: ReactNode;
  /** Pointer position in canonical metres, or null when the pointer leaves the pitch. */
  onPointerCanonical?: (p: { x: number; y: number } | null) => void;
  /**
   * A click or tap on the pitch, in canonical metres, in either orientation (ADR 0014). It is a
   * click, not a pointer-up, so a scroll that starts on the pitch never places an answer. A click
   * on a draggable disc bubbles here too; an interaction that uses both stops it in its own handler.
   */
  onPitchClick?: (p: { x: number; y: number }) => void;
  /** CSS width used until the container is measured. Default 960. */
  initialCssWidth?: number;
  /**
   * The 5 m dot grid on the bottom layer (DESIGN.md §4, STYLE.md §3): measurement, not texture.
   * A lesson may hide it (false), never recolour it. Default true.
   */
  grid?: boolean;
  /**
   * Measure mode (DESIGN.md §4 "Dimension lines"): the length and width dimensioned in metres in
   * the run-off, mono labels ("105.0", "68.0"), ticks on the long side at 16.5 m, halfway and
   * length − 16.5 m. The run-off widens to MEASURE_RUNOFF so the dimensions sit off the field.
   */
  measure?: boolean;
  children?: ReactNode;
}

export interface PitchContextValue {
  view: View;
  length: number;
  width: number;
  orientation: Orientation;
  runoff: number;
  /** Counter-rotation for text at (x, y) so it reads upright; undefined in horizontal. */
  upright: (x: number, y: number) => string | undefined;
}

const PitchContext = createContext<PitchContextValue | null>(null);

export function usePitch(): PitchContextValue {
  const value = useContext(PitchContext);
  if (value === null) throw new Error("usePitch() must be called inside <Pitch>");
  return value;
}

/** Run-off in metres in measure mode: room for a dimension line and its chip off the field. */
export const MEASURE_RUNOFF = 8;
/** Dot grid step in metres (DESIGN.md §4). */
export const GRID_STEP_M = 5;

/** Grid points every 5 m strictly inside the field, canonical metres. */
export function gridPoints(length: number, width: number): { x: number; y: number }[] {
  const out: { x: number; y: number }[] = [];
  for (let x = GRID_STEP_M; x < length - 1e-9; x += GRID_STEP_M) {
    for (let y = GRID_STEP_M; y < width - 1e-9; y += GRID_STEP_M) out.push({ x, y });
  }
  return out;
}

/** "105.0": a dimension in metres to 0.1 (STYLE.md §7, one precision per figure). */
export function formatMetres(m: number): string {
  return m.toFixed(1);
}

const LINE = {
  fill: "none",
  stroke: "var(--pitch-line)",
  strokeWidth: 1.5,
  vectorEffect: "non-scaling-stroke",
} as const;

function Markings({ g, pxPerMetre }: { g: PitchGeometry; pxPerMetre: number }) {
  // Centre and penalty marks are dots of 3 px screen radius at every pitch size.
  const dot = 3 / pxPerMetre;
  const sides = ["left", "right"] as const;
  const corners = ["top-left", "top-right", "bottom-right", "bottom-left"] as const;
  return (
    <g data-layer="markings">
      <rect
        data-marking="field-boundary"
        x={g.field.x}
        y={g.field.y}
        width={g.field.width}
        height={g.field.height}
        {...LINE}
      />
      <line
        data-marking="halfway-line"
        x1={g.halfwayLine.x1}
        y1={g.halfwayLine.y1}
        x2={g.halfwayLine.x2}
        y2={g.halfwayLine.y2}
        {...LINE}
      />
      <circle
        data-marking="centre-circle"
        cx={g.centreCircle.cx}
        cy={g.centreCircle.cy}
        r={g.centreCircle.r}
        {...LINE}
      />
      <circle
        data-marking="centre-mark"
        cx={g.centreMark.x}
        cy={g.centreMark.y}
        r={dot}
        style={{ fill: "var(--pitch-line)" }}
      />
      {sides.map((side, i) => {
        const goalArea = g.goalAreas[i];
        const penaltyArea = g.penaltyAreas[i];
        const mark = g.penaltyMarks[i];
        const arc = g.penaltyArcs[i];
        const goal = g.goals[i];
        if (!goalArea || !penaltyArea || !mark || !arc || !goal) return null;
        return (
          <g key={side}>
            <rect
              data-marking={`goal-area-${side}`}
              x={goalArea.x}
              y={goalArea.y}
              width={goalArea.width}
              height={goalArea.height}
              {...LINE}
            />
            <rect
              data-marking={`penalty-area-${side}`}
              x={penaltyArea.x}
              y={penaltyArea.y}
              width={penaltyArea.width}
              height={penaltyArea.height}
              {...LINE}
            />
            <circle
              data-marking={`penalty-mark-${side}`}
              cx={mark.x}
              cy={mark.y}
              r={dot}
              style={{ fill: "var(--pitch-line)" }}
            />
            <path data-marking={`penalty-arc-${side}`} d={arc.d} {...LINE} />
            <path data-marking={`goal-${side}`} d={goal.d} {...LINE} />
          </g>
        );
      })}
      {corners.map((corner, i) => {
        const d = g.cornerArcs[i];
        if (d === undefined) return null;
        return <path key={corner} data-marking={`corner-arc-${corner}`} d={d} {...LINE} />;
      })}
    </g>
  );
}

const DIMENSION = {
  stroke: "var(--ink-muted)",
  strokeWidth: 1,
  strokeLinecap: "butt",
  vectorEffect: "non-scaling-stroke",
} as const;

/** One dimension chip: the value in mono on the chip ground, centred on (x, y). */
function DimensionLabel({
  x,
  y,
  text,
  u,
  transform,
}: {
  x: number;
  y: number;
  text: string;
  u: number;
  transform: string | undefined;
}) {
  // Mono advance is 0.6 em: 7.2 px a character at 12 px, plus 4 px padding each side.
  const w = (text.length * 7.2 + 8) * u;
  const h = 20 * u;
  return (
    <g transform={transform}>
      <rect
        x={x - w / 2}
        y={y - h / 2}
        width={w}
        height={h}
        rx={2 * u}
        fill="var(--label-bg)"
        stroke="var(--label-border)"
        strokeWidth={1}
        vectorEffect="non-scaling-stroke"
      />
      <text
        x={x}
        y={y}
        textAnchor="middle"
        dominantBaseline="central"
        fontSize={12 * u}
        fill="var(--ink)"
        style={{
          fontFamily: "var(--font-mono)",
          fontVariantNumeric: "tabular-nums",
          userSelect: "none",
        }}
      >
        {text}
      </text>
    </g>
  );
}

/**
 * Measure mode: the field's length along the top run-off and its width along the start run-off, as
 * dimension lines (1 px worn chalk, butt caps, end ticks) with the true value in metres. A label
 * reads along its line: the one on the line that stands upright on screen (the width when the pitch
 * lies flat, the length when it stands) turns with it, so it never spills out of the run-off.
 */
function Dimensions({
  length,
  width,
  runoff,
  pxPerMetre,
  upright,
}: {
  length: number;
  width: number;
  runoff: number;
  pxPerMetre: number;
  upright: (x: number, y: number) => string | undefined;
}) {
  const u = 1 / pxPerMetre;
  const off = runoff / 2;
  const tick = 6 * u;
  const minor = 4 * u;
  const marks = [16.5, length / 2, length - 16.5].filter((x) => x > 0 && x < length);
  return (
    // biome-ignore lint/a11y/noAriaHiddenOnFocusable: an SVG group without tabindex is not focusable; the pitch title and the lesson text carry the values
    <g data-layer="dimensions" aria-hidden="true">
      <g data-marking="dimension-length">
        <line x1={0} y1={-off} x2={length} y2={-off} {...DIMENSION} />
        {[0, length].map((x) => (
          <line key={x} x1={x} y1={-off - tick} x2={x} y2={-off + tick} {...DIMENSION} />
        ))}
        {marks.map((x) => (
          <line
            key={x}
            data-tick={formatMetres(x)}
            x1={x}
            y1={-off}
            x2={x}
            y2={-off + minor}
            {...DIMENSION}
          />
        ))}
        <DimensionLabel
          x={length / 4}
          y={-off}
          text={formatMetres(length)}
          u={u}
          transform={undefined}
        />
      </g>
      <g data-marking="dimension-width">
        <line x1={-off} y1={0} x2={-off} y2={width} {...DIMENSION} />
        {[0, width].map((y) => (
          <line key={y} x1={-off - tick} y1={y} x2={-off + tick} y2={y} {...DIMENSION} />
        ))}
        <DimensionLabel
          x={-off}
          y={width / 2}
          text={formatMetres(width)}
          u={u}
          transform={upright(-off, width / 2) ?? `rotate(-90 ${-off} ${width / 2})`}
        />
      </g>
    </g>
  );
}

/**
 * The canonical pitch: a bottom SVG (run-off, field), an optional Canvas slot, and a transparent
 * top SVG holding the markings and children. All three share one view and one transform; children
 * draw in canonical metres inside `<g data-canonical-root>`. Only the top SVG takes pointer events.
 */
export function Pitch({
  length = 105,
  width = 68,
  orientation = "horizontal",
  runoff: runoffProp = 3,
  frame,
  crop,
  title,
  desc,
  interactive = false,
  canvas,
  onPointerCanonical,
  onPitchClick,
  initialCssWidth = 960,
  grid = true,
  measure = false,
  children,
}: PitchProps) {
  const runoff = measure ? Math.max(runoffProp, MEASURE_RUNOFF) : runoffProp;
  const titleId = useId();
  const descId = useId();
  const containerRef = useRef<HTMLDivElement>(null);
  const topRef = useRef<SVGSVGElement>(null);
  // Server render and first paint use initialCssWidth; the ResizeObserver then measures.
  const [cssWidth, setCssWidth] = useState(initialCssWidth);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver((entries) => {
      const w = entries[0]?.contentRect.width;
      if (w !== undefined && w > 0) setCssWidth(w);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const frameLength = frame?.length;
  const frameWidth = frame?.width;
  const cropFrom = crop?.from;
  const cropTo = crop?.to;
  const view = useMemo(
    () =>
      makeView({
        length,
        width,
        runoff,
        orientation,
        cssWidth,
        frame:
          frameLength !== undefined && frameWidth !== undefined
            ? { length: frameLength, width: frameWidth }
            : undefined,
        crop:
          cropFrom !== undefined && cropTo !== undefined
            ? { from: cropFrom, to: cropTo }
            : undefined,
      }),
    [length, width, runoff, orientation, cssWidth, frameLength, frameWidth, cropFrom, cropTo],
  );
  // The run-off rectangle covers the whole stage: the frame when there is one, else the field.
  const stageLength = Math.max(length, frameLength ?? length);
  const stageWidth = Math.max(width, frameWidth ?? width);
  const geometry = useMemo(() => pitchGeometry(length, width), [length, width]);

  const context = useMemo<PitchContextValue>(
    () => ({
      view,
      length,
      width,
      orientation,
      runoff,
      upright: (x, y) => (orientation === "vertical" ? `rotate(90 ${x} ${y})` : undefined),
    }),
    [view, length, width, orientation, runoff],
  );

  // Pointer to canonical metres through the canonical-root group's screen CTM, never the root
  // <svg> CTM: the group carries the orientation matrix, so the inverse is orientation-agnostic.
  function pointToCanonical(clientX: number, clientY: number) {
    const group = topRef.current?.querySelector<SVGGElement>("[data-canonical-root]");
    return rootClientToCanonical(group, clientX, clientY);
  }

  function handlePointerMove(e: PointerEvent<SVGSVGElement>) {
    if (!onPointerCanonical) return;
    const p = pointToCanonical(e.clientX, e.clientY);
    if (p) onPointerCanonical(p);
  }

  function handleClick(e: MouseEvent<SVGSVGElement>) {
    if (!onPitchClick) return;
    const p = pointToCanonical(e.clientX, e.clientY);
    if (p) onPitchClick(p);
  }

  function handlePointerLeave() {
    onPointerCanonical?.(null);
  }

  const layer = "absolute inset-0 block h-full w-full";
  // Two fingers magnify the pitch; one finger still scrolls the page (PH-03, usePinchZoom.ts). The
  // zoom is one CSS transform on every layer (`--pitch-zoom`, src/index.css), so the layers stay
  // aligned and getScreenCTM includes it.
  const { zoom, reset } = usePinchZoom(containerRef, cssWidth);
  const zoomed = zoom.scale > 1;
  const frameStyle = {
    aspectRatio: `${view.vbWidth} / ${view.vbHeight}`,
    touchAction: "pan-x pan-y",
    ...(zoomed ? { "--pitch-zoom": zoomTransform(zoom) } : {}),
  } as CSSProperties;

  return (
    <PitchContext.Provider value={context}>
      <div
        ref={containerRef}
        data-pitch
        data-zoom={zoom.scale.toFixed(2)}
        data-zoomed={zoomed ? "" : undefined}
        className={`relative w-full${zoomed ? " overflow-hidden" : ""}`}
        style={frameStyle}
      >
        <svg
          aria-hidden="true"
          className={`${layer} pointer-events-none`}
          viewBox={view.viewBox}
          preserveAspectRatio="xMidYMid meet"
        >
          <g transform={view.groupTransform}>
            <rect
              data-layer="runoff"
              x={-runoff}
              y={-runoff}
              width={stageLength + 2 * runoff}
              height={stageWidth + 2 * runoff}
              style={{ fill: "var(--pitch-runoff)" }}
            />
            <rect
              data-layer="field"
              x={0}
              y={0}
              width={length}
              height={width}
              style={{ fill: "var(--pitch-surface)" }}
            />
            {grid ? (
              <g data-layer="dot-grid" style={{ fill: "var(--label-border)" }}>
                {gridPoints(length, width).map((pt) => (
                  <circle key={`${pt.x},${pt.y}`} cx={pt.x} cy={pt.y} r={1 / view.pxPerMetre} />
                ))}
              </g>
            ) : null}
          </g>
        </svg>
        {canvas}
        {/* biome-ignore lint/a11y/useKeyWithClickEvents: the tap is a pointer shortcut; every interaction that uses onPitchClick offers the same placement from the keyboard (a focusable handle moved with the arrow keys, ADR 0014) */}
        <svg
          role={interactive ? "group" : "img"}
          aria-labelledby={titleId}
          aria-describedby={desc ? descId : undefined}
          ref={topRef}
          className={layer}
          viewBox={view.viewBox}
          preserveAspectRatio="xMidYMid meet"
          onPointerMove={onPointerCanonical ? handlePointerMove : undefined}
          onPointerLeave={onPointerCanonical ? handlePointerLeave : undefined}
          onClick={onPitchClick ? handleClick : undefined}
        >
          <title id={titleId}>{`Pitch, ${length} by ${width} metres — ${title}`}</title>
          {desc ? <desc id={descId}>{desc}</desc> : null}
          <g data-canonical-root transform={view.groupTransform}>
            <Markings g={geometry} pxPerMetre={view.pxPerMetre} />
            {measure ? (
              <Dimensions
                length={length}
                width={width}
                runoff={runoff}
                pxPerMetre={view.pxPerMetre}
                upright={context.upright}
              />
            ) : null}
            {children}
          </g>
        </svg>
        {zoomed ? (
          <button
            type="button"
            data-zoom-reset
            onClick={reset}
            className="absolute right-2 bottom-2 inline-flex min-h-11 min-w-11 touch-manipulation items-center justify-center rounded-md border border-control-border bg-surface-raised px-3 text-ink text-label fv:outline-2 fv:outline-focus-ring"
          >
            Reset zoom
          </button>
        ) : null}
      </div>
    </PitchContext.Provider>
  );
}
