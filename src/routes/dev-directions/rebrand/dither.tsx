// Direction B, "Floodlight Dither": pixel and dot data marks dominate. Every count is drawn as 4 px
// cells, numerals are Geist Pixel, and each screen holds at most one ordered-dither field (the
// floodlight: light that falls off from the one live thing). Orange is only the live cell or ball.
import { type CSSProperties, type ReactNode, useMemo, useState } from "react";
import { Link } from "react-router";
import type { ScenePoint } from "../../../scene/schema.ts";
import { type Direction, DirectionScope } from "../DirectionScope.tsx";
import { useMeasuredWidth } from "../shared.ts";
import {
  figure,
  NEXT,
  TOTALS,
  TRACKS,
  type TrackSummary,
  trackCode,
  ZONES,
  zoneTracks,
} from "./data.ts";
import { type FrameLook, RebrandFrame, type ScreenId, useMedia } from "./frame.tsx";
import { bayer4 } from "./layout.ts";
import {
  CITY_PLAYERS,
  coord,
  dotGrid,
  LESSON,
  OPP_PLAYERS,
  PITCH,
  pitchMarkings,
  type ShapeState,
} from "./lesson-scene.ts";
import { type LessonView, useLesson } from "./useLesson.ts";

const FILL = {
  chalk: { fill: "var(--ink)" },
  muted: { fill: "var(--ink-muted)" },
  dim: { fill: "var(--label-border)" },
  future: { fill: "var(--control-border)" },
  blue: { fill: "var(--team-a)" },
  signal: { fill: "var(--accent)" },
  pool: { fill: "var(--ink-muted)" },
  page: { fill: "var(--surface-page)" },
} satisfies Record<string, CSSProperties>;

const focus =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring";
const eyebrow = "font-mono text-[13px] uppercase tracking-[0.14em] text-ink-muted";
const blockButton = `inline-flex min-h-12 items-center gap-3 px-5 font-mono text-[15px] font-semibold uppercase tracking-[0.08em] ${focus}`;
const primary = `${blockButton} bg-[var(--ink)] text-surface-page hover:bg-[var(--ink-muted)]`;
const secondary = `${blockButton} border-2 border-control-border text-ink hover:border-[color:var(--ink)]`;
const display =
  "font-display font-bold tracking-[-0.02em] text-ink [font-stretch:var(--font-display-stretch)]";

const LOOK: FrameLook = {
  header: "flex h-16 items-center justify-between gap-6 bg-surface-page px-4 md:px-8",
  navLink:
    "group inline-flex min-h-11 items-center gap-2 px-3 font-mono text-[14px] font-semibold uppercase tracking-[0.08em] text-ink-muted hover:text-ink aria-[current=page]:text-ink",
  tabBar: "fixed inset-x-0 bottom-0 z-40 bg-surface-panel pb-[env(safe-area-inset-bottom)]",
  tab: "flex min-h-[64px] flex-col items-center justify-center gap-1.5 font-mono text-[12px] font-semibold uppercase tracking-[0.08em] text-ink-muted aria-[current=page]:text-ink",
};

/** 7 x 7 cell glyphs (3 px cells) for the tab bar. */
const GLYPHS: Record<ScreenId, string[]> = {
  home: ["...#...", "..###..", ".#####.", "#######", ".#...#.", ".#.#.#.", ".#.#.#."],
  lesson: ["#######", "#..#..#", "##.#.##", "#.###.#", "##.#.##", "#..#..#", "#######"],
  tracks: ["##.###.", "##.###.", ".......", "###.##.", "###.##.", "###....", "###.###"],
};

function TabGlyph({ id, active }: { id: ScreenId; active: boolean }) {
  return (
    <svg width="21" height="21" viewBox="0 0 21 21" aria-hidden="true">
      {GLYPHS[id].flatMap((row, y) =>
        [...row].map((c, x) =>
          c === "#" ? (
            <rect
              // biome-ignore lint/suspicious/noArrayIndexKey: fixed-order marks, one per unit
              key={`${x}-${y}`}
              x={x * 3}
              y={y * 3}
              width="2.4"
              height="2.4"
              style={active ? FILL.chalk : FILL.muted}
            />
          ) : null,
        ),
      )}
    </svg>
  );
}

