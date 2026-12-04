// Direction C, "Chalk Section": chalk-white line art on blue-tinted blueprint paper. Drawings are
// elevations, sections and 2:1 isometric views; the club is a building you climb floor by floor.
// Orange is the one live signal: you on the stairs, the ball, the next room.
import { type CSSProperties, type ReactNode, useState } from "react";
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
import { type FrameLook, RebrandFrame, type ScreenId } from "./frame.tsx";
import { strip } from "./layout.ts";
import {
  CITY_PLAYERS,
  coord,
  dotGrid,
  LESSON,
  meanX,
  OPP_PLAYERS,
  PITCH,
  pitchMarkings,
  type ShapeState,
} from "./lesson-scene.ts";
import { type LessonView, useLesson } from "./useLesson.ts";

const CHALK = {
  line: { stroke: "var(--ink)" },
  soft: { stroke: "var(--ink-muted)" },
  paper: { stroke: "var(--label-border)" },
  blueLine: { stroke: "var(--pitch-line)" },
  text: { fill: "var(--ink)" },
  textMuted: { fill: "var(--ink-muted)" },
  textBlue: { fill: "var(--zone-line)" },
  signal: { fill: "var(--accent)" },
  page: { fill: "var(--surface-page)" },
} satisfies Record<string, CSSProperties>;

const focus =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring";
const eyebrow = "font-mono text-[13px] uppercase tracking-[0.14em] text-ink-muted";
const display =
  "font-display font-bold uppercase tracking-[-0.01em] text-ink [font-stretch:var(--font-display-stretch)]";
const button = `inline-flex min-h-12 items-center gap-3 rounded-md border-2 px-5 text-[16px] font-semibold ${focus}`;
const primary = `${button} border-[color:var(--ink)] bg-[var(--ink)] text-surface-page hover:bg-transparent hover:text-ink`;
const secondary = `${button} border-control-border text-ink hover:border-[color:var(--ink)]`;
const rule = "border-[color:var(--label-border)]";

const LOOK: FrameLook = {
  header: `flex h-16 items-center justify-between gap-6 border-b ${rule} px-4 md:px-8`,
  navLink:
    "inline-flex min-h-11 items-center rounded-md px-4 text-[16px] font-semibold text-ink-muted hover:text-ink aria-[current=page]:bg-surface-panel aria-[current=page]:text-ink",
  tabBar: `fixed inset-x-0 bottom-0 z-40 border-t ${rule} bg-surface-page pb-[env(safe-area-inset-bottom)]`,
  tab: "flex min-h-[64px] flex-col items-center justify-center gap-1 text-[13px] font-semibold text-ink-muted aria-[current=page]:text-ink",
};

