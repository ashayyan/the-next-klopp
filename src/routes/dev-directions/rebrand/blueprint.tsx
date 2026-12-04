// Direction A, "Touchline Blueprint": a hairline architectural drawing set. Plan views, dimension
// lines with slash ticks, drafting frames with grid references, a title block, mono coordinates.
// Orange is only ever the one live thing: "you are here", the ball, the selected bay's marker.
import { type CSSProperties, type ReactNode, useState } from "react";
import { Link } from "react-router";
import type { ScenePoint } from "../../../scene/schema.ts";
import { type Direction, DirectionScope } from "../DirectionScope.tsx";
import { useMeasuredWidth } from "../shared.ts";
import { figure, NEXT, TOTALS, type TrackSummary, trackCode, ZONES, zoneTracks } from "./data.ts";
import { type FrameLook, RebrandFrame, type ScreenId } from "./frame.tsx";
import { type Placed, squarify, strip } from "./layout.ts";
import {
  type Callout,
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

// ---------------------------------------------------------------------------------------------
// Ink: every colour is a token variable.

const INK = {
  hair: { stroke: "var(--label-border)" },
  line: { stroke: "var(--pitch-line)" },
  dim: { stroke: "var(--zone-line)" },
  chalk: { stroke: "var(--ink)" },
  muted: { stroke: "var(--ink-muted)" },
  textChalk: { fill: "var(--ink)" },
  textMuted: { fill: "var(--ink-muted)" },
  textDim: { fill: "var(--zone-line)" },
  signal: { fill: "var(--accent)" },
} satisfies Record<string, CSSProperties>;

const hairBorder = "border-[color:var(--label-border)]";
const focus =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring";
const eyebrow = "font-mono text-[13px] uppercase tracking-[0.16em] text-ink-muted";
const button = `inline-flex min-h-12 items-center gap-3 border px-5 font-mono text-[14px] uppercase tracking-[0.12em] ${focus}`;
const primary = `${button} border-[color:var(--ink)] bg-[var(--ink)] text-surface-page hover:bg-transparent hover:text-ink`;
const secondary = `${button} border-control-border text-ink hover:border-[color:var(--ink)]`;

const LOOK: FrameLook = {
  header: `flex h-16 items-center justify-between gap-6 border-b ${hairBorder} px-4 md:px-8`,
  navLink:
    "relative inline-flex min-h-11 items-center px-4 font-mono text-[13px] uppercase tracking-[0.16em] text-ink-muted hover:text-ink aria-[current=page]:text-ink aria-[current=page]:after:absolute aria-[current=page]:after:inset-x-4 aria-[current=page]:after:bottom-1 aria-[current=page]:after:h-px aria-[current=page]:after:bg-[var(--ink)]",
  tabBar: `fixed inset-x-0 bottom-0 z-40 border-t ${hairBorder} bg-surface-page pb-[env(safe-area-inset-bottom)]`,
  tab: "flex min-h-[64px] flex-col items-center justify-center gap-1 font-mono text-[12px] uppercase tracking-[0.12em] text-ink-muted aria-[current=page]:text-ink",
};

function TabGlyph({ id, active }: { id: ScreenId; active: boolean }) {
  const s = active ? INK.chalk : INK.muted;
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="none">
      {id === "home" && <path d="M4 20V10l8-6 8 6v10H4ZM10 20v-6h4v6" style={s} />}
      {id === "lesson" && <path d="M3 6h18v12H3ZM12 6v12M3 9.5h3v5H3M21 9.5h-3v5h3" style={s} />}
      {id === "tracks" && <path d="M3 4h18v16H3ZM11 4v9H3M11 9h10M15 9v11" style={s} />}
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

// ---------------------------------------------------------------------------------------------
// Drafting primitives (all in px: every drawing's viewBox equals its measured size).

/** A dimension line with architectural slash ticks and its figure above (or beside) it. */
function Dim({
  x1,
  y1,
  x2,
  y2,
  label,
  side = "above",
}: {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  label: string;
  side?: "above" | "left";
}) {
  const vertical = x1 === x2;
  const tick = (x: number, y: number) => `M${x - 4} ${y + 4} L${x + 4} ${y - 4}`;
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  return (
    <g>
      <path
        d={`M${x1} ${y1} L${x2} ${y2} ${tick(x1, y1)} ${tick(x2, y2)}`}
        style={INK.dim}
        strokeWidth={1}
        fill="none"
      />
      {vertical ? (
        <path d={`M${x1 - 6} ${y1} H${x1 + 6} M${x2 - 6} ${y2} H${x2 + 6}`} style={INK.dim} />
      ) : (
        <path d={`M${x1} ${y1 - 6} V${y1 + 6} M${x2} ${y2 - 6} V${y2 + 6}`} style={INK.dim} />
      )}
      <text
        x={side === "left" ? x1 - 10 : mx}
        y={side === "left" ? my + 5 : y1 - 9}
        textAnchor={side === "left" ? "end" : "middle"}
        className="font-mono tabular-nums"
        style={{ ...INK.textDim, fontSize: 13 }}
      >
        {label}
      </text>
    </g>
  );
}

/** Splits a label into at most two lines of about `max` characters. */
function wrap(text: string, max: number): string[] {
  if (text.length <= max) return [text];
  const words = text.split(" ");
  const first: string[] = [];
  while (words.length > 0 && [...first, words[0]].join(" ").length <= max)
    first.push(words.shift() as string);
  if (first.length === 0) first.push(words.shift() as string);
  const rest = words.join(" ");
  return [first.join(" "), rest.length > max ? `${rest.slice(0, max - 1)}…` : rest].filter(
    (l) => l.length > 0,
  );
}

function HatchDefs({ id }: { id: string }) {
  return (
    <defs>
      <pattern
        id={id}
        width="6"
        height="6"
        patternUnits="userSpaceOnUse"
        patternTransform="rotate(45)"
      >
        <line x1="0" y1="0" x2="0" y2="6" style={INK.muted} strokeWidth="1" />
      </pattern>
    </defs>
  );
}

/** Sheet frame with grid references along the top and the side (from 768 px). */
function Sheet({ children, cols = "ABCDEF" }: { children: ReactNode; cols?: string }) {
  return (
    <div className={`relative md:border ${hairBorder} md:m-8 md:px-10 md:py-12`}>
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 hidden md:block">
        <div className="absolute top-0 right-0 left-6 grid h-6 grid-cols-6">
          {[...cols].map((c) => (
            <span
              key={c}
              className={`border-l ${hairBorder} pl-2 font-mono text-[12px] leading-6 text-ink-muted first:border-l-0`}
            >
              {c}
            </span>
          ))}
        </div>
        <div className="absolute top-6 bottom-0 left-0 grid w-6 grid-rows-4">
          {["1", "2", "3", "4"].map((r) => (
            <span
              key={r}
              className={`border-t ${hairBorder} pt-2 text-center font-mono text-[12px] text-ink-muted first:border-t-0`}
            >
              {r}
            </span>
          ))}
        </div>
      </div>
      {children}
    </div>
  );
}

function TitleBlock({ rows }: { rows: [string, string][] }) {
  return (
    <dl
      className={`grid grid-cols-[auto_1fr] border ${hairBorder} font-mono text-[13px] uppercase tracking-[0.08em]`}
    >
      {rows.map(([k, v]) => (
        <div key={k} className="contents">
          <dt
            className={`border-t ${hairBorder} px-3 py-2 text-ink-muted first-of-type:border-t-0`}
          >
            {k}
          </dt>
          <dd className={`border-t border-l ${hairBorder} px-3 py-2 text-ink`}>{v}</dd>
        </div>
      ))}
    </dl>
  );
}

// ---------------------------------------------------------------------------------------------
// Home: the route as a plan, one bay per track, bay width = micro-lessons.

const ZONE_MICRO = ZONES.map((z) => ({
  zone: z,
  tracks: zoneTracks(z),
  micro: zoneTracks(z).reduce((s, t) => s + t.micro, 0),
}));

function RouteDrawing({ width }: { width: number }) {
  const vertical = width < 640;
  const pad = vertical ? 0 : 8;
  if (!vertical) {
    const H = 350;
    const top = 64;
    const head = 60;
    const roomH = 210;
    const rooms = strip(ZONE_MICRO, (z) => z.micro, width - pad * 2, 14);
    const corridor = top + roomH + 34;
    return (
      <svg
        width="100%"
        height={H}
        viewBox={`0 0 ${width} ${H}`}
        role="img"
        aria-label={`The route: ${TOTALS.tracks} tracks in six zones, ${figure(TOTALS.micro)} micro-lessons. You are in ${trackCode(NEXT.track.id)} ${NEXT.track.title}.`}
        className="block w-full overflow-visible"
      >
        <HatchDefs id="bp-hatch-home" />
        {rooms.map((r, ri) => {
          const x0 = pad + r.start;
          const bays = strip(r.item.tracks, (t) => t.micro, r.size, 0);
          const lines = wrap(r.item.zone.name, Math.max(6, Math.floor((r.size - 16) / 7.6)));
          return (
            <g key={r.item.zone.id}>
              <Dim x1={x0} y1={30} x2={x0 + r.size} y2={30} label={figure(r.item.micro)} />
              <rect
                x={x0}
                y={top}
                width={r.size}
                height={roomH}
                fill="none"
                strokeWidth={1}
                pathLength={1}
                className="rb-draw"
                style={{ ...INK.chalk, "--rb-delay": `${ri * 80}ms` } as CSSProperties}
              />
              <line x1={x0} x2={x0 + r.size} y1={top + head} y2={top + head} style={INK.hair} />
              <text
                x={x0 + 8}
                y={top + 18}
                className="font-mono"
                style={{ ...INK.textMuted, fontSize: 12, letterSpacing: "0.12em" }}
              >
                {r.item.zone.code} · {r.item.tracks.length} TRACKS
              </text>
              {lines.map((l, i) => (
                <text
                  key={l}
                  x={x0 + 8}
                  y={top + 34 + i * 15}
                  className="font-sans"
                  style={{ ...INK.textChalk, fontSize: 14, fontWeight: 500 }}
                >
                  {l}
                </text>
              ))}
              {bays.map((b) => {
                const bx = x0 + b.start;
                const bodyTop = top + head;
                const bodyH = roomH - head;
                const doneH = (b.item.done / b.item.micro) * bodyH;
                const here = b.item.id === NEXT.track.id;
                return (
                  <g key={b.item.id}>
                    {b.start > 0 && (
                      <line x1={bx} x2={bx} y1={bodyTop} y2={top + roomH} style={INK.hair} />
                    )}
                    {doneH > 0 && (
                      <rect
                        x={bx + 2}
                        y={top + roomH - doneH}
                        width={Math.max(0, b.size - 4)}
                        height={doneH}
                        fill="url(#bp-hatch-home)"
                      />
                    )}
                    {b.size >= 18 && (
                      <text
                        x={bx + b.size / 2 + 4}
                        y={bodyTop + 10}
                        transform={`rotate(90 ${bx + b.size / 2 + 4} ${bodyTop + 10})`}
                        className="font-mono"
                        style={{ ...INK.textMuted, fontSize: 12, letterSpacing: "0.08em" }}
                      >
                        {trackCode(b.item.id)}
                      </text>
                    )}
                    {here && (
                      <g>
                        <line
                          x1={bx + b.size / 2}
                          x2={bx + b.size / 2}
                          y1={top + roomH}
                          y2={corridor}
                          style={INK.chalk}
                          strokeDasharray="2 3"
                        />
                        <circle cx={bx + b.size / 2} cy={corridor} r={7} style={INK.signal} />
                        <text
                          x={bx + b.size / 2 + 14}
                          y={corridor + 30}
                          className="font-mono"
                          style={{ ...INK.textChalk, fontSize: 13, letterSpacing: "0.12em" }}
                        >
                          YOU ARE HERE · {trackCode(b.item.id)}
                        </text>
                      </g>
                    )}
                  </g>
                );
              })}
            </g>
          );
        })}
        <path
          d={`M${pad} ${corridor} H${width - pad - 10}`}
          style={INK.muted}
          strokeDasharray="6 6"
          fill="none"
        />
        <path
          d={`M${width - pad - 16} ${corridor - 6} L${width - pad - 4} ${corridor} L${width - pad - 16} ${corridor + 6}`}
          style={INK.muted}
          fill="none"
        />
        <text
          x={width - pad}
          y={corridor + 30}
          textAnchor="end"
          className="font-mono"
          style={{ ...INK.textMuted, fontSize: 13, letterSpacing: "0.12em" }}
        >
          SPORTING DIRECTOR
        </text>
      </svg>
    );
  }
  // Phone: the route runs down the screen; bays are strips, the dimension column on the left.
  const left = 54;
  const roomW = width - left;
  const head = 44;
  const total = 1080;
  const rooms = strip(ZONE_MICRO, (z) => z.micro, total, 14);
  const H = total + head * rooms.length + 40;
  let offset = 0;
  return (
    <svg
      width="100%"
      height={H}
      viewBox={`0 0 ${width} ${H}`}
      role="img"
      aria-label={`The route: ${TOTALS.tracks} tracks in six zones. You are in ${trackCode(NEXT.track.id)} ${NEXT.track.title}.`}
      className="block overflow-visible"
    >
      <HatchDefs id="bp-hatch-home-v" />
      {rooms.map((r) => {
        const y0 = r.start + offset;
        offset += head;
        const bays = strip(r.item.tracks, (t) => t.micro, r.size, 0);
        return (
          <g key={r.item.zone.id}>
            <Dim
              x1={left - 18}
              y1={y0 + head}
              x2={left - 18}
              y2={y0 + head + r.size}
              label=""
              side="left"
            />
            <text
              x={left - 30}
              y={y0 + head + r.size / 2 + 5}
              textAnchor="end"
              className="font-mono tabular-nums"
              style={{ ...INK.textDim, fontSize: 13 }}
            >
              {figure(r.item.micro)}
            </text>
            <rect
              x={left}
              y={y0}
              width={roomW - 1}
              height={r.size + head}
              fill="none"
              style={INK.chalk}
            />
            <line x1={left} x2={width} y1={y0 + head} y2={y0 + head} style={INK.hair} />
            <text
              x={left + 10}
              y={y0 + 18}
              className="font-mono"
              style={{ ...INK.textMuted, fontSize: 12, letterSpacing: "0.12em" }}
            >
              {r.item.zone.code} · {r.item.tracks.length} TRACKS
            </text>
            <text
              x={left + 10}
              y={y0 + 36}
              style={{ ...INK.textChalk, fontSize: 15, fontWeight: 500 }}
            >
              {r.item.zone.name}
            </text>
            {bays.map((b) => {
              const by = y0 + head + b.start;
              const doneW = (b.item.done / b.item.micro) * (roomW - 1);
              const here = b.item.id === NEXT.track.id;
              return (
                <g key={b.item.id}>
                  {b.start > 0 && (
                    <line x1={left} x2={width - 1} y1={by} y2={by} style={INK.hair} />
                  )}
                  {doneW > 0 && (
                    <rect
                      x={left + 2}
                      y={by + 2}
                      width={doneW - 4}
                      height={Math.max(0, b.size - 4)}
                      fill="url(#bp-hatch-home-v)"
                    />
                  )}
                  {b.size >= 20 && (
                    <text
                      x={width - 10}
                      y={by + Math.min(b.size / 2 + 5, 17)}
                      textAnchor="end"
                      className="font-mono"
                      style={{ ...INK.textMuted, fontSize: 12, letterSpacing: "0.08em" }}
                    >
                      {trackCode(b.item.id)} · {b.item.micro}
                    </text>
                  )}
                  {here && (
                    <g>
                      <circle
                        cx={left + doneW + 12}
                        cy={by + b.size / 2}
                        r={6}
                        style={INK.signal}
                      />
                      <text
                        x={left + doneW + 26}
                        y={by + b.size / 2 + 5}
                        className="font-mono"
                        style={{ ...INK.textChalk, fontSize: 13, letterSpacing: "0.1em" }}
                      >
                        YOU · {trackCode(b.item.id)}
                      </text>
                    </g>
                  )}
                </g>
              );
            })}
          </g>
        );
      })}
    </svg>
  );
}

export function BlueprintHome({ direction }: { direction: Direction }) {
  const [ref, width] = useMeasuredWidth(1200);
  return (
    <Frame direction={direction} screen="home">
      <Sheet>
        <div className="grid gap-10 px-4 pt-8 md:px-0 md:pt-0 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <p className={eyebrow}>Sheet A-01 · The route</p>
            <h1 className="mt-5 max-w-[14ch] font-display text-[clamp(44px,6.4vw,92px)] leading-[0.95] font-semibold tracking-[-0.03em] text-ink">
              From the touchline to the director’s office
            </h1>
            <p className="mt-6 max-w-[52ch] text-body text-ink-muted">
              {TOTALS.tracks} tracks in six zones, drawn to scale. Each bay is one track; its width
              is its number of micro-lessons. Hatching is what you have done.
            </p>
          </div>
          <div className="flex flex-col justify-end gap-8 lg:col-span-5">
            <div className={`border-t ${hairBorder} pt-4`}>
              <p className={eyebrow}>Micro-lessons done</p>
              <p className="mt-3 flex items-baseline gap-3 tabular-nums">
                <span className="font-pixel text-[clamp(72px,9vw,128px)] leading-none text-ink">
                  {TOTALS.done}
                </span>
                <span className="font-pixel text-[clamp(28px,3vw,44px)] leading-none text-ink-muted">
                  / {figure(TOTALS.micro)}
                </span>
              </p>
            </div>
            <div className={`grid gap-4 border-t ${hairBorder} pt-4 sm:grid-cols-[1fr_auto]`}>
              <div>
                <p className={eyebrow}>
                  Next · {trackCode(NEXT.track.id)} · {NEXT.lesson.minutes} min
                </p>
                <p className="mt-2 font-display text-[26px] leading-tight font-semibold text-ink">
                  {NEXT.lesson.title}
                </p>
                <p className="mt-1 text-body text-ink-muted">{NEXT.track.title}</p>
              </div>
              <div className="self-end">
                <Link to={`/dev/directions/${direction.id}/lesson`} className={primary}>
                  Start lesson
                  <svg width="18" height="10" viewBox="0 0 18 10" aria-hidden="true" fill="none">
                    <path d="M0 5h16M12 1l4 4-4 4" stroke="currentColor" />
                  </svg>
                </Link>
              </div>
            </div>
          </div>
        </div>
        <div ref={ref} className="mt-14 px-4 md:px-0">
          <RouteDrawing width={width} />
        </div>
        <div className="mt-12 grid gap-6 px-4 pb-10 md:px-0 md:pb-0 lg:grid-cols-12">
          <ul className="flex flex-wrap gap-x-8 gap-y-3 font-mono text-[13px] uppercase tracking-[0.1em] text-ink-muted lg:col-span-7">
            <li className="flex items-center gap-3">
              <svg width="22" height="14" aria-hidden="true">
                <HatchDefs id="bp-key" />
                <rect width="22" height="14" fill="url(#bp-key)" style={INK.muted} />
              </svg>
              Done
            </li>
            <li className="flex items-center gap-3">
              <svg width="22" height="14" aria-hidden="true" fill="none">
                <rect x="0.5" y="0.5" width="21" height="13" style={INK.chalk} />
              </svg>
              To come
            </li>
            <li className="flex items-center gap-3">
              <svg width="14" height="14" aria-hidden="true">
                <circle cx="7" cy="7" r="6" style={INK.signal} />
              </svg>
              You are here
            </li>
          </ul>
          <div className="hidden lg:col-span-5 lg:block">
            <TitleBlock
              rows={[
                ["Project", "The Next Klopp"],
                ["Sheet", "A-01 The route"],
                ["Scale", "1 bay = 1 track"],
                ["Source", "docs/coverage/atoms.json"],
              ]}
            />
          </div>
        </div>
      </Sheet>
    </Frame>
  );
}

// ---------------------------------------------------------------------------------------------
// Lesson: one step, the pitch as a plan drawing.

type Orientation = "landscape" | "portrait";

function mapPoint(p: ScenePoint, o: Orientation): ScenePoint {
  return o === "landscape" ? p : { x: p.y, y: PITCH.length - p.x };
}

function PitchPlan({ view, width }: { view: LessonView; width: number }) {
  const o: Orientation = width < 560 ? "portrait" : "landscape";
  const pw = o === "landscape" ? PITCH.length : PITCH.width;
  const ph = o === "landscape" ? PITCH.width : PITCH.length;
  // Margins in px for the dimension lines and coordinate labels.
  const m = { l: o === "landscape" ? 56 : 44, r: 12, t: 44, b: o === "landscape" ? 40 : 16 };
  const k = (width - m.l - m.r) / pw;
  const H = ph * k + m.t + m.b;
  const toX = (p: ScenePoint) => m.l + mapPoint(p, o).x * k;
  const toY = (p: ScenePoint) => m.t + mapPoint(p, o).y * k;
  const inner =
    o === "landscape"
      ? `translate(${m.l} ${m.t}) scale(${k})`
      : `translate(${m.l} ${m.t}) scale(${k}) translate(0 ${PITCH.length}) rotate(-90)`;
  const r = Math.max(7, Math.min(11, 1.5 * k));
  const ticks = o === "landscape" ? [0, 16.5, 52.5, 88.5, 105] : [0, 16.5, 52.5, 88.5, 105];
  const byId = (id: string) => view.pos[id] ?? { x: 0, y: 0 };
  const tagOffset = (c: Callout) => {
    const a = byId(c.ids[0] as string);
    const s = { x: toX(a), y: toY(a) };
    const dy = s.y - m.t < 60 ? 34 : -34;
    return { s, tag: { x: s.x + (o === "landscape" ? 26 : 22), y: s.y + dy } };
  };
  return (
    <svg
      width="100%"
      height={H}
      viewBox={`0 0 ${width} ${H}`}
      role="img"
      aria-label={`Pitch plan, ${view.state === "with" ? "with the ball, 3-2-4-1" : "without the ball, 4-4-2"}. Stones at ${coord(view.stones.now)} metres.`}
      className="block"
    >
      {/* Dimension lines: the field measured like a plot of land. */}
      {o === "landscape" ? (
        <>
          <Dim x1={m.l} y1={18} x2={m.l + pw * k} y2={18} label="105.0" />
          <Dim x1={22} y1={m.t} x2={22} y2={m.t + ph * k} label="" side="left" />
          <text
            x={16}
            y={m.t + (ph * k) / 2}
            transform={`rotate(-90 16 ${m.t + (ph * k) / 2})`}
            textAnchor="middle"
            className="font-mono"
            style={{ ...INK.textDim, fontSize: 13 }}
          >
            68.0
          </text>
        </>
      ) : (
        <Dim x1={m.l} y1={18} x2={m.l + pw * k} y2={18} label="68.0" />
      )}
      <g transform={inner}>
        <rect
          x={0}
          y={0}
          width={PITCH.length}
          height={PITCH.width}
          style={{ fill: "var(--pitch-surface)" }}
        />
        {dotGrid().map((p) => (
          <circle
            key={`${p.x}-${p.y}`}
            cx={p.x}
            cy={p.y}
            r={1.1 / k}
            style={{ fill: "var(--pitch-line)" }}
          />
        ))}
        {pitchMarkings().map((d) => (
          <path
            key={d}
            d={d}
            fill="none"
            style={INK.line}
            strokeWidth={1}
            vectorEffect="non-scaling-stroke"
          />
        ))}
      </g>
      {/* Coordinates along the touchline, mono. */}
      {ticks.map((t) => {
        const p = mapPoint({ x: t, y: PITCH.width }, o);
        const q = o === "landscape" ? { x: m.l + p.x * k, y: m.t + ph * k + 22 } : null;
        if (q)
          return (
            <text
              key={t}
              x={q.x}
              y={q.y}
              textAnchor="middle"
              className="font-mono tabular-nums"
              style={{ ...INK.textMuted, fontSize: 12 }}
            >
              {t}
            </text>
          );
        const y = m.t + (PITCH.length - t) * k;
        return (
          <text
            key={t}
            x={m.l - 6}
            y={y + 4}
            textAnchor="end"
            className="font-mono tabular-nums"
            style={{ ...INK.textMuted, fontSize: 12 }}
          >
            {t}
          </text>
        );
      })}
      {/* Callout groups: a hairline through the players a callout names. */}
      {view.callouts
        .filter((c) => c.ids.length > 1)
        .map((c) => (
          <polyline
            key={`g${c.n}`}
            points={[...c.ids, ...(c.closed ? [c.ids[0] as string] : [])]
              .map((id) => `${toX(byId(id))},${toY(byId(id))}`)
              .join(" ")}
            fill="none"
            style={INK.chalk}
            strokeDasharray="1 4"
            strokeLinecap="round"
            strokeWidth={1.5}
          />
        ))}
      {/* Stones' path: from where he starts to where he is now. */}
      <line
        x1={toX(view.stones.from)}
        y1={toY(view.stones.from)}
        x2={toX(view.stones.now)}
        y2={toY(view.stones.now)}
        style={INK.chalk}
        strokeWidth={1}
      />
      <circle
        cx={toX(view.stones.from)}
        cy={toY(view.stones.from)}
        r={r}
        fill="none"
        style={INK.muted}
        strokeDasharray="2 3"
      />
      {OPP_PLAYERS.map((p) => (
        <circle
          key={p.id}
          cx={toX(byId(p.id))}
          cy={toY(byId(p.id))}
          r={r - 1}
          style={{ fill: "var(--team-b-fill)", stroke: "var(--team-b-ink)" }}
          strokeWidth={1.5}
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
        r={Math.max(5.5, r * 0.62)}
        style={{ fill: "var(--ball-fill)", stroke: "var(--ball-ring)" }}
        strokeWidth={1.5}
      />
      {/* Numbered keynotes. */}
      {view.callouts.map((c) => {
        const { s, tag } = tagOffset(c);
        return (
          <g key={`t${c.n}`}>
            <line x1={s.x} y1={s.y} x2={tag.x} y2={tag.y} style={INK.chalk} />
            <rect
              x={tag.x - 12}
              y={tag.y - 12}
              width={24}
              height={24}
              style={{ fill: "var(--surface-page)", stroke: "var(--ink)" }}
            />
            <text
              x={tag.x}
              y={tag.y + 5}
              textAnchor="middle"
              className="font-mono"
              style={{ ...INK.textChalk, fontSize: 14, fontWeight: 600 }}
            >
              {c.n}
            </text>
          </g>
        );
      })}
      {/* Stones' coordinate read-out beside him. */}
      <text
        x={toX(view.stones.now) + r + 6}
        y={toY(view.stones.now) + r + 14}
        textAnchor="start"
        className="font-mono tabular-nums"
        style={{ ...INK.textChalk, fontSize: 12 }}
      >
        {coord(view.stones.now)}
      </text>
    </svg>
  );
}

function StepScale({ step, steps }: { step: number; steps: number }) {
  return (
    <div className="flex items-center gap-3">
      <ol className="flex gap-1" aria-label={`Step ${step} of ${steps}`}>
        {Array.from({ length: steps }, (_, i) => (
          <li
            // biome-ignore lint/suspicious/noArrayIndexKey: fixed-order marks, one per unit
            key={i}
            className={`h-3 w-7 border ${i < step ? "border-[color:var(--ink)] bg-[var(--ink)]" : "border-control-border"}`}
          />
        ))}
      </ol>
      <span className="font-mono text-[13px] tabular-nums text-ink-muted">
        {String(step).padStart(2, "0")} / {String(steps).padStart(2, "0")}
      </span>
    </div>
  );
}

function StateSwitch({ view }: { view: LessonView }) {
  return (
    <fieldset>
      <legend className={eyebrow}>Shape</legend>
      <div className={`mt-3 grid grid-cols-2 border ${hairBorder}`}>
        {LESSON.states.map((s, i) => {
          const on = view.state === s.value;
          return (
            <button
              key={s.value}
              type="button"
              aria-pressed={on}
              onClick={() => view.setState(s.value as ShapeState)}
              className={`flex min-h-14 flex-col items-start justify-center px-4 py-2 text-left ${i > 0 ? `border-l ${hairBorder}` : ""} ${on ? "bg-surface-raised text-ink" : "text-ink-muted hover:text-ink"} ${focus}`}
            >
              <span className="text-[16px] font-medium">{s.label}</span>
              <span className="font-mono text-[13px] tabular-nums">{s.formation}</span>
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

function Keynotes({ view }: { view: LessonView }) {
  return (
    <ol className={`border-t ${hairBorder}`}>
      {view.callouts.map((c) => (
        <li key={c.n} className={`grid grid-cols-[32px_1fr] gap-4 border-b ${hairBorder} py-4`}>
          <span className="grid size-8 place-items-center border border-[color:var(--ink)] font-mono text-[14px] font-semibold">
            {c.n}
          </span>
          <span>
            <span className="block text-[18px] leading-snug font-semibold text-ink">{c.title}</span>
            <span className="block text-body text-ink-muted">{c.body}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}

function ReadOut({ view }: { view: LessonView }) {
  const d = Math.hypot(
    view.stones.now.x - view.stones.from.x,
    view.stones.now.y - view.stones.from.y,
  );
  return (
    <p
      className={`flex flex-wrap gap-x-6 gap-y-1 border ${hairBorder} px-4 py-3 font-mono text-[13px] tabular-nums text-ink-muted`}
    >
      <span>
        STONES <span className="text-ink">{coord(view.stones.now)}</span>
      </span>
      <span>
        FROM <span className="text-ink">{coord(view.stones.from)}</span>
      </span>
      <span>
        MOVED <span className="text-ink">{d.toFixed(1)} m</span>
      </span>
    </p>
  );
}

export function BlueprintLesson({ direction }: { direction: Direction }) {
  const view = useLesson();
  const [ref, width] = useMeasuredWidth(860);
  return (
    <Frame direction={direction} screen="lesson">
      <div
        ref={view.anchor}
        className="grid gap-8 px-4 pt-6 pb-10 md:px-8 lg:grid-cols-12 lg:gap-12 lg:pt-10"
      >
        <div className="flex flex-col gap-6 lg:col-span-4">
          <p className={eyebrow}>{LESSON.eyebrow}</p>
          <StepScale step={LESSON.step} steps={LESSON.steps} />
          <h1 className="font-display text-[clamp(36px,4.2vw,60px)] leading-[0.98] font-semibold tracking-[-0.025em] text-ink">
            {LESSON.title}
          </h1>
          <p className="text-body text-ink-muted">{LESSON.body}</p>
          <div className="hidden lg:block">
            <StateSwitch view={view} />
          </div>
          <div className="hidden lg:block">
            <Keynotes view={view} />
          </div>
        </div>
        <div className="min-w-0 lg:col-span-8">
          <div className={`lg:border ${hairBorder} lg:p-6`}>
            <div className="mb-3 hidden items-baseline justify-between lg:flex">
              <p className={eyebrow}>Plan · 105 × 68 m · 5 m grid</p>
              <p className={eyebrow}>Metres from the City goal line</p>
            </div>
            <div ref={ref}>
              <PitchPlan view={view} width={width} />
            </div>
          </div>
          <div className="mt-6 flex flex-col gap-6 lg:hidden">
            <StateSwitch view={view} />
            <Keynotes view={view} />
          </div>
          <div className="mt-6">
            <ReadOut view={view} />
          </div>
          <p className="mt-4 max-w-[80ch] text-[14px] leading-relaxed text-ink-muted">
            {LESSON.source}
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to={`/dev/directions/${direction.id}/home`} className={secondary}>
              Back
            </Link>
            <Link to={`/dev/directions/${direction.id}/tracks`} className={primary}>
              Next step
              <svg width="18" height="10" viewBox="0 0 18 10" aria-hidden="true" fill="none">
                <path d="M0 5h16M12 1l4 4-4 4" stroke="currentColor" />
              </svg>
            </Link>
          </div>
        </div>
      </div>
    </Frame>
  );
}

// ---------------------------------------------------------------------------------------------
// Tracks: the curriculum as a floor plan. Rooms are zones, bays are tracks, area = micro-lessons.

function Bay({
  placed,
  selected,
  onSelect,
  hatchId,
}: {
  placed: Placed<TrackSummary>;
  selected: boolean;
  onSelect: () => void;
  hatchId: string;
}) {
  const t = placed.item;
  const here = t.id === NEXT.track.id;
  const roomy = placed.w > 96 && placed.h > 72;
  const tiny = placed.w < 52 || placed.h < 36;
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      aria-label={`${trackCode(t.id)} ${t.title}: ${t.micro} micro-lessons, ${t.done} done`}
      className={`absolute overflow-hidden border text-left ${selected ? "z-10 border-[color:var(--ink)] bg-surface-raised" : `${hairBorder} hover:bg-surface-panel`} ${focus}`}
      style={{ left: placed.x, top: placed.y, width: placed.w, height: placed.h }}
    >
      {t.done > 0 && (
        <svg
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0"
          width="100%"
          height={`${(t.done / t.micro) * 100}%`}
        >
          <rect width="100%" height="100%" fill={`url(#${hatchId})`} />
        </svg>
      )}
      {!tiny && (
        <span className="relative block p-2">
          <span className="block font-mono text-[12px] tracking-[0.08em] text-ink-muted tabular-nums">
            {trackCode(t.id)}
            {roomy ? ` · ${t.micro}` : ""}
          </span>
          {roomy && (
            <span className="mt-1 line-clamp-3 text-[14px] leading-tight font-medium text-ink">
              {t.title}
            </span>
          )}
        </span>
      )}
      {here && (
        <span
          aria-hidden="true"
          className="absolute right-2 bottom-2 size-3 rounded-full bg-accent"
        />
      )}
    </button>
  );
}

/** Bays largest first: squarify keeps bays near square that way. */
function bySize(tracks: readonly TrackSummary[]): TrackSummary[] {
  return [...tracks].sort((a, b) => b.micro - a.micro);
}

const PHONE_FLOOR = 10;
const PX_PER_MICRO = 500;

function ScaleBar({ side, note }: { side: number; note: string }) {
  return (
    <p className="mt-6 flex items-center gap-4 font-mono text-[13px] uppercase tracking-[0.1em] text-ink-muted">
      <span
        aria-hidden="true"
        className="inline-block border border-[color:var(--ink)]"
        style={{ width: side, height: side }}
      />
      = 10 micro-lessons · {note}
    </p>
  );
}

function FloorPlan({
  width,
  selected,
  onSelect,
}: {
  width: number;
  selected: number;
  onSelect: (id: number) => void;
}) {
  const phone = width < 900;
  const pad = 0;
  if (!phone) {
    const H = Math.round(width * 0.58);
    const zones = squarify(ZONE_MICRO, (z) => z.micro, { x: pad, y: pad, w: width, h: H });
    return (
      <>
        <div className="relative" style={{ height: H }}>
          <svg aria-hidden="true" width="0" height="0" className="absolute">
            <HatchDefs id="bp-hatch-plan" />
          </svg>
          {zones.map((z) => {
            const inset = 30;
            const bays = squarify(bySize(z.item.tracks), (t) => Math.max(t.micro, 11), {
              x: z.x + 6,
              y: z.y + inset,
              w: z.w - 12,
              h: z.h - inset - 6,
            });
            return (
              <section key={z.item.zone.id} aria-label={z.item.zone.name}>
                <div
                  className="absolute border border-[color:var(--ink)]"
                  style={{ left: z.x, top: z.y, width: z.w - 2, height: z.h - 2 }}
                />
                <p
                  className="absolute truncate px-2 font-mono text-[12px] leading-[30px] uppercase tracking-[0.12em] text-ink-muted"
                  style={{ left: z.x, top: z.y, width: z.w }}
                >
                  <span className="text-ink">{z.item.zone.code}</span> {z.item.zone.name} ·{" "}
                  {figure(z.item.micro)}
                </p>
                {bays.map((b) => (
                  <Bay
                    key={b.item.id}
                    placed={b}
                    selected={selected === b.item.id}
                    onSelect={() => onSelect(b.item.id)}
                    hatchId="bp-hatch-plan"
                  />
                ))}
              </section>
            );
          })}
        </div>
        <ScaleBar
          side={Math.sqrt((10 * width * H) / TOTALS.micro)}
          note="area to scale, near enough"
        />
      </>
    );
  }
  // Phone: each zone is its own plan, full width, height from its size.
  return (
    <div className="flex flex-col gap-8">
      <svg aria-hidden="true" width="0" height="0" className="absolute">
        <HatchDefs id="bp-hatch-plan-v" />
      </svg>
      {ZONE_MICRO.map((z) => {
        // Floor so the smallest bay stays a 44 px target; the scale bar says so.
        const area = (t: TrackSummary) => Math.max(t.micro, PHONE_FLOOR);
        const h = Math.round((z.tracks.reduce((s, t) => s + area(t), 0) * PX_PER_MICRO) / width);
        const bays = squarify(bySize(z.tracks), area, { x: 0, y: 0, w: width, h });
        return (
          <section key={z.zone.id} aria-label={z.zone.name}>
            <h2 className="flex items-baseline justify-between gap-3 border-b border-[color:var(--ink)] pb-2">
              <span className="text-[18px] font-semibold text-ink">
                <span className="mr-2 font-mono text-[13px] text-ink-muted">{z.zone.code}</span>
                {z.zone.name}
              </span>
              <span className="font-mono text-[13px] tabular-nums text-ink-muted">
                {figure(z.micro)}
              </span>
            </h2>
            <div className="relative mt-2" style={{ height: h }}>
              {bays.map((b) => (
                <Bay
                  key={b.item.id}
                  placed={b}
                  selected={selected === b.item.id}
                  onSelect={() => onSelect(b.item.id)}
                  hatchId="bp-hatch-plan-v"
                />
              ))}
            </div>
          </section>
        );
      })}
      <ScaleBar
        side={Math.sqrt(10 * PX_PER_MICRO)}
        note="small bays drawn at 10 so they stay tappable"
      />
    </div>
  );
}

function Schedule({ track, direction }: { track: TrackSummary; direction: Direction }) {
  const zone = ZONES.find((z) => z.id === track.zone);
  return (
    <div className="flex flex-col gap-5">
      <p className={eyebrow}>Room schedule</p>
      <p className="font-pixel text-[64px] leading-none text-ink">{trackCode(track.id)}</p>
      <h2 className="font-display text-[28px] leading-tight font-semibold text-ink">
        {track.title}
      </h2>
      <TitleBlock
        rows={[
          ["Zone", `${zone?.code ?? ""} ${zone?.name ?? ""}`],
          ["Chapters", String(track.chapters)],
          ["Atoms", String(track.atoms)],
          ["Micro-lessons", String(track.micro)],
          ["Minutes", figure(track.minutes)],
          ["Done", `${track.done} / ${track.micro}`],
        ]}
      />
      <div>
        <p className={eyebrow}>One mark per micro-lesson</p>
        <p className="mt-3 flex flex-wrap gap-[3px]" aria-hidden="true">
          {Array.from({ length: track.micro }, (_, i) => (
            <span
              // biome-ignore lint/suspicious/noArrayIndexKey: fixed-order marks, one per unit
              key={i}
              className={`h-4 w-[5px] ${i < track.done ? "bg-[var(--ink)]" : "border border-control-border"}`}
            />
          ))}
        </p>
      </div>
      <Link to={`/dev/directions/${direction.id}/lesson`} className={primary}>
        Open track
      </Link>
    </div>
  );
}

export function BlueprintTracks({ direction }: { direction: Direction }) {
  const [selected, setSelected] = useState<number>(NEXT.track.id);
  const [ref, width] = useMeasuredWidth(900);
  const track = ZONE_MICRO.flatMap((z) => z.tracks).find((t) => t.id === selected) ?? NEXT.track;
  return (
    <Frame direction={direction} screen="tracks">
      <div className="px-4 pt-6 pb-36 md:px-8 md:pb-12 lg:pt-10">
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <p className={eyebrow}>Sheet A-02 · Floor plan</p>
            <h1 className="mt-4 font-display text-[clamp(40px,5vw,76px)] leading-[0.95] font-semibold tracking-[-0.03em] text-ink">
              {TOTALS.tracks} tracks, six zones
            </h1>
          </div>
          <p className="self-end text-body text-ink-muted lg:col-span-4">
            Each room is a zone, each bay a track. Floor area is the number of micro-lessons. Pick a
            bay to read its schedule.
          </p>
        </div>
        <div className="mt-10 grid gap-10 lg:grid-cols-12">
          <div ref={ref} className="min-w-0 lg:col-span-9">
            <FloorPlan width={width} selected={selected} onSelect={setSelected} />
          </div>
          <aside className="hidden lg:col-span-3 lg:block" aria-live="polite">
            <Schedule track={track} direction={direction} />
          </aside>
        </div>
      </div>
      <aside
        aria-live="polite"
        className={`fixed inset-x-0 bottom-[calc(64px+env(safe-area-inset-bottom))] z-30 border-t ${hairBorder} bg-surface-page px-4 py-3 lg:hidden`}
      >
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="font-mono text-[13px] tabular-nums text-ink-muted">
              {trackCode(track.id)} · {track.done}/{track.micro} · {track.chapters} ch
            </p>
            <p className="truncate text-[17px] font-semibold text-ink">{track.title}</p>
          </div>
          <Link to={`/dev/directions/${direction.id}/lesson`} className={`${primary} shrink-0`}>
            Open
          </Link>
        </div>
      </aside>
    </Frame>
  );
}