function Frame({
  direction,
  screen,
  children,
}: {
  direction: Direction;
  screen: ScreenId;
  children: ReactNode;
}) {
  return (
    <DirectionScope direction={direction}>
      <RebrandFrame
        directionId={direction.id}
        screen={screen}
        look={LOOK}
        tabGlyph={(id, active) => <TabGlyph id={id} active={active} />}
      >
        {children}
      </RebrandFrame>
    </DirectionScope>
  );
}

/** "014": numerals padded to a fixed width, as a scoreboard sets them. */
function pad(n: number, width = 3): string {
  return String(n).padStart(width, "0");
}

// ---------------------------------------------------------------------------------------------
// Home: every micro-lesson is one cell; one column block per track, in roadmap order.

/** The cell grid: a 4 px module; wide screens draw each mark two modules wide. */
interface Grid {
  cell: number;
  gap: number;
}
const SMALL: Grid = { cell: 4, gap: 2 };
const LARGE: Grid = { cell: 8, gap: 4 };
/** Phone rows: the longest track (71) must fit 36 columns in about 300 px. */
const PHONE: Grid = { cell: 6, gap: 2 };
const step = (g: Grid) => g.cell + g.gap;

interface Block {
  track: TrackSummary;
  x: number;
  y: number;
  cols: number;
  rows: number;
}

/** The live cell (the next micro-lesson): its track and index inside the track. */
const LIVE = { track: NEXT.track.id, index: NEXT.track.done };

function cellStyle(track: TrackSummary, i: number): CSSProperties {
  if (track.id === LIVE.track && i === LIVE.index) return FILL.signal;
  if (i < track.done) return FILL.chalk;
  return FILL.future;
}

interface FieldLayout {
  grid: Grid;
  phone: boolean;
  blocks: Block[];
  height: number;
  base: number;
  zoneX: number[];
  zoneY: number[];
}

function fieldLayout(width: number): FieldLayout {
  if (width < 640) {
    // Phone: tracks as rows two cells tall growing right; zones stack down the screen.
    const grid = PHONE;
    const blocks: Block[] = [];
    const zoneY: number[] = [];
    let y = 0;
    for (const z of ZONES) {
      y += 34;
      zoneY.push(y);
      for (const t of zoneTracks(z)) {
        const rows = 2;
        blocks.push({ track: t, x: 44, y, cols: Math.ceil(t.micro / rows), rows });
        y += rows * step(grid) + 8;
      }
    }
    return { grid, phone: true, blocks, height: y + 8, base: 0, zoneX: [], zoneY };
  }
  // Wider: tracks as columns two cells wide rising from one baseline; gaps share what is left.
  const grid = width >= 1200 ? LARGE : SMALL;
  const cols = 2;
  const blockW = cols * step(grid) - grid.gap;
  const inner = TRACKS.length - ZONES.length;
  const gapX = Math.max(2, Math.floor((width - TRACKS.length * blockW) / (inner + 3 * 5)));
  const zoneGap = gapX * 3;
  const maxRows = Math.max(...TRACKS.map((t) => Math.ceil(t.micro / cols)));
  const base = maxRows * step(grid);
  const blocks: Block[] = [];
  const zoneX: number[] = [];
  let x = 0;
  ZONES.forEach((z, zi) => {
    if (zi > 0) x += zoneGap - gapX;
    zoneX.push(x);
    for (const t of zoneTracks(z)) {
      const rows = Math.ceil(t.micro / cols);
      blocks.push({ track: t, x, y: base - rows * step(grid), cols, rows });
      x += blockW + gapX;
    }
  });
  return { grid, phone: false, blocks, height: base + 84, base, zoneX, zoneY: [] };
}

function cellAt(b: Block, i: number, phone: boolean): { cx: number; cy: number } {
  return phone
    ? { cx: Math.floor(i / b.rows), cy: i % b.rows }
    : { cx: i % b.cols, cy: b.rows - 1 - Math.floor(i / b.cols) };
}