function TabGlyph({ id, active }: { id: ScreenId; active: boolean }) {
  const s = {
    ...(active ? CHALK.line : CHALK.soft),
    strokeLinecap: "round",
    strokeLinejoin: "round",
  } as CSSProperties;
  return (
    <svg
      viewBox="0 0 24 24"
      width="24"
      height="24"
      fill="none"
      aria-hidden="true"
      strokeWidth={1.6}
    >
      {id === "home" && (
        <path d="M12 3 21 7.5 12 12 3 7.5ZM3 7.5v9l9 4.5 9-4.5v-9M12 12v9" style={s} />
      )}
      {id === "lesson" && <path d="M2 18h20M5 18v-5M9 18v-8M14 18v-6M19 18v-9" style={s} />}
      {id === "tracks" && (
        <path d="M4 21V5h16v16M4 10h16M4 15h16M10 5v5M14 10v5M9 15v6" style={s} />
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

const ZONE_SIZES = ZONES.map((z) => ({
  zone: z,
  tracks: zoneTracks(z),
  micro: zoneTracks(z).reduce((s, t) => s + t.micro, 0),
}));

// ---------------------------------------------------------------------------------------------
// Home: the club as a building in 2:1 isometric. Floors are zones, windows are tracks.

/** 2:1 isometric: x runs right-down, y runs left-down, z up. */
function iso(x: number, y: number, z: number, s: number, o: { x: number; y: number }) {
  return { x: o.x + (x - y) * s, y: o.y + ((x + y) * s) / 2 - z * s };
}

function pts(points: { x: number; y: number }[]): string {
  return points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
}

function ClubIso({ width }: { width: number }) {
  const W = 12; // building length (x)
  const D = 5; // depth (y)
  const h = 2.6; // floor height (z)
  const floors = ZONE_SIZES.length;
  const s = Math.min(26, (width - 290) / (W + D));
  const o = { x: D * s + 16, y: floors * h * s + 70 };
  const toP = (x: number, y: number, z: number) => iso(x, y, z, s, o);
  const H = o.y + ((W + D + 3) * s) / 2 + 40;
  const stroke = {
    ...CHALK.line,
    strokeLinejoin: "round",
    strokeLinecap: "round",
  } as CSSProperties;
  const nextFloor = 0;
  return (
    <svg
      width="100%"
      height={H}
      viewBox={`0 0 ${width} ${H}`}
      role="img"
      aria-label={`The club as a building: six floors, one per zone, from the game on the ground floor to the club and boardroom on top. ${TOTALS.tracks} windows, one per track. You are on the ground floor.`}
      className="block"
    >
      {/* The site: a dashed lot line round the building on the ground. */}
      <polygon
        points={pts([
          toP(-1, -1, 0),
          toP(W + 1.5, -1, 0),
          toP(W + 1.5, D + 1.5, 0),
          toP(-1, D + 1.5, 0),
        ])}
        fill="none"
        style={CHALK.blueLine}
        strokeDasharray="6 5"
      />
      {/* Floors, bottom up. */}
      {ZONE_SIZES.map((z, i) => {
        const z0 = i * h;
        const z1 = z0 + h;
        const front = [toP(0, D, z0), toP(W, D, z0), toP(W, D, z1), toP(0, D, z1)];
        const side = [toP(W, 0, z0), toP(W, D, z0), toP(W, D, z1), toP(W, 0, z1)];
        const n = z.tracks.length;
        const winW = (W - 0.8) / n;
        return (
          <g key={z.zone.id}>
            <polygon points={pts(front)} style={{ ...stroke, ...CHALK.page }} strokeWidth={1.4} />
            <polygon points={pts(side)} style={{ ...stroke, ...CHALK.page }} strokeWidth={1.4} />
            {z.tracks.map((t, ti) => {
              const xa = 0.4 + ti * winW + winW * 0.18;
              const xb = 0.4 + (ti + 1) * winW - winW * 0.18;
              const za = z0 + 0.55;
              const zb = z1 - 0.55;
              const win = [toP(xa, D, za), toP(xb, D, za), toP(xb, D, zb), toP(xa, D, zb)];
              const lit = t.done > 0;
              const here = t.id === NEXT.track.id;
              return (
                <polygon
                  key={t.id}
                  points={pts(win)}
                  style={
                    here
                      ? { ...stroke, fill: "none", strokeWidth: 3 }
                      : lit
                        ? { ...stroke, fill: "var(--ink)" }
                        : { ...CHALK.soft, fill: "none" }
                  }
                  strokeWidth={1}
                />
              );
            })}
            {/* Leader to the floor label at the right. */}
            {(() => {
              const a = toP(W, D / 2, z0 + h / 2);
              const lx = o.x + W * s + 36;
              return (
                <g>
                  <polyline
                    points={pts([a, { x: lx - 8, y: a.y }])}
                    fill="none"
                    style={CHALK.soft}
                    strokeDasharray="2 4"
                  />
                  <text
                    x={lx}
                    y={a.y - 4}
                    className="font-mono"
                    style={{ ...CHALK.textMuted, fontSize: 12, letterSpacing: "0.1em" }}
                  >
                    {z.zone.code} · {n} TRACKS · {figure(z.micro)}
                  </text>
                  <text
                    x={lx}
                    y={a.y + 14}
                    style={{ ...CHALK.text, fontSize: 15, fontWeight: 600 }}
                  >
                    {z.zone.name}
                  </text>
                </g>
              );
            })()}
          </g>
        );
      })}
      {/* Roof and the stairs up the side. */}
      <polygon
        points={pts([
          toP(0, 0, floors * h),
          toP(W, 0, floors * h),
          toP(W, D, floors * h),
          toP(0, D, floors * h),
        ])}
        style={{ ...stroke, ...CHALK.page }}
        strokeWidth={1.4}
      />
      <polyline
        points={pts(
          Array.from({ length: floors * 2 + 1 }, (_, i) => {
            const zz = (i * h) / 2;
            const yy = i % 2 === 0 ? D - 0.4 : 0.4;
            return toP(W + 0.01, yy, zz);
          }),
        )}
        fill="none"
        style={CHALK.line}
        strokeWidth={1.4}
        strokeLinejoin="round"
      />
      {(() => {
        const me = toP(W, D - 0.4, nextFloor * h + 0.2);
        const flag = toP(W, 0.4, floors * h);
        return (
          <g>
            <circle cx={me.x} cy={me.y} r={7} style={CHALK.signal} />
            <text
              x={me.x + 14}
              y={me.y + 22}
              className="font-mono"
              style={{ ...CHALK.text, fontSize: 13, letterSpacing: "0.1em" }}
            >
              YOU · {trackCode(NEXT.track.id)}
            </text>
            <polyline points={pts([flag, { x: flag.x, y: flag.y - 34 }])} style={CHALK.line} />
            <polygon
              points={pts([
                { x: flag.x, y: flag.y - 34 },
                { x: flag.x + 18, y: flag.y - 28 },
                { x: flag.x, y: flag.y - 22 },
              ])}
              style={{ ...CHALK.line, fill: "none" }}
            />
            <text
              x={flag.x + 24}
              y={flag.y - 24}
              className="font-mono"
              style={{ ...CHALK.textMuted, fontSize: 12, letterSpacing: "0.1em" }}
            >
              SPORTING DIRECTOR
            </text>
          </g>
        );
      })()}
    </svg>
  );
}

/** Phone: the same building as a straight elevation, labels inside each floor. */
function ClubElevation({ width }: { width: number }) {
  const floorH = 78;
  const H = ZONE_SIZES.length * floorH + 70;
  const left = 10;
  const w = width - left - 10;
  return (
    <svg
      width="100%"
      height={H}
      viewBox={`0 0 ${width} ${H}`}
      role="img"
      aria-label="The club as a building, in elevation: six floors, one window per track. You are on the ground floor."
      className="block"
    >
      <polyline
        points={`${left + w / 2 - 8},${36} ${left + w / 2 - 8},${8} ${left + w / 2 + 10},${14} ${left + w / 2 - 8},${20}`}
        fill="none"
        style={CHALK.line}
      />
      {[...ZONE_SIZES].reverse().map((z, ri) => {
        const y = 40 + ri * floorH;
        const n = z.tracks.length;
        const ww = (w - 20) / n;
        return (
          <g key={z.zone.id}>
            <rect
              x={left}
              y={y}
              width={w}
              height={floorH}
              fill="none"
              style={CHALK.line}
              strokeWidth={1.4}
            />
            <text
              x={left + 10}
              y={y + 20}
              className="font-mono"
              style={{ ...CHALK.textMuted, fontSize: 12, letterSpacing: "0.1em" }}
            >
              {z.zone.code} · {figure(z.micro)}
            </text>
            <text x={left + 10} y={y + 38} style={{ ...CHALK.text, fontSize: 15, fontWeight: 600 }}>
              {z.zone.name}
            </text>
            {z.tracks.map((t, ti) => {
              const here = t.id === NEXT.track.id;
              return (
                <rect
                  key={t.id}
                  x={left + 10 + ti * ww + 2}
                  y={y + 50}
                  width={Math.max(4, ww - 4)}
                  height={18}
                  rx={1}
                  style={
                    here
                      ? { fill: "var(--accent)" }
                      : t.done > 0
                        ? { fill: "var(--ink)" }
                        : { ...CHALK.soft, fill: "none" }
                  }
                />
              );
            })}
          </g>
        );
      })}
      <line x1={0} x2={width} y1={H - 30} y2={H - 30} style={CHALK.line} strokeWidth={2} />
    </svg>
  );
}

export function SectionHome({ direction }: { direction: Direction }) {
  const [ref, width] = useMeasuredWidth(800);
  return (
    <Frame direction={direction} screen="home">
      <div className="grid gap-10 px-4 pt-6 pb-12 md:px-8 lg:grid-cols-12 lg:pt-12">
        <div className="flex flex-col gap-6 lg:col-span-5">
          <p className={eyebrow}>Elevation · the club</p>
          <h1 className={`${display} text-[clamp(48px,6.2vw,96px)] leading-[0.9]`}>
            Climb the club, floor by floor
          </h1>
          <p className="max-w-[46ch] text-body text-ink-muted">
            Six floors, one per zone, from the pitch to the boardroom. Each window is a track; a lit
            window has lessons done. You start on the ground floor.
          </p>
          <div
            className={`mt-2 grid grid-cols-[auto_1fr] items-end gap-x-6 gap-y-2 border-t ${rule} pt-6`}
          >
            <span className="font-pixel text-[clamp(72px,8vw,112px)] leading-[0.8] text-ink tabular-nums">
              {TOTALS.done}
            </span>
            <span className="pb-1 font-mono text-[14px] leading-snug text-ink-muted uppercase tracking-[0.1em]">
              of {figure(TOTALS.micro)}
              <br />
              micro-lessons done
            </span>
          </div>
          <div className={`flex flex-wrap items-end justify-between gap-4 border-t ${rule} pt-6`}>
            <div>
              <p className={eyebrow}>
                Next · {trackCode(NEXT.track.id)} · {NEXT.lesson.minutes} min
              </p>
              <p className="mt-2 text-[24px] leading-tight font-semibold text-ink">
                {NEXT.lesson.title}
              </p>
              <p className="text-body text-ink-muted">{NEXT.track.title}</p>
            </div>
            <Link to={`/dev/directions/${direction.id}/lesson`} className={primary}>
              Start lesson
            </Link>
          </div>
        </div>
        <div ref={ref} className="min-w-0 lg:col-span-7">
          {width < 640 ? <ClubElevation width={width} /> : <ClubIso width={width} />}
        </div>
      </div>
    </Frame>
  );
}

// ---------------------------------------------------------------------------------------------
// Lesson: the plan with a section line A–A, and the section through the team below it.

function Plan({ view, width }: { view: LessonView; width: number }) {
  const pad = 22;
  const k = (width - pad * 2) / PITCH.length;
  const H = PITCH.width * k + pad * 2;
  const toX = (p: ScenePoint) => pad + p.x * k;
  const toY = (p: ScenePoint) => pad + p.y * k;
  const r = Math.max(5, Math.min(9, 1.3 * k));
  const byId = (id: string) => view.pos[id] ?? { x: 0, y: 0 };
  const cutY = toY({ x: 0, y: PITCH.width / 2 });
  return (
    <svg
      width="100%"
      height={H}
      viewBox={`0 0 ${width} ${H}`}
      role="img"
      aria-label={`Plan, ${view.state === "with" ? "with the ball" : "without the ball"}. Section line A–A runs the length of the pitch.`}
      className="block"
    >
      <rect
        x={pad}
        y={pad}
        width={PITCH.length * k}
        height={PITCH.width * k}
        rx={4}
        style={{ fill: "var(--pitch-surface)" }}
      />
      <g transform={`translate(${pad} ${pad}) scale(${k})`}>
        {dotGrid().map((p) => (
          <circle
            key={`${p.x}-${p.y}`}
            cx={p.x}
            cy={p.y}
            r={0.9 / k}
            style={{ fill: "var(--pitch-line)" }}
          />
        ))}
        {pitchMarkings().map((d) => (
          <path
            key={d}
            d={d}
            fill="none"
            style={CHALK.soft}
            strokeWidth={1.4}
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
        ))}
      </g>
      {/* Section line A–A with its end markers. */}
      <line
        x1={pad - 14}
        x2={pad + PITCH.length * k + 14}
        y1={cutY}
        y2={cutY}
        style={CHALK.line}
        strokeDasharray="10 4 2 4"
      />
      {[pad - 14, pad + PITCH.length * k + 14].map((x) => (
        <g key={x}>
          <polygon
            points={`${x - 6},${cutY + 2} ${x + 6},${cutY + 2} ${x},${cutY + 12}`}
            style={{ ...CHALK.line, fill: "var(--ink)" }}
          />
          <text
            x={x}
            y={cutY - 6}
            textAnchor="middle"
            className="font-mono"
            style={{ ...CHALK.text, fontSize: 13, fontWeight: 600 }}
          >
            A
          </text>
        </g>
      ))}
      {OPP_PLAYERS.map((p) => (
        <circle
          key={p.id}
          cx={toX(byId(p.id))}
          cy={toY(byId(p.id))}
          r={r - 0.5}
          style={{ fill: "var(--team-b-fill)", stroke: "var(--team-b-ink)" }}
          strokeWidth={1.6}
        />
      ))}
      {CITY_PLAYERS.map((p) => (
        <circle
          key={p.id}
          cx={toX(byId(p.id))}
          cy={toY(byId(p.id))}
          r={r}
          style={{ fill: "var(--team-a)", stroke: "var(--pitch-surface)" }}
          strokeWidth={1.5}
        />
      ))}
      <circle
        cx={toX(view.ball)}
        cy={toY(view.ball)}
        r={Math.max(4.5, r * 0.6)}
        style={{ fill: "var(--ball-fill)", stroke: "var(--ball-ring)" }}
        strokeWidth={1.5}
      />
      {view.callouts.map((c) => {
        const a = byId(c.ids[0] as string);
        const cx = toX(a) + r + 12;
        const cy = toY(a) - r - 12;
        return (
          <g key={c.n}>
            <line
              x1={toX(a) + r * 0.7}
              y1={toY(a) - r * 0.7}
              x2={cx - 8}
              y2={cy + 8}
              style={CHALK.line}
              strokeLinecap="round"
            />
            <circle
              cx={cx}
              cy={cy}
              r={11}
              style={{ fill: "var(--surface-page)", stroke: "var(--ink)" }}
              strokeWidth={1.5}
            />
            <text
              x={cx}
              y={cy + 5}
              textAnchor="middle"
              className="font-mono"
              style={{ ...CHALK.text, fontSize: 13, fontWeight: 700 }}
            >
              {c.n}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

const LINES = {
  back: ["city-rb", "city-stones", "city-cb", "city-lb"],
  backWith: ["city-rb", "city-cb", "city-lb"],
  front: ["city-st", "city-rw", "city-lw"],
};

/** Section A–A: every player projected onto the length of the pitch, standing up. */
function SectionCut({ view, width }: { view: LessonView; width: number }) {
  const pad = 22;
  const k = (width - pad * 2) / PITCH.length;
  const ground = 168;
  const H = ground + 64;
  const toX = (x: number) => pad + x * k;
  const byId = (id: string) => view.pos[id] ?? { x: 0, y: 0 };
  // Depth of the team: back line to front line, live with the morph.
  const back = meanX(view.pos, view.t > 0.5 ? LINES.backWith : LINES.back);
  const front = meanX(view.pos, LINES.front);
  const depth = front - back;
  // Figures: Team A filled capsules, Team B chalk rings; overlapping x stacks them in depth.
  const figure = (x: number, filled: boolean, lift: number, key: string) => {
    const cx = toX(x);
    const fw = Math.max(7, Math.min(13, k * 1.25));
    const tall = fw * 5.8;
    const top = ground - tall - lift;
    return (
      <g key={key}>
        <rect
          x={cx - fw / 2}
          y={top + fw * 1.3}
          width={fw}
          height={tall + lift - fw * 1.3}
          rx={fw / 2}
          style={
            filled
              ? { fill: "var(--team-a)" }
              : { fill: "var(--surface-page)", stroke: "var(--ink)" }
          }
          strokeWidth={1.5}
        />
        <circle
          cx={cx}
          cy={top + fw / 2}
          r={fw / 2 + 0.5}
          style={
            filled
              ? { fill: "var(--team-a)" }
              : { fill: "var(--surface-page)", stroke: "var(--ink)" }
          }
          strokeWidth={1.5}
        />
      </g>
    );
  };
  return (
    <svg
      width="100%"
      height={H}
      viewBox={`0 0 ${width} ${H}`}
      role="img"
      aria-label={`Section A–A along the pitch. City's depth from back line to front line: ${depth.toFixed(0)} metres.`}
      className="block"
    >
      {/* Depth dimension above the figures. */}
      <g>
        <line
          x1={toX(back)}
          x2={toX(front)}
          y1={26}
          y2={26}
          style={{ stroke: "var(--zone-line)" }}
        />
        {[back, front].map((x) => (
          <path
            key={`t${x}`}
            d={`M${toX(x) - 4} 30 L${toX(x) + 4} 22`}
            style={{ stroke: "var(--zone-line)" }}
          />
        ))}
        {[back, front].map((x) => (
          <line
            key={x}
            x1={toX(x)}
            x2={toX(x)}
            y1={18}
            y2={ground}
            style={{ stroke: "var(--zone-line)" }}
            strokeDasharray="2 4"
          />
        ))}
        <text
          x={(toX(back) + toX(front)) / 2}
          y={18}
          textAnchor="middle"
          className="font-mono tabular-nums"
          style={{ ...CHALK.textBlue, fontSize: 13 }}
        >
          CITY DEPTH {depth.toFixed(1)} m
        </text>
      </g>
      {OPP_PLAYERS.map((p, i) => figure(byId(p.id).x, false, (i % 3) * 5, p.id))}
      {CITY_PLAYERS.map((p, i) => figure(byId(p.id).x, true, (i % 2) * 7, p.id))}
      <circle cx={toX(view.ball.x)} cy={ground - 7} r={7} style={CHALK.signal} />
      <g>
        <line
          x1={toX(view.stones.now.x)}
          x2={toX(view.stones.now.x)}
          y1={ground - 92}
          y2={ground - 116}
          style={CHALK.line}
        />
        <text
          x={toX(view.stones.now.x)}
          y={ground - 122}
          textAnchor="middle"
          className="font-mono"
          style={{ ...CHALK.text, fontSize: 12, letterSpacing: "0.1em" }}
        >
          STONES
        </text>
      </g>
      <line
        x1={pad - 10}
        x2={width - pad + 10}
        y1={ground}
        y2={ground}
        style={CHALK.line}
        strokeWidth={2}
        strokeLinecap="round"
      />
      {/* Ground hatching, the section convention for cut earth. */}
      {Array.from({ length: Math.floor((width - pad * 2) / 14) }, (_, i) => (
        <line
          // biome-ignore lint/suspicious/noArrayIndexKey: fixed-order marks, one per unit
          key={i}
          x1={pad + i * 14}
          x2={pad + i * 14 - 10}
          y1={ground + 2}
          y2={ground + 12}
          style={CHALK.soft}
        />
      ))}
      {[0, 16.5, 52.5, 88.5, 105].map((x) => (
        <text
          key={x}
          x={toX(x)}
          y={ground + 32}
          textAnchor="middle"
          className="font-mono tabular-nums"
          style={{ ...CHALK.textMuted, fontSize: 12 }}
        >
          {x}
        </text>
      ))}
      <text
        x={toX(view.stones.now.x)}
        y={ground + 50}
        textAnchor="middle"
        className="font-mono tabular-nums"
        style={{ ...CHALK.text, fontSize: 12 }}
      >
        STONES {coord(view.stones.now)}
      </text>
    </svg>
  );
}

export function SectionLesson({ direction }: { direction: Direction }) {
  const view = useLesson();
  const [ref, width] = useMeasuredWidth(860);
  const phone = width < 560;
  return (
    <Frame direction={direction} screen="lesson">
      <div
        ref={view.anchor}
        className="grid gap-8 px-4 pt-6 pb-12 md:px-8 lg:grid-cols-12 lg:grid-rows-[auto_1fr] lg:gap-x-12 lg:gap-y-6 lg:pt-10"
      >
        <div className="flex flex-col gap-6 lg:col-span-4 lg:row-start-1">
          <p className={eyebrow}>{LESSON.eyebrow}</p>
          <p className="flex items-baseline gap-3">
            <span className="font-pixel text-[44px] leading-none text-ink">
              {String(LESSON.step).padStart(2, "0")}
            </span>
            <span className="font-mono text-[14px] text-ink-muted uppercase tracking-[0.1em]">
              of {String(LESSON.steps).padStart(2, "0")} · {LESSON.stepName}
            </span>
          </p>
          <h1 className={`${display} text-[clamp(40px,4.6vw,68px)] leading-[0.92]`}>
            {LESSON.title}
          </h1>
        </div>
        <div
          ref={ref}
          className="flex min-w-0 flex-col gap-4 lg:col-span-8 lg:col-start-5 lg:row-span-2 lg:row-start-1"
        >
          <div className="flex items-baseline justify-between">
            <p className={eyebrow}>Plan</p>
            <p className={eyebrow}>5 m grid</p>
          </div>
          <Plan view={view} width={width} />
          <div className={`flex items-baseline justify-between border-t ${rule} pt-4`}>
            <p className={eyebrow}>Section A–A</p>
            <p className={eyebrow}>{phone ? "Depth" : "How deep the team stands"}</p>
          </div>
          <SectionCut view={view} width={width} />
        </div>
        <div className="flex flex-col gap-6 lg:col-span-4 lg:col-start-1 lg:row-start-2">
          <fieldset className="grid grid-cols-2 gap-2">
            <legend className="sr-only">Shape</legend>
            {LESSON.states.map((s) => {
              const on = view.state === s.value;
              return (
                <button
                  key={s.value}
                  type="button"
                  aria-pressed={on}
                  onClick={() => view.setState(s.value as ShapeState)}
                  className={`flex min-h-14 flex-col items-start justify-center rounded-md border-2 px-4 py-2 text-left ${on ? "border-[color:var(--ink)] bg-surface-panel text-ink" : "border-control-border text-ink-muted hover:text-ink"} ${focus}`}
                >
                  <span className="text-[16px] font-semibold">{s.label}</span>
                  <span className="font-mono text-[13px]">{s.formation}</span>
                </button>
              );
            })}
          </fieldset>
          <ol className="flex flex-col gap-4">
            {view.callouts.map((c) => (
              <li key={c.n} className="grid grid-cols-[30px_1fr] gap-3">
                <span className="grid size-[30px] place-items-center rounded-full border-2 border-[color:var(--ink)] font-mono text-[14px] font-bold">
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
          <p className="max-w-[80ch] text-[14px] leading-relaxed text-ink-muted">{LESSON.source}</p>
          <div className="mt-2 flex flex-wrap gap-3">
            <Link to={`/dev/directions/${direction.id}/home`} className={secondary}>
              Back
            </Link>
            <Link to={`/dev/directions/${direction.id}/tracks`} className={primary}>
              Next step
            </Link>
          </div>
        </div>
      </div>
    </Frame>
  );
}

// ---------------------------------------------------------------------------------------------
// Tracks: the building cut open. Floors are zones; rooms are tracks, room width = micro-lessons.

function Room({
  track,
  style,
  selected,
  onSelect,
}: {
  track: TrackSummary;
  style: CSSProperties;
  selected: boolean;
  onSelect: () => void;
}) {
  const here = track.id === NEXT.track.id;
  const w = typeof style.width === "number" ? style.width : 100;
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      aria-label={`${trackCode(track.id)} ${track.title}: ${track.micro} micro-lessons, ${track.chapters} chapters, ${track.done} done`}
      className={`relative -mt-[2px] flex min-h-11 flex-col justify-between overflow-hidden border-t-2 border-r-2 border-[color:var(--ink-muted)] p-2 text-left last:border-r-0 ${selected ? "bg-surface-raised" : "hover:bg-surface-panel"} ${focus}`}
      style={style}
    >
      <span className="font-mono text-[12px] tracking-[0.06em] text-ink-muted tabular-nums">
        {trackCode(track.id)}
      </span>
      {w >= 110 && (
        <span className="line-clamp-2 text-[14px] leading-tight font-semibold text-ink">
          {track.title}
        </span>
      )}
      {/* Chapters as ticks along the floor; done as a chalk bar. */}
      <span className="flex items-end gap-[3px]" aria-hidden="true">
        {Array.from({ length: track.chapters }, (_, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: fixed-order marks, one per unit
          <span key={i} className="h-3 w-[2px] bg-[var(--ink-muted)]" />
        ))}
      </span>
      {track.done > 0 && (
        <span
          aria-hidden="true"
          className="absolute bottom-0 left-0 h-1 bg-[var(--ink)]"
          style={{ width: `${(track.done / track.micro) * 100}%` }}
        />
      )}
      {here && (
        <span aria-hidden="true" className="absolute top-2 right-2 size-3 rounded-full bg-accent" />
      )}
      {selected && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 border-2 border-[color:var(--ink)]"
        />
      )}
    </button>
  );
}

export function SectionTracks({ direction }: { direction: Direction }) {
  const [selected, setSelected] = useState<number>(NEXT.track.id);
  const [ref, width] = useMeasuredWidth(900);
  const track = TRACKS.find((t) => t.id === selected) ?? NEXT.track;
  const zone = ZONES.find((z) => z.id === track.zone);
  const phone = width < 900;
  return (
    <Frame direction={direction} screen="tracks">
      <div className="px-4 pt-6 pb-40 md:px-8 lg:pt-10 lg:pb-12">
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <p className={eyebrow}>Section B–B · the club cut open</p>
            <h1 className={`${display} mt-4 text-[clamp(44px,5.4vw,84px)] leading-[0.9]`}>
              Six floors, {TOTALS.tracks} rooms
            </h1>
          </div>
          <p className="self-end text-body text-ink-muted lg:col-span-4">
            Each floor is a zone, each room a track. A room is as wide as its micro-lessons; the
            ticks on its floor are chapters. Pick a room.
          </p>
        </div>
        <div className="mt-10 grid gap-10 lg:grid-cols-12">
          <div ref={ref} className="min-w-0 lg:col-span-9">
            <div className="flex flex-col">
              {/* Roof line. */}
              <div
                className="h-3 border-x-2 border-t-2 border-[color:var(--ink)]"
                aria-hidden="true"
              />
              {[...ZONE_SIZES].reverse().map((z) => {
                const segs = phone
                  ? null
                  : strip(z.tracks, (t) => Math.max(t.micro, 11), width - 4 - 96, 0);
                return (
                  <section
                    key={z.zone.id}
                    aria-label={z.zone.name}
                    className={`grid border-x-2 border-b-2 border-[color:var(--ink)] ${phone ? "grid-cols-1" : "grid-cols-[96px_1fr]"}`}
                  >
                    <div
                      className={`flex gap-3 border-[color:var(--ink-muted)] p-2 ${phone ? "flex-row items-baseline border-b-2" : "flex-col gap-1 border-r-2"}`}
                    >
                      <span className="font-pixel text-[30px] leading-none text-ink">
                        {z.zone.code}
                      </span>
                      <span className="text-[14px] leading-tight font-semibold text-ink">
                        {z.zone.name}
                      </span>
                      <span
                        className={`font-mono text-[12px] text-ink-muted tabular-nums ${phone ? "ml-auto" : ""}`}
                      >
                        {figure(z.micro)}
                      </span>
                    </div>
                    <div className={phone ? "flex flex-wrap" : "flex"}>
                      {z.tracks.map((t, i) => (
                        <Room
                          key={t.id}
                          track={t}
                          selected={t.id === selected}
                          onSelect={() => setSelected(t.id)}
                          style={
                            phone
                              ? { width: Math.max(64, t.micro * 4.2), height: 92, flexGrow: 1 }
                              : { width: segs?.[i]?.size ?? 60, height: 112 }
                          }
                        />
                      ))}
                    </div>
                  </section>
                );
              })}
              {/* Ground line with section hatching. */}
              <svg
                aria-hidden="true"
                width="100%"
                height="16"
                className="block border-t-4 border-[color:var(--ink)]"
              >
                <defs>
                  <pattern
                    id="sec-earth"
                    width="10"
                    height="10"
                    patternUnits="userSpaceOnUse"
                    patternTransform="rotate(45)"
                  >
                    <line x1="0" y1="0" x2="0" y2="10" style={CHALK.soft} />
                  </pattern>
                </defs>
                <rect width="100%" height="16" fill="url(#sec-earth)" />
              </svg>
            </div>
          </div>
          <aside aria-live="polite" className="hidden flex-col gap-5 lg:col-span-3 lg:flex">
            <p className={eyebrow}>
              {zone?.code} · {zone?.name}
            </p>
            <p className="font-pixel text-[80px] leading-[0.8] text-ink">{trackCode(track.id)}</p>
            <h2 className={`${display} text-[30px] leading-[0.95]`}>{track.title}</h2>
            <dl className={`grid grid-cols-2 border-t ${rule}`}>
              {(
                [
                  ["Micro-lessons", track.micro],
                  ["Done", track.done],
                  ["Chapters", track.chapters],
                  ["Minutes", track.minutes],
                ] as const
              ).map(([k, v]) => (
                <div key={k} className={`border-b ${rule} py-3`}>
                  <dt className={eyebrow}>{k}</dt>
                  <dd className="mt-1 font-pixel text-[36px] leading-none text-ink tabular-nums">
                    {v}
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
        className={`fixed inset-x-0 bottom-[calc(64px+env(safe-area-inset-bottom))] z-30 border-t ${rule} bg-surface-panel px-4 py-3 lg:hidden`}
      >
        <div className="flex items-center justify-between gap-4">
          <p className="font-pixel text-[36px] leading-none text-ink">{trackCode(track.id)}</p>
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
