// Home's figure (Phase 12, UI-01): the club as a building you climb floor by floor, drawn from the
// learner's real progress. One floor per brief part (A at the ground, G the capstone on top), one
// window per track. A window fills from the sill as its micro-lessons are finished; the window of
// the next lesson's track is the one orange thing (STYLE.md §4). From 768 px it is the 2:1
// isometric view (STYLE.md §2); below it is redrawn as an elevation, not shrunk (STYLE.md §6).
// Both are SVG with a fixed viewBox, chosen by CSS, so the first frame never shifts (no measuring).
// Line art draws on once over --duration-draw, a floor per --duration-press (STYLE.md §5); under
// reduced motion it is drawn complete at once (src/index.css).
import type { CSSProperties } from "react";
import {
  type BuildingState,
  type FloorState,
  figure,
  type TrackState,
  trackCode,
} from "./building.ts";

const CHALK: CSSProperties = { stroke: "var(--ink)" };
const WORN: CSSProperties = { stroke: "var(--ink-muted)" };
const PAGE_FILL: CSSProperties = { fill: "var(--surface-page)" };
const LABEL: CSSProperties = { fill: "var(--ink-muted)", fontSize: 12, letterSpacing: "0.1em" };
const NAME: CSSProperties = { fill: "var(--ink)", fontSize: 15, fontWeight: 600 };

interface Point {
  x: number;
  y: number;
}

/** 2:1 isometric (STYLE.md §2): x runs right-down, y left-down, z up. */
function iso(x: number, y: number, z: number, s: number, o: Point): Point {
  return { x: o.x + (x - y) * s, y: o.y + ((x + y) * s) / 2 - z * s };
}

function pts(points: readonly Point[]): string {
  return points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
}

function delay(i: number): CSSProperties {
  return { "--draw-delay": `calc(var(--duration-press) * ${i})` } as CSSProperties;
}

/** The words a screen reader gets for the figure: what it shows and its live numbers. */
export function buildingLabel(state: BuildingState): string {
  const { totals, nextTrack, floors, nextFloor } = state;
  const where =
    nextTrack && nextFloor >= 0
      ? ` The next lesson is in ${trackCode(nextTrack.n)} ${nextTrack.title}, on floor ${floors[nextFloor]?.letter}, ${floors[nextFloor]?.name}.`
      : "";
  return `The club as a building: ${floors.length} floors, one per part of the course, from ${floors[0]?.name} at the ground to ${floors.at(-1)?.name} on top. ${totals.tracks} windows, one per track. ${totals.done} of ${figure(totals.micro)} micro-lessons finished.${where}`;
}

function windowStyle(track: TrackState): CSSProperties {
  if (track.next) return { fill: "var(--accent)", stroke: "var(--accent)" };
  if (track.open > 0) return { ...CHALK, fill: "none" };
  return { ...WORN, fill: "none" };
}

/** The finished share of a window, as a chalk fill rising from the sill. */
function fillShare(track: TrackState): number {
  return track.marks.length > 0 ? track.done / track.marks.length : 0;
}

const IW = 720;
const W = 12;
const D = 4;
const FH = 2;
const S = 24;