function CellField({ width }: { width: number }) {
  const L = useMemo(() => fieldLayout(width), [width]);
  const s = step(L.grid);
  const live = L.blocks.find((b) => b.track.id === LIVE.track);
  const liveCell = live ? cellAt(live, LIVE.index, L.phone) : { cx: 0, cy: 0 };
  const liveXY = live
    ? {
        x: live.x + liveCell.cx * s + L.grid.cell / 2,
        y: live.y + liveCell.cy * s + L.grid.cell / 2,
      }
    : { x: 0, y: 0 };
  // The one dither field: the floodlight pool round the live cell, 2 px dots, Bayer 4 x 4.
  const pool = useMemo(() => {
    const dots: { x: number; y: number }[] = [];
    const radius = L.phone ? 130 : 300;
    const dot = 4;
    for (let gy = -radius; gy <= radius; gy += dot) {
      for (let gx = -radius; gx <= radius; gx += dot) {
        const d = Math.hypot(gx, gy * 1.3) / radius;
        if (d >= 1) continue;
        const x = liveXY.x + gx;
        const y = liveXY.y + gy;
        if (x < (L.phone ? 44 : 0) || y < 0 || x > width || y > (L.phone ? L.height : L.base))
          continue;
        const level = (1 - d) ** 1.5 * 0.5;
        if (bayer4(Math.round(gx / dot) & 3, Math.round(gy / dot) & 3) < level)
          dots.push({ x: Math.round(x), y: Math.round(y) });
      }
    }
    return dots;
  }, [liveXY.x, liveXY.y, L, width]);
  return (
    <svg
      width="100%"
      height={L.height}
      viewBox={`0 0 ${width} ${L.height}`}
      role="img"
      aria-label={`${figure(TOTALS.micro)} micro-lessons, one square each, in ${TOTALS.tracks} tracks. ${TOTALS.done} done; the orange square is next.`}
      className="block"
    >
      <g>
        {pool.map((p) => (
          <rect key={`${p.x}-${p.y}`} x={p.x} y={p.y} width={2} height={2} style={FILL.pool} />
        ))}
      </g>
      {L.blocks.map((b, bi) => (
        <g
          key={b.track.id}
          className="rb-mark"
          style={{ "--rb-delay": `${bi * 14}ms` } as CSSProperties}
        >
          {Array.from({ length: b.track.micro }, (_, i) => {
            const { cx, cy } = cellAt(b, i, L.phone);
            return (
              <rect
                // biome-ignore lint/suspicious/noArrayIndexKey: fixed-order marks, one per unit
                key={i}
                x={b.x + cx * s}
                y={b.y + cy * s}
                width={L.grid.cell}
                height={L.grid.cell}
                style={cellStyle(b.track, i)}
              />
            );
          })}
          {L.phone && (
            <text x={0} y={b.y + 12} className="font-mono" style={{ ...FILL.muted, fontSize: 12 }}>
              {trackCode(b.track.id)}
            </text>
          )}
        </g>
      ))}
      {L.phone &&
        ZONES.map((z, i) => (
          <text
            key={z.id}
            x={0}
            y={(L.zoneY[i] ?? 0) - 12}
            className="font-mono"
            style={{ ...FILL.chalk, fontSize: 13, letterSpacing: "0.1em" }}
          >
            {z.code} {z.name.toUpperCase()} ·{" "}
            {figure(zoneTracks(z).reduce((n, t) => n + t.micro, 0))}
          </text>
        ))}
      {!L.phone &&
        ZONES.map((z, i) => {
          const x = L.zoneX[i] ?? 0;
          const room = (L.zoneX[i + 1] ?? width + 24) - x - 24;
          const words = z.name.toUpperCase().split(" ");
          const lines: string[] = [];
          for (const w of words) {
            const last = lines[lines.length - 1];
            if (last !== undefined && (last.length + w.length + 1) * 8 <= room)
              lines[lines.length - 1] = `${last} ${w}`;
            else lines.push(w);
          }
          return (
            <g key={z.id}>
              <rect
                x={x}
                y={L.base + 8}
                width={L.grid.cell}
                height={L.grid.cell}
                style={FILL.chalk}
              />
              <text
                x={x}
                y={L.base + 36}
                className="font-mono"
                style={{ ...FILL.chalk, fontSize: 13, letterSpacing: "0.04em" }}
              >
                {z.code} · {figure(zoneTracks(z).reduce((n, t) => n + t.micro, 0))}
              </text>
              {width >= 1200 &&
                lines.slice(0, 2).map((l, li) => (
                  <text
                    key={l}
                    x={x}
                    y={L.base + 56 + li * 17}
                    className="font-mono"
                    style={{ ...FILL.muted, fontSize: 13 }}
                  >
                    {l}
                  </text>
                ))}
            </g>
          );
        })}
    </svg>
  );
}

