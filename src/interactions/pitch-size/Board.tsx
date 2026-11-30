// The board of `pitch-size` (07 D-05, ADR 0016): the field in the fixed 120 x 90 m frame, the Law 1
// and international zones, the dashed size outlines with their chips, the answer-key diamond and the
// legend. It is a pure function of the size it is given (Inkworks rule 1). `<SizeStill>` and the loop
// lesson's stage card draw it alone; the `pitch-size` interaction (PitchSize.tsx) draws it with its
// draggable corner. Kept apart from the interaction so a lesson that only shows a still never loads
// the steppers, the drag code or the readout (07-UI-REVIEW post-review fixes, route budget).
import { lazy, type ReactNode, Suspense } from "react";
import { useStageWidth } from "../../content/mdx/SceneStill.tsx";
import { AnswerKeyGlyph } from "../../pitch/glyphs/AnswerGlyphs.tsx";
import { unitsPerPx } from "../../pitch/glyphs/glyphSize.ts";
import { Chip, ZoneShape } from "../../pitch/glyphs/MarkGlyphs.tsx";
import { chipSizePx, placeChip } from "../../pitch/glyphs/placement.ts";
import { SizeBoundShape, ZONE_DASH } from "../../pitch/glyphs/SizeGlyphs.tsx";
import { Pitch, usePitch } from "../../pitch/Pitch.tsx";
import {
  autoOrientation,
  canonicalToScreen,
  type Orientation,
  type Pt,
  screenToCanonical,
} from "../../pitch/view.ts";
import { SceneLegend } from "../SceneLegend.tsx";
import {
  FRAME,
  INTERNATIONAL_RECT,
  LAW1_POLYGON,
  type Outline,
  PREMIER_LEAGUE,
  readout,
  type PitchSize as Size,
  ZONE_CHIPS,
} from "./model.ts";

// The Inkworks layer (ADR 0021) is its own chunk, loaded only when a board is drawn.
const InkTrace = lazy(() => import("../../inkworks/InkTrace.tsx"));

/**
 * The Inkworks trace on the live target: the field outline, inked in again each time the size
 * crosses a Law 1, international or Rule K.17 threshold (honest phases, ADR 0012 rule 3).
 */
function FieldTrace({ size }: { size: Size }) {
  const { view } = usePitch();
  const v = readout(size);
  const phase = [v.law1.allowed, v.international.allowed, v.k17.matches].map(Number).join("");
  return (
    <Suspense fallback={null}>
      <InkTrace
        d={`M0 0H${size.length}V${size.width}H0Z`}
        phase={phase}
        u={unitsPerPx(view.pxPerMetre)}
      />
    </Suspense>
  );
}

/** Clear space between a chip and the corner it belongs to, in screen pixels. */
const CHIP_GAP_PX = 4;

/**
 * A label chip beside a corner of a shape, placed by the DESIGN.md 4 chip rule: it sits `inward`
 * (toward the shape's centre) or outward of the corner, moves to the other side when it would cross
 * the pitch edge, then is clamped inside it. Placed in screen space, so the rule holds in both
 * orientations.
 */
function PlacedChip({
  corner,
  toward,
  text,
  inward,
  part,
}: {
  corner: Pt;
  toward: Pt;
  text: string;
  inward: boolean;
  part: string;
}) {
  const { view, orientation } = usePitch();
  const u = unitsPerPx(view.pxPerMetre);
  const c = canonicalToScreen(view, corner);
  const m = canonicalToScreen(view, toward);
  const side = (to: number, from: number) => (Math.sign(to - from) || 1) * (inward ? 1 : -1);
  const { width, height } = chipSizePx(text);
  const offset = {
    x: side(m.x, c.x) * (width / 2 + CHIP_GAP_PX),
    y: side(m.y, c.y) * (height / 2 + CHIP_GAP_PX),
  };
  const centre = placeChip({ anchor: c, width, height, view, offset });
  const at = screenToCanonical(view, centre.x, centre.y);
  return (
    <Chip
      x={at.x}
      y={at.y}
      text={text}
      u={u}
      orientation={orientation}
      anchor="centre"
      part={part}
    />
  );
}

/** The centre of a point list's bounding box, for the side a chip leans toward. */
function centreOf(points: readonly Pt[]): Pt {
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  return { x: (Math.min(...xs) + Math.max(...xs)) / 2, y: (Math.min(...ys) + Math.max(...ys)) / 2 };
}

