// The lesson step every direction draws: Manchester City 2022/23, John Stones stepping from the back
// four into midfield (4-4-2 without the ball, 3-2-4-1 with it). City positions are the validated
// scene in ../scenes; the opponent and the ball are illustrative, authored here. Pitch metres,
// x 0..105 left to right (City attack left to right), y 0..68 top to bottom.
import type { ScenePoint } from "../../../scene/schema.ts";
import { parseScene } from "../../../scene/validate.ts";
import rawCity from "../scenes/city-2022-23-shapes.json";

export type ShapeState = "without" | "with";

const parsed = parseScene(rawCity);
if (!parsed.ok) throw new Error("The City shapes scene does not pass the scene validator.");
const CITY = parsed.scene;

export const PITCH = { length: 105, width: 68 } as const;

export interface Player {
  id: string;
  label: string;
  team: "a" | "b";
}

export const CITY_PLAYERS: readonly Player[] = CITY.entities.map((e) => ({
  id: e.id,
  label: e.label ?? "",
  team: "a" as const,
}));

const OPP_IDS = ["gk", "rb", "rcb", "lcb", "lb", "rm", "rcm", "lcm", "lm", "rf", "lf"] as const;
export const OPP_PLAYERS: readonly Player[] = OPP_IDS.map((id) => ({
  id: `opp-${id}`,
  label: id.toUpperCase(),
  team: "b" as const,
}));

/** Illustrative opponent: building from the back (City defends), then a 4-4-2 mid-block. */
const OPP: Record<ShapeState, Record<string, ScenePoint>> = {
  without: {
    "opp-gk": { x: 99, y: 34 },
    "opp-rb": { x: 80, y: 61 },
    "opp-rcb": { x: 88, y: 43 },
    "opp-lcb": { x: 88, y: 25 },
    "opp-lb": { x: 80, y: 7 },
    "opp-rm": { x: 62, y: 60 },
    "opp-rcm": { x: 73, y: 41 },
    "opp-lcm": { x: 72, y: 27 },
    "opp-lm": { x: 62, y: 8 },
    "opp-rf": { x: 44, y: 44 },
    "opp-lf": { x: 45, y: 24 },
  },
  with: {
    "opp-gk": { x: 100, y: 34 },
    "opp-rb": { x: 80, y: 56 },
    "opp-rcb": { x: 79, y: 41 },
    "opp-lcb": { x: 79, y: 27 },
    "opp-lb": { x: 80, y: 12 },
    "opp-rm": { x: 64, y: 57 },
    "opp-rcm": { x: 62, y: 41 },
    "opp-lcm": { x: 62, y: 27 },
    "opp-lm": { x: 64, y: 11 },
    "opp-rf": { x: 56, y: 46 },
    "opp-lf": { x: 57, y: 22 },
  },
};

const BALL: Record<ShapeState, ScenePoint> = {
  without: { x: 86.6, y: 25.6 },
  with: { x: 35.8, y: 36.2 },
};

export function positions(state: ShapeState): Record<string, ScenePoint> {
  const city = CITY.frames[state === "with" ? 1 : 0]?.positions ?? {};
  return { ...city, ...OPP[state] };
}

export function ballAt(state: ShapeState): ScenePoint {
  return BALL[state];
}

export const STONES = "city-stones";

export interface Callout {
  n: number;
  /** Players the callout points at; the first is the anchor. */
  ids: string[];
  title: string;
  body: string;
  /** Draw the group as a closed shape (the midfield box) rather than a line. */
  closed?: boolean;
}