function Due({ n }: { n: number }) {
  return (
    <span className="flex gap-1.5" aria-hidden="true">
      {Array.from({ length: n }, (_, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: fixed-order marks, one per unit
        <span key={i} className="size-3 bg-[var(--zone-line)]" />
      ))}
    </span>
  );
}

export function DitherHome({ direction }: { direction: Direction }) {
  const [ref, width] = useMeasuredWidth(1200);
  return (
    <Frame direction={direction} screen="home">
      <div className="px-4 pt-6 pb-12 md:px-8 lg:pt-10">
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <p className={eyebrow}>Your route · {TOTALS.tracks} tracks</p>
            <h1 className={`${display} mt-4 text-[clamp(40px,5.2vw,80px)] leading-[0.95]`}>
              Every square is one lesson.
            </h1>
          </div>
          <div className="flex items-end gap-4 lg:col-span-6 lg:justify-end">
            <p className="flex items-end gap-3 tabular-nums">
              <span className="sr-only">
                {TOTALS.done} of {TOTALS.micro} micro-lessons done
              </span>
              <span className="font-pixel text-[clamp(96px,13vw,188px)] leading-[0.8] text-ink">
                {pad(TOTALS.done)}
              </span>
              <span className="pb-1 font-pixel text-[clamp(32px,3.6vw,52px)] leading-none text-ink-muted">
                /{figure(TOTALS.micro)}
              </span>
            </p>
          </div>
        </div>
        <div className="flex flex-col">
          <div ref={ref} className="order-2 mt-12 min-w-0 md:order-1">
            <CellField width={width} />
          </div>
          <div className="order-1 mt-10 grid gap-8 md:order-2 border-t-4 border-dotted border-[color:var(--label-border)] pt-8 md:grid-cols-12">
            <div className="md:col-span-6">
              <p className={eyebrow}>
                Next · {trackCode(NEXT.track.id)} · {NEXT.lesson.minutes} min
              </p>
              <p className={`${display} mt-2 text-[30px] leading-tight`}>{NEXT.lesson.title}</p>
              <p className="mt-1 text-body text-ink-muted">
                {NEXT.track.title}. The orange square in the field above.
              </p>
              <Link to={`/dev/directions/${direction.id}/lesson`} className={`${primary} mt-6`}>
                Start lesson
              </Link>
            </div>
            <div className="md:col-span-3">
              <p className={eyebrow}>Reviews due</p>
              <p className="mt-3 font-pixel text-[64px] leading-none text-ink">06</p>
              <div className="mt-3">
                <Due n={6} />
              </div>
            </div>
            <dl className="grid grid-cols-2 gap-x-6 gap-y-4 md:col-span-3">
              <div>
                <dt className={eyebrow}>Tracks</dt>
                <dd className="font-pixel text-[40px] leading-none text-ink">{TOTALS.tracks}</dd>
              </div>
              <div>
                <dt className={eyebrow}>Zones</dt>
                <dd className="font-pixel text-[40px] leading-none text-ink">06</dd>
              </div>
              <div className="col-span-2">
                <dt className={eyebrow}>Hours of study</dt>
                <dd className="font-pixel text-[40px] leading-none text-ink">
                  {Math.round(TOTALS.minutes / 60)}
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </div>
    </Frame>
  );
}

// ---------------------------------------------------------------------------------------------
// Lesson: the pitch in dots and cells; City's space is the one dither field.

type Orientation = "landscape" | "portrait";

function toScreen(p: ScenePoint, o: Orientation): ScenePoint {
  return o === "landscape" ? p : { x: p.y, y: PITCH.length - p.x };
}

const DISC = [".###.", "#####", "#####", "#####", ".###."];
const RING = [".###.", "#...#", "#...#", "#...#", ".###."];

function PixelDisc({
  at,
  cell,
  ring,
  style,
}: {
  at: { x: number; y: number };
  cell: number;
  ring: boolean;
  style: CSSProperties;
}) {
  const mask = ring ? RING : DISC;
  const x0 = Math.round(at.x - 2.5 * cell);
  const y0 = Math.round(at.y - 2.5 * cell);
  return (
    <g>
      {ring && (
        <rect
          x={x0 + cell}
          y={y0 + cell}
          width={cell * 3}
          height={cell * 3}
          style={{ fill: "var(--team-b-fill)" }}
        />
      )}
      {mask.flatMap((row, y) =>
        [...row].map((c, x) =>
          c === "#" ? (
            <rect
              // biome-ignore lint/suspicious/noArrayIndexKey: fixed-order marks, one per unit
              key={`${x}-${y}`}
              x={x0 + x * cell}
              y={y0 + y * cell}
              width={cell}
              height={cell}
              style={style}
            />
          ) : null,
        ),
      )}
    </g>
  );
}

