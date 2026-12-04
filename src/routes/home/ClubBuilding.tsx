// Home's figure (Phase 12, UI-01): the club as a building you climb floor by floor, drawn from the
// learner's real progress. One floor per brief part (A at the ground, G the capstone on top), one
// window per track. A window fills from the sill as its micro-lessons are finished; the window of
// the next lesson's track is the one orange thing (STYLE.md §4). From 768 px it is the 2:1
// isometric view (STYLE.md §2); below it is redrawn as an elevation, not shrunk (STYLE.md §6).
// Both are chosen by CSS with fixed proportions, so the first frame never shifts (no measuring).
// Labels are HTML beside the line art, never SVG text over it, so contrast is measurable (axe)
// and they keep their size at every width (STYLE.md §7). Line art draws on once over
// --duration-draw, a floor per --duration-press (STYLE.md §5); reduced motion shows it complete.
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

function floorCount(floor: FloorState): string {
  const n = floor.tracks.length;
  return `${floor.letter} · ${n} ${n === 1 ? "track" : "tracks"} · ${figure(floor.micro)}`;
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

// Isometric geometry, in viewBox units (1 unit is 1 CSS px at the 720 px design width).
const W = 12;
const D = 4;
const FH = 2;
const S = 24;
const IW = D * S + 24 + W * S + 12;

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
  const flag = at(W, 0.4, floors.length * FH);
  const top = (y: number) => `${((y / H) * 100).toFixed(2)}%`;
  return (
    <div className="hidden md:flex" data-building="iso">
      <svg viewBox={`0 0 ${IW} ${H}`} className="block h-auto w-[60%] shrink-0" aria-hidden="true">
        <polygon
          points={pts([
            at(-1, -1, 0),
            at(W + 0.4, -1, 0),
            at(W + 0.4, D + 1.5, 0),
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
        {floors.map((floor, i) => {
          const from = at(W, D / 2, i * FH + FH / 2);
          return (
            <polyline
              key={floor.letter}
              points={pts([from, { x: IW, y: from.y }])}
              fill="none"
              style={WORN}
              strokeDasharray="2 4"
            />
          );
        })}
      </svg>
      <div className="relative min-w-0 flex-1">
        <span
          className="coord absolute left-2 -translate-y-full whitespace-nowrap text-[12px] text-ink-muted"
          style={{ top: top(flag.y - 22) }}
        >
          Sporting director
        </span>
        {floors.map((floor, i) => {
          const y = at(W, D / 2, i * FH + FH / 2).y;
          return (
            <span
              key={floor.letter}
              className="absolute left-2 flex -translate-y-1/2 flex-col"
              style={{ top: top(y) }}
            >
              <span className="coord whitespace-nowrap text-[12px] text-ink-muted">
                {floorCount(floor)}
              </span>
              <span className="font-semibold text-[15px] text-ink leading-tight">{floor.name}</span>
            </span>
          );
        })}
      </div>
    </div>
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
    </g>
  );
}

function elevationWindow(track: TrackState): string {
  if (track.next) return "bg-accent";
  if (track.open > 0) return "border border-ink";
  return "border border-ink-muted";
}

/** Phone: the same building as a straight elevation, labels inside each floor (STYLE.md §6). */
function ElevationBuilding({ state }: { state: BuildingState }) {
  const floors = [...state.floors].reverse();
  return (
    <div className="md:hidden" data-building="elevation">
      <div className="flex items-end justify-end gap-2 pr-4">
        <span className="coord pb-1 text-[12px] text-ink-muted">Sporting director</span>
        <svg viewBox="0 0 20 32" width="20" height="32" aria-hidden="true" className="block">
          <polyline
            points="2,32 2,2 18,7 2,12"
            fill="none"
            style={CHALK}
            strokeWidth={1.5}
            strokeLinejoin="round"
          />
        </svg>
      </div>
      {floors.map((floor) => (
        <div
          key={floor.letter}
          data-floor={floor.letter}
          className="-mt-px flex flex-col gap-1 border border-ink p-2.5"
        >
          <span className="coord text-[12px] text-ink-muted">{floorCount(floor)}</span>
          <span className="font-semibold text-[15px] text-ink leading-tight">{floor.name}</span>
          <span className="mt-1 flex gap-1">
            {floor.tracks.map((track) => {
              const share = fillShare(track);
              return (
                <span
                  key={track.n}
                  data-window={trackCode(track.n)}
                  data-next={track.next ? "" : undefined}
                  className={`relative block h-3.5 min-w-0 flex-1 ${elevationWindow(track)}`}
                >
                  {share > 0 && !track.next ? (
                    <span
                      className="absolute inset-x-0 bottom-0 block bg-ink"
                      style={{ height: `${share * 100}%` }}
                    />
                  ) : null}
                </span>
              );
            })}
          </span>
        </div>
      ))}
      <div className="mt-6 border-ink border-t-2" />
    </div>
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