/** The corner of a zone's bounding box farthest from the pitch origin. */
function farCorner(points: readonly Pt[]): Pt {
  return { x: Math.max(...points.map((p) => p.x)), y: Math.max(...points.map((p) => p.y)) };
}

/** The corner of a zone's bounding box nearest the pitch origin. */
function nearCorner(points: readonly Pt[]): Pt {
  return { x: Math.min(...points.map((p) => p.x)), y: Math.min(...points.map((p) => p.y)) };
}

export interface PitchSizeBoardProps {
  /** The field drawn in the frame. */
  size: Size;
  /** Dashed size outlines with their chips (display mode). */
  outlines?: readonly Outline[];
  /** The Law 1 and international corner zones with their chips. */
  zones?: boolean;
  /** The ADR 0014 answer-key diamond at the corner of the Premier League size. */
  answer?: boolean;
  /** The draggable corner; omitted in display mode. */
  /** The draggable corner (PitchSize.tsx), drawn last; omitted in display mode. */
  handle?: ReactNode;
  /** The accessible name of the board. */
  title: string;
  /** The orientation the board is drawn in; measured from its own width when omitted. */
  orientation?: Orientation;
  /** Extra children drawn on the pitch, above the zones. */
  children?: ReactNode;
}

/** The pitch of `pitch-size`: field in the fixed frame, zones, outlines, answer mark, handle, legend. */
export function PitchSizeBoard({
  size,
  outlines = [],
  zones = false,
  answer = false,
  handle,
  title,
  orientation,
  children,
}: PitchSizeBoardProps) {
  const [stageRef, stageWidth] = useStageWidth(720);
  const shown = orientation ?? autoOrientation(stageWidth);
  const desc =
    outlines.length > 0
      ? `Dashed outlines: ${outlines.map((o) => o.label).join("; ")}.`
      : undefined;
  const lawCentre = centreOf(LAW1_POLYGON);
  const intlCentre = centreOf(INTERNATIONAL_RECT);
  return (
    <>
      <div ref={stageRef} data-pitch-size-board="" className="flex min-w-0 flex-col gap-2">
        <Pitch
          title={title}
          desc={desc}
          orientation={shown}
          length={size.length}
          width={size.width}
          frame={FRAME}
          interactive={handle != null}
        >
          {zones ? (
            <g data-layer="zones">
              <ZoneShape points={LAW1_POLYGON} dash={ZONE_DASH.law1} kind="law1" />
              <ZoneShape
                points={INTERNATIONAL_RECT}
                dash={ZONE_DASH.international}
                kind="international"
              />
              <PlacedChip
                corner={farCorner(LAW1_POLYGON)}
                toward={lawCentre}
                text={ZONE_CHIPS.law1}
                inward
                part="zone-label"
              />
              <PlacedChip
                corner={nearCorner(INTERNATIONAL_RECT)}
                toward={intlCentre}
                text={ZONE_CHIPS.international}
                inward={false}
                part="zone-label"
              />
            </g>
          ) : null}
          {outlines.map((o) => (
            <g key={o.label} data-bound={`${o.length}x${o.width}`}>
              <SizeBoundShape length={o.length} width={o.width} />
              <PlacedChip
                corner={{ x: o.length, y: o.width }}
                toward={{ x: o.length / 2, y: o.width / 2 }}
                text={o.label}
                inward
                part="bound-label"
              />
            </g>
          ))}
          <FieldTrace size={size} />
          {children}
          {answer ? (
            <g
              data-answer-mark=""
              className="animate-[draw-in_var(--duration-draw)_var(--ease-ui)_both]"
            >
              <AnswerKeyGlyph at={{ x: PREMIER_LEAGUE.length, y: PREMIER_LEAGUE.width }} />
            </g>
          ) : null}
          {handle}
        </Pitch>
      </div>
      <SceneLegend
        scene={null}
        answerGlyphs={answer ? ["answer-key"] : undefined}
        sizeGlyphs={[
          ...(handle != null ? (["corner-handle"] as const) : []),
          ...(zones ? (["zone-law1", "zone-international"] as const) : []),
          ...(outlines.length > 0 ? (["size-bound"] as const) : []),
        ]}
      />
    </>
  );
}