function PitchCells({ view, width }: { view: LessonView; width: number }) {
  const o: Orientation = width < 560 ? "portrait" : "landscape";
  const pw = o === "landscape" ? PITCH.length : PITCH.width;
  const ph = o === "landscape" ? PITCH.width : PITCH.length;
  const m = { l: 4, t: 4 };
  const k = (width - 8) / pw;
  const H = ph * k + 8 + 28;
  const toS = (p: ScenePoint) => {
    const q = toScreen(p, o);
    return { x: m.l + q.x * k, y: m.t + q.y * k };
  };
  const cell = Math.max(3, Math.round(k * 0.55));
  const byId = (id: string) => view.pos[id] ?? { x: 0, y: 0 };
  // The space City own: nearest-player regions, dithered by distance (a teaching proxy for
  // pitch control). 1.5 m cells, recomputed with the morph.
  const field = useMemo(() => {
    const out: ScenePoint[] = [];
    const step = 1.5;
    const city = CITY_PLAYERS.map((p) => view.pos[p.id]).filter((p): p is ScenePoint => !!p);
    const opp = OPP_PLAYERS.map((p) => view.pos[p.id]).filter((p): p is ScenePoint => !!p);
    for (let gx = 0; gx < PITCH.length / step; gx += 1) {
      for (let gy = 0; gy < PITCH.width / step; gy += 1) {
        const x = gx * step + step / 2;
        const y = gy * step + step / 2;
        let dA = Number.POSITIVE_INFINITY;
        for (const p of city) dA = Math.min(dA, Math.hypot(p.x - x, p.y - y));
        let dB = Number.POSITIVE_INFINITY;
        for (const p of opp) dB = Math.min(dB, Math.hypot(p.x - x, p.y - y));
        if (dA >= dB) continue;
        const level = Math.max(0, 1 - dA / 14) * 0.75;
        if (bayer4(gx, gy) < level) out.push({ x, y });
      }
    }
    return out;
  }, [view.pos]);
  const dotSize = Math.max(2, Math.round(k * 0.7));
  return (
    <svg
      width="100%"
      height={H}
      viewBox={`0 0 ${width} ${H}`}
      role="img"
      aria-label={`Pitch in cells, ${view.state === "with" ? "with the ball, 3-2-4-1" : "without the ball, 4-4-2"}. Blue dither is the space City reach first. Stones at ${coord(view.stones.now)}.`}
      className="block"
    >
      <rect
        x={m.l}
        y={m.t}
        width={pw * k}
        height={ph * k}
        style={{ fill: "var(--pitch-surface)" }}
      />
      <g>
        {field.map((p) => {
          const s = toS(p);
          return (
            <rect
              key={`${p.x}-${p.y}`}
              x={s.x - dotSize / 2}
              y={s.y - dotSize / 2}
              width={dotSize}
              height={dotSize}
              style={{ fill: "var(--data-seq-2)" }}
            />
          );
        })}
      </g>
      <g
        transform={
          o === "landscape"
            ? `translate(${m.l} ${m.t}) scale(${k})`
            : `translate(${m.l} ${m.t}) scale(${k}) translate(0 ${PITCH.length}) rotate(-90)`
        }
      >
        {pitchMarkings().map((d) => (
          <path
            key={d}
            d={d}
            fill="none"
            style={{ stroke: "var(--pitch-line)" }}
            strokeWidth={2}
            strokeDasharray="2 3"
            strokeLinecap="butt"
            vectorEffect="non-scaling-stroke"
          />
        ))}
      </g>
      {dotGrid().map((p) => {
        const s = toS(p);
        return (
          <rect
            key={`${p.x}-${p.y}`}
            x={Math.round(s.x) - 1}
            y={Math.round(s.y) - 1}
            width={2}
            height={2}
            style={{ fill: "var(--pitch-line)" }}
          />
        );
      })}
      {/* Stones' trail: one cell every 2 m from where he starts. */}
      {(() => {
        const a = view.stones.from;
        const b = view.stones.now;
        const n = Math.floor(Math.hypot(b.x - a.x, b.y - a.y) / 2);
        return Array.from({ length: n }, (_, i) => {
          const f = i / Math.max(1, n);
          const s = toS({ x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f });
          return (
            // biome-ignore lint/suspicious/noArrayIndexKey: fixed-order marks, one per unit
            <rect key={i} x={s.x - 1.5} y={s.y - 1.5} width={3} height={3} style={FILL.chalk} />
          );
        });
      })()}
      {OPP_PLAYERS.map((p) => (
        <PixelDisc
          key={p.id}
          at={toS(byId(p.id))}
          cell={cell}
          ring
          style={{ fill: "var(--team-b-ink)" }}
        />
      ))}
      {CITY_PLAYERS.map((p) => (
        <PixelDisc key={p.id} at={toS(byId(p.id))} cell={cell} ring={false} style={FILL.blue} />
      ))}
      {(() => {
        const s = toS(view.ball);
        const c = cell;
        return (
          <rect
            x={Math.round(s.x - c)}
            y={Math.round(s.y - c)}
            width={c * 2}
            height={c * 2}
            style={FILL.signal}
          />
        );
      })()}
      {view.callouts.map((c) => {
        const s = toS(byId(c.ids[0] as string));
        const size = 24;
        const tx = Math.min(width - size - 2, s.x + cell * 3);
        const ty = Math.max(2, s.y - cell * 3 - size);
        return (
          <g key={c.n}>
            <rect x={tx} y={ty} width={size} height={size} style={FILL.chalk} />
            <text
              x={tx + size / 2}
              y={ty + 18}
              textAnchor="middle"
              className="font-pixel"
              style={{ ...FILL.page, fontSize: 18 }}
            >
              {c.n}
            </text>
          </g>
        );
      })}
      <text
        x={m.l}
        y={H - 8}
        className="font-mono tabular-nums"
        style={{ ...FILL.muted, fontSize: 12 }}
      >
        0, 0
      </text>
      <text
        x={m.l + pw * k}
        y={H - 8}
        textAnchor="end"
        className="font-mono tabular-nums"
        style={{ ...FILL.muted, fontSize: 12 }}
      >
        {o === "landscape" ? "105, 68" : "68, 105"}
      </text>
      <text
        x={m.l + (pw * k) / 2}
        y={H - 8}
        textAnchor="middle"
        className="font-mono tabular-nums"
        style={{ ...FILL.chalk, fontSize: 12 }}
      >
        STONES {coord(view.stones.now)}
      </text>
    </svg>
  );
}