function IsoBuilding({ state }: { state: BuildingState }) {
  const floors = state.floors;
  const o = { x: D * S + 24, y: floors.length * FH * S + 64 };
  const at = (x: number, y: number, z: number) => iso(x, y, z, S, o);
  const H = Math.ceil(o.y + ((W + D) * S) / 2 + 36);
  const climbTo = Math.max(state.nextFloor, 0);
  const stairs = Array.from({ length: floors.length * 2 + 1 }, (_, i) =>
    at(W + 0.02, i % 2 === 0 ? D - 0.4 : 0.4, (i * FH) / 2),
  );
  const climbed = stairs.slice(0, climbTo * 2 + 2);
  return (
    <svg
      viewBox={`0 0 ${IW} ${H}`}
      className="hidden h-auto w-full md:block"
      aria-hidden="true"
      data-building="iso"
    >
      <polygon
        points={pts([
          at(-1, -1, 0),
          at(W + 1.5, -1, 0),
          at(W + 1.5, D + 1.5, 0),
          at(-1, D + 1.5, 0),
        ])}
        fill="none"
        style={{ stroke: "var(--zone-line)" }}
        strokeDasharray="6 6"
        strokeWidth={1}
      />
      {floors.map((floor, i) => (
        <IsoFloor key={floor.letter} floor={floor} index={i} at={at} />
      ))}
      <polygon
        className="draw-on"
        pathLength={1}
        style={{ ...CHALK, ...PAGE_FILL, ...delay(floors.length) }}
        strokeWidth={1.5}
        strokeLinejoin="round"
        points={pts([
          at(0, 0, floors.length * FH),
          at(W, 0, floors.length * FH),
          at(W, D, floors.length * FH),
          at(0, D, floors.length * FH),
        ])}
      />
      {/* The stairs up the side: worn chalk above the learner, chalk for the floors climbed. */}
      <polyline
        points={pts(stairs)}
        fill="none"
        style={WORN}
        strokeWidth={1}
        strokeDasharray="2 4"
      />
      <polyline
        className="flow-once"
        points={pts(climbed)}
        fill="none"
        style={CHALK}
        strokeWidth={2}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      {(() => {
        const flag = at(W, 0.4, floors.length * FH);
        return (
          <g>
            <line
              x1={flag.x}
              x2={flag.x}
              y1={flag.y}
              y2={flag.y - 32}
              style={CHALK}
              strokeWidth={1.5}
            />
            <polygon
              points={pts([
                { x: flag.x, y: flag.y - 32 },
                { x: flag.x + 16, y: flag.y - 27 },
                { x: flag.x, y: flag.y - 22 },
              ])}
              style={{ ...CHALK, fill: "none" }}
              strokeWidth={1.5}
            />
            <text x={flag.x + 22} y={flag.y - 22} className="coord" style={LABEL}>
              SPORTING DIRECTOR
            </text>
          </g>
        );
      })()}
    </svg>
  );
}

function IsoFloor({
  floor,
  index,
  at,
}: {
  floor: FloorState;
  index: number;
  at: (x: number, y: number, z: number) => Point;
}) {
  const z0 = index * FH;
  const z1 = z0 + FH;
  const front = [at(0, D, z0), at(W, D, z0), at(W, D, z1), at(0, D, z1)];
  const side = [at(W, 0, z0), at(W, D, z0), at(W, D, z1), at(W, 0, z1)];
  const n = Math.max(1, floor.tracks.length);
  // A window slot is at most 1.5 units wide, so a floor with one track still reads as a window;
  // the windows sit centred on the facade.
  const slot = Math.min((W - 0.6) / n, 1.5);
  const start = (W - n * slot) / 2;
  const leaderFrom = at(W, D / 2, z0 + FH / 2);
  const lx = at(W, 0, 0).x + 28;
  return (
    <g data-floor={floor.letter}>
      {[front, side].map((face, k) => (
        <polygon
          // biome-ignore lint/suspicious/noArrayIndexKey: two fixed faces
          key={k}
          className="draw-on"
          pathLength={1}
          points={pts(face)}
          style={{ ...CHALK, ...PAGE_FILL, ...delay(index) }}
          strokeWidth={1.5}
          strokeLinejoin="round"
        />
      ))}
      {floor.tracks.map((track, ti) => {
        const xa = start + ti * slot + slot * 0.2;
        const xb = start + (ti + 1) * slot - slot * 0.2;
        const za = z0 + 0.45;
        const zb = z1 - 0.45;
        const share = fillShare(track);
        return (
          <g key={track.n} data-window={trackCode(track.n)} data-next={track.next ? "" : undefined}>
            <polygon
              points={pts([at(xa, D, za), at(xb, D, za), at(xb, D, zb), at(xa, D, zb)])}
              style={windowStyle(track)}
              strokeWidth={track.next ? 2 : 1}
            />
            {share > 0 && !track.next ? (
              <polygon
                points={pts([
                  at(xa, D, za),
                  at(xb, D, za),
                  at(xb, D, za + (zb - za) * share),
                  at(xa, D, za + (zb - za) * share),
                ])}
                style={{ fill: "var(--ink)" }}
              />
            ) : null}
          </g>
        );
      })}
      <polyline
        points={pts([leaderFrom, { x: lx - 6, y: leaderFrom.y }])}
        fill="none"
        style={WORN}
        strokeDasharray="2 4"
      />
      <text x={lx} y={leaderFrom.y - 4} className="coord" style={LABEL}>
        {`${floor.letter} · ${floor.tracks.length} ${floor.tracks.length === 1 ? "TRACK" : "TRACKS"} · ${figure(floor.micro)}`}
      </text>
      <text x={lx} y={leaderFrom.y + 14} style={NAME}>
        {floor.name}
      </text>
    </g>
  );
}