export const CALLOUTS: Record<ShapeState, Callout[]> = {
  without: [
    {
      n: 1,
      ids: ["city-stones", "city-cb", "city-rb", "city-lb"],
      title: "Four at the back",
      body: "Stones is one of two centre-backs.",
    },
    {
      n: 2,
      ids: ["city-dm", "city-cm-left", "city-rw", "city-lw"],
      title: "Four in midfield",
      body: "A flat bank in front of the defence.",
    },
    {
      n: 3,
      ids: ["city-cm-right", "city-st"],
      title: "Two up front",
      body: "They press the centre-backs.",
    },
  ],
  with: [
    {
      n: 1,
      ids: ["city-stones"],
      title: "Stones steps up",
      body: "He leaves the back line and stands beside Rodri.",
    },
    {
      n: 2,
      ids: ["city-rb", "city-cb", "city-lb"],
      title: "Three stay behind",
      body: "The full-backs tuck in to make a back three.",
    },
    {
      n: 3,
      ids: ["city-cm-left", "city-dm", "city-stones", "city-cm-right"],
      closed: true,
      title: "A box in midfield",
      body: "Two plus two: more passing lanes through the press.",
    },
  ],
};

export const LESSON = {
  eyebrow: "T01 · The game · Shapes",
  step: 3,
  steps: 6,
  stepName: "Touch it",
  title: "One player changes the whole shape",
  body: "Without the ball City defend in a 4-4-2. With it, one centre-back walks into midfield and the same eleven become a 3-2-4-1. Switch the state and follow Stones.",
  source:
    "Source: The Analyst (Stats Perform), “John Stones’ centre-midfield and centre-back hybrid role”, 2023. City positions illustrative, from that description; opponent and ball illustrative.",
  states: [
    { value: "without", label: "Without the ball", formation: "4-4-2" },
    { value: "with", label: "With the ball", formation: "3-2-4-1" },
  ] as const,
} as const;

/** Linear blend of two position maps (state = f(t)). */
export function blend(
  from: Record<string, ScenePoint>,
  to: Record<string, ScenePoint>,
  t: number,
): Record<string, ScenePoint> {
  const out: Record<string, ScenePoint> = {};
  for (const id of Object.keys(to)) {
    const a = from[id] ?? (to[id] as ScenePoint);
    const b = to[id] as ScenePoint;
    out[id] = { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
  }
  return out;
}

/** Mean x of a line of players: used for the depth dimensions in the section drawing. */
export function meanX(pos: Record<string, ScenePoint>, ids: readonly string[]): number {
  const xs = ids.map((id) => pos[id]?.x ?? 0);
  return xs.reduce((s, x) => s + x, 0) / Math.max(1, xs.length);
}

/** Pitch markings in metres (105 x 68), as SVG path data in the landscape frame. */
export function pitchMarkings(): string[] {
  const L = PITCH.length;
  const W = PITCH.width;
  const cy = W / 2;
  const box = (x0: number, depth: number, width: number, dir: 1 | -1) =>
    `M${x0} ${cy - width / 2} H${x0 + dir * depth} V${cy + width / 2} H${x0}`;
  const arc = (spot: number, dir: 1 | -1) => {
    // The D: the part of the 9.15 m circle round the spot outside the 16.5 m box.
    const dx = 16.5 - 11;
    const dy = Math.sqrt(9.15 ** 2 - dx ** 2);
    const x = spot + dir * dx;
    return `M${x} ${cy - dy} A9.15 9.15 0 0 ${dir === 1 ? 1 : 0} ${x} ${cy + dy}`;
  };
  return [
    `M0 0 H${L} V${W} H0 Z`,
    `M${L / 2} 0 V${W}`,
    `M${L / 2 - 9.15} ${cy} a9.15 9.15 0 1 0 18.3 0 a9.15 9.15 0 1 0 -18.3 0`,
    box(0, 16.5, 40.32, 1),
    box(L, 16.5, 40.32, -1),
    box(0, 5.5, 18.32, 1),
    box(L, 5.5, 18.32, -1),
    arc(11, 1),
    arc(L - 11, -1),
  ];
}

/** The 5 m dot grid (inner points only). */
export function dotGrid(step = 5): ScenePoint[] {
  const out: ScenePoint[] = [];
  for (let x = step; x < PITCH.length; x += step) {
    for (let y = step; y < PITCH.width; y += step) out.push({ x, y });
  }
  return out;
}

/** "50.0, 41.0": the coordinate label format on every pitch. */
export function coord(p: ScenePoint): string {
  return `${p.x.toFixed(1)}, ${p.y.toFixed(1)}`;
}