function StepCells({ step, steps }: { step: number; steps: number }) {
  return (
    <p className="flex items-center gap-4">
      <span className="flex gap-1" aria-hidden="true">
        {Array.from({ length: steps }, (_, i) => (
          <span
            // biome-ignore lint/suspicious/noArrayIndexKey: fixed-order marks, one per unit
            key={i}
            className={`size-4 ${i < step ? "bg-[var(--ink)]" : "bg-[var(--label-border)]"}`}
          />
        ))}
      </span>
      <span className="font-pixel text-[28px] leading-none text-ink">
        {step}/{steps}
      </span>
      <span className="sr-only">
        Step {step} of {steps}
      </span>
    </p>
  );
}

function Toggle({ view }: { view: LessonView }) {
  return (
    <fieldset className="grid grid-cols-2 gap-1">
      <legend className="sr-only">Shape</legend>
      {LESSON.states.map((s) => {
        const on = view.state === s.value;
        return (
          <button
            key={s.value}
            type="button"
            aria-pressed={on}
            onClick={() => view.setState(s.value as ShapeState)}
            className={`flex min-h-16 flex-col items-start justify-center gap-1 px-4 text-left ${on ? "bg-[var(--ink)] text-surface-page" : "bg-surface-panel text-ink hover:bg-surface-raised"} ${focus}`}
          >
            <span className="font-pixel text-[26px] leading-none">{s.formation}</span>
            <span className="text-[15px] font-medium">{s.label}</span>
          </button>
        );
      })}
    </fieldset>
  );
}