const EW = 343;
const EFH = 64;

/** Phone: the same building as a straight elevation, labels inside each floor (STYLE.md §6). */
function ElevationBuilding({ state }: { state: BuildingState }) {
  const floors = [...state.floors].reverse();
  const top = 40;
  const H = top + floors.length * EFH + 24;
  const x0 = 1;
  const w = EW - 2;
  return (
    <svg
      viewBox={`0 0 ${EW} ${H}`}
      className="block h-auto w-full md:hidden"
      aria-hidden="true"
      data-building="elevation"
    >
      <polyline
        points={`${EW - 28},${top} ${EW - 28},${top - 30} ${EW - 12},${top - 25} ${EW - 28},${top - 20}`}
        fill="none"
        style={CHALK}
        strokeWidth={1.5}
      />
      <text x={EW - 34} y={top - 20} textAnchor="end" className="coord" style={LABEL}>
        SPORTING DIRECTOR
      </text>
      {floors.map((floor, ri) => {
        const y = top + ri * EFH;
        const n = Math.max(1, floor.tracks.length);
        const cell = (w - 20) / n;
        return (
          <g key={floor.letter} data-floor={floor.letter}>
            <rect
              className="draw-on"
              pathLength={1}
              x={x0}
              y={y}
              width={w}
              height={EFH}
              style={{ ...CHALK, fill: "none", ...delay(floors.length - ri) }}
              strokeWidth={1.5}
            />
            <text x={x0 + 10} y={y + 18} className="coord" style={LABEL}>
              {`${floor.letter} · ${figure(floor.micro)}`}
            </text>
            <text x={x0 + 10} y={y + 35} style={NAME}>
              {floor.name}
            </text>
            {floor.tracks.map((track, ti) => {
              const wx = x0 + 10 + ti * cell + 2;
              const ww = Math.max(4, cell - 4);
              const share = fillShare(track);
              return (
                <g
                  key={track.n}
                  data-window={trackCode(track.n)}
                  data-next={track.next ? "" : undefined}
                >
                  <rect
                    x={wx}
                    y={y + 42}
                    width={ww}
                    height={14}
                    style={windowStyle(track)}
                    strokeWidth={track.next ? 2 : 1}
                  />
                  {share > 0 && !track.next ? (
                    <rect
                      x={wx}
                      y={y + 42 + 14 * (1 - share)}
                      width={ww}
                      height={14 * share}
                      style={{ fill: "var(--ink)" }}
                    />
                  ) : null}
                </g>
              );
            })}
          </g>
        );
      })}
      <line x1={0} x2={EW} y1={H - 24} y2={H - 24} style={CHALK} strokeWidth={2} />
    </svg>
  );
}

export function ClubBuilding({ state }: { state: BuildingState }) {
  return (
    <figure data-club-building className="m-0 min-w-0" aria-label={buildingLabel(state)} role="img">
      <IsoBuilding state={state} />
      <ElevationBuilding state={state} />
    </figure>
  );
}