export function DitherLesson({ direction }: { direction: Direction }) {
  const view = useLesson();
  const [ref, width] = useMeasuredWidth(900);
  const moved = Math.hypot(
    view.stones.now.x - view.stones.from.x,
    view.stones.now.y - view.stones.from.y,
  );
  return (
    <Frame direction={direction} screen="lesson">
      <div ref={view.anchor} className="px-4 pt-6 pb-12 md:px-8 lg:pt-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <p className={eyebrow}>{LESSON.eyebrow}</p>
          <StepCells step={LESSON.step} steps={LESSON.steps} />
        </div>
        <h1 className={`${display} mt-4 max-w-[18ch] text-[clamp(36px,4.6vw,68px)] leading-[0.95]`}>
          {LESSON.title}
        </h1>
        <div className="mt-8 grid gap-8 lg:grid-cols-12">
          <div ref={ref} className="min-w-0 lg:col-span-8">
            <PitchCells view={view} width={width} />
          </div>
          <div className="flex flex-col gap-6 lg:col-span-4">
            <Toggle view={view} />
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className={eyebrow}>Stones moved</p>
                <p className="mt-2 font-pixel text-[56px] leading-none text-ink tabular-nums">
                  {moved.toFixed(0)}
                  <span className="ml-1 text-[24px] text-ink-muted">m</span>
                </p>
              </div>
              <div>
                <p className={eyebrow}>Shape</p>
                <p className="mt-2 font-pixel text-[40px] leading-none text-ink">
                  {view.state === "with" ? "3-2-4-1" : "4-4-2"}
                </p>
              </div>
            </div>
            <ol className="flex flex-col gap-4">
              {view.callouts.map((c) => (
                <li key={c.n} className="grid grid-cols-[36px_1fr] gap-3">
                  <span className="grid size-9 place-items-center bg-[var(--ink)] font-pixel text-[22px] text-surface-page">
                    {c.n}
                  </span>
                  <span>
                    <span className="block text-[18px] leading-snug font-semibold text-ink">
                      {c.title}
                    </span>
                    <span className="block text-body text-ink-muted">{c.body}</span>
                  </span>
                </li>
              ))}
            </ol>
            <p className="text-body text-ink-muted">{LESSON.body}</p>
            <p className="flex items-center gap-3 font-mono text-[13px] text-ink-muted">
              <span className="grid grid-cols-2 gap-[2px]" aria-hidden="true">
                <span className="size-[4px] bg-[var(--data-seq-2)]" />
                <span className="size-[4px]" />
                <span className="size-[4px]" />
                <span className="size-[4px] bg-[var(--data-seq-2)]" />
              </span>
              Dither = space City reach first
            </p>
          </div>
        </div>
        <p className="mt-6 max-w-[90ch] text-[14px] leading-relaxed text-ink-muted">
          {LESSON.source}
        </p>
        <div className="mt-8 flex flex-wrap gap-2">
          <Link to={`/dev/directions/${direction.id}/home`} className={secondary}>
            Back
          </Link>
          <Link to={`/dev/directions/${direction.id}/tracks`} className={primary}>
            Next step
          </Link>
        </div>
      </div>
    </Frame>
  );
}

// ---------------------------------------------------------------------------------------------
// Tracks: zones as districts of cell blocks; a block is a track, a cell a micro-lesson.

function TrackBlock({
  track,
  cols,
  selected,
  onSelect,
}: {
  track: TrackSummary;
  cols: number;
  selected: boolean;
  onSelect: () => void;
}) {
  const g = useMedia("(min-width: 768px)") ? LARGE : SMALL;
  // Every block is the same height (cols here means rows, filled column by column), so a
  // district reads as one dense mass whose widths are the counts.
  const rows = cols;
  const across = Math.ceil(track.micro / rows);
  const w = across * step(g) - g.gap;
  const h = rows * step(g) - g.gap;
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      aria-label={`${trackCode(track.id)} ${track.title}: ${track.micro} micro-lessons, ${track.done} done`}
      className={`flex min-h-11 min-w-11 flex-col items-start gap-2 border-2 p-2 text-left ${selected ? "border-[color:var(--ink)] bg-surface-raised" : "border-transparent hover:bg-surface-panel"} ${focus}`}
    >
      <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
        {Array.from({ length: track.micro }, (_, i) => (
          <rect
            // biome-ignore lint/suspicious/noArrayIndexKey: fixed-order marks, one per unit
            key={i}
            x={Math.floor(i / rows) * step(g)}
            y={(i % rows) * step(g)}
            width={g.cell}
            height={g.cell}
            style={cellStyle(track, i)}
          />
        ))}
      </svg>
      <span className="font-mono text-[12px] tracking-[0.06em] text-ink-muted tabular-nums">
        {trackCode(track.id)} · {track.micro}
      </span>
    </button>
  );
}

export function DitherTracks({ direction }: { direction: Direction }) {
  const [selected, setSelected] = useState<number>(NEXT.track.id);
  const track = TRACKS.find((t) => t.id === selected) ?? NEXT.track;
  const zone = ZONES.find((z) => z.id === track.zone);
  return (
    <Frame direction={direction} screen="tracks">
      <div className="px-4 pt-6 pb-40 md:px-8 lg:pt-10 lg:pb-12">
        <div className="grid gap-6 lg:grid-cols-12">
          <h1 className={`${display} text-[clamp(40px,5vw,76px)] leading-[0.95] lg:col-span-8`}>
            {figure(TOTALS.micro)} squares, {TOTALS.tracks} blocks, six districts
          </h1>
          <p className="self-end text-body text-ink-muted lg:col-span-4">
            A block is a track; its squares are its micro-lessons. White is done, orange is next.
            Pick a block.
          </p>
        </div>
        <div className="mt-10 grid gap-10 lg:grid-cols-12">
          <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:col-span-9 xl:grid-cols-3">
            {ZONES.map((z) => {
              const tracks = zoneTracks(z);
              const micro = tracks.reduce((s, t) => s + t.micro, 0);
              return (
                <section key={z.id} aria-labelledby={`dz-${z.id}`}>
                  <div className="flex items-end justify-between gap-3 border-b-4 border-dotted border-[color:var(--label-border)] pb-3">
                    <h2
                      id={`dz-${z.id}`}
                      className="text-[18px] leading-tight font-semibold text-ink"
                    >
                      <span className="mr-2 font-mono text-[13px] text-ink-muted">{z.code}</span>
                      {z.name}
                    </h2>
                    <span className="font-pixel text-[30px] leading-none text-ink">
                      {figure(micro)}
                    </span>
                  </div>
                  <div className="mt-3 flex flex-wrap items-start gap-x-1 gap-y-2">
                    {tracks.map((t) => (
                      <TrackBlock
                        key={t.id}
                        track={t}
                        cols={5}
                        selected={t.id === selected}
                        onSelect={() => setSelected(t.id)}
                      />
                    ))}
                  </div>
                </section>
              );
            })}
          </div>
          <aside aria-live="polite" className="hidden flex-col gap-5 lg:col-span-3 lg:flex">
            <p className={eyebrow}>
              {zone?.code} · {zone?.name}
            </p>
            <p className="font-pixel text-[96px] leading-[0.8] text-ink">{trackCode(track.id)}</p>
            <h2 className={`${display} text-[28px] leading-tight`}>{track.title}</h2>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-5">
              {(
                [
                  ["Micro", track.micro],
                  ["Done", track.done],
                  ["Chapters", track.chapters],
                  ["Minutes", track.minutes],
                ] as const
              ).map(([k, v]) => (
                <div key={k}>
                  <dt className={eyebrow}>{k}</dt>
                  <dd className="font-pixel text-[44px] leading-none text-ink tabular-nums">
                    {pad(v)}
                  </dd>
                </div>
              ))}
            </dl>
            <Link to={`/dev/directions/${direction.id}/lesson`} className={primary}>
              Open track
            </Link>
          </aside>
        </div>
      </div>
      <aside
        aria-live="polite"
        className="fixed inset-x-0 bottom-[calc(64px+env(safe-area-inset-bottom))] z-30 bg-surface-raised px-4 py-3 lg:hidden"
      >
        <div className="flex items-center justify-between gap-4">
          <p className="font-pixel text-[40px] leading-none text-ink">{trackCode(track.id)}</p>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[17px] font-semibold text-ink">{track.title}</p>
            <p className="font-mono text-[13px] tabular-nums text-ink-muted">
              {track.done}/{track.micro} done · {track.chapters} chapters
            </p>
          </div>
          <Link to={`/dev/directions/${direction.id}/lesson`} className={`${primary} shrink-0`}>
            Open
          </Link>
        </div>
      </aside>
    </Frame>
  );
}
