// Pure core of the `pitch-size` interaction (07 D-05). No React: the component, the walker oracle and
// the unit tests import the same functions, so the three can never disagree about a threshold.
//
// Every figure below is stated by a registry excerpt, never invented:
//   law1-touchline-length  src-ifab-laws-2026-27   touchline 90 to 120 m
//   law1-goal-line-length  src-ifab-laws-2026-27   goal line 45 to 90 m
//   law1-touchline-longer  src-ifab-laws-2026-27   the touchline is longer than the goal line
//   law1-intl-touchline    src-ifab-laws-2026-27   international touchline 100 to 110 m
//   law1-intl-goal-line    src-ifab-laws-2026-27   international goal line 64 to 75 m
//   rule-k17-pitch-size    src-pl-handbook-2026-27 Premier League matches use 105 m by 68 m
// The readout changes exactly at these values and nowhere else (Inkworks rule 3). Erasable
// TypeScript only.

export interface PitchSize {
  /** Touchline length in metres (the long side). */
  length: number;
  /** Goal line length in metres (the short side). */
  width: number;
}

export const LAW1 = { length: [90, 120], width: [45, 90] } as const;
export const INTERNATIONAL = { length: [100, 110], width: [64, 75] } as const;
export const PREMIER_LEAGUE = { length: 105, width: 68 } as const;

/** The fixed stage of the interaction: the largest Law 1 pitch (120 m by 90 m), drawn with run-off. */
export const FRAME = { length: LAW1.length[1], width: LAW1.width[1] } as const;

/** A point in the length (x) and width (y) plane: where the pitch corner sits. */
export interface Corner {
  x: number;
  y: number;
}

/**
 * Where the pitch corner may sit under Law 1: (90, 45), (120, 45), (120, 90), (91, 90), (90, 89).
 * The last two vertices are the rule that the touchline is longer than the goal line, so 90 m by
 * 90 m is outside (07-UI-SPEC "Corner ranges").
 */
export const LAW1_POLYGON: readonly Corner[] = [
  { x: LAW1.length[0], y: LAW1.width[0] },
  { x: LAW1.length[1], y: LAW1.width[0] },
  { x: LAW1.length[1], y: LAW1.width[1] },
  { x: LAW1.length[0] + 1, y: LAW1.width[1] },
  { x: LAW1.length[0], y: LAW1.width[1] - 1 },
];

/** Where the pitch corner may sit for an international match: (100, 64) to (110, 75). */
export const INTERNATIONAL_RECT: readonly Corner[] = [
  { x: INTERNATIONAL.length[0], y: INTERNATIONAL.width[0] },
  { x: INTERNATIONAL.length[1], y: INTERNATIONAL.width[0] },
  { x: INTERNATIONAL.length[1], y: INTERNATIONAL.width[1] },
  { x: INTERNATIONAL.length[0], y: INTERNATIONAL.width[1] },
];

/** The chip words of the two corner zones. */
export const ZONE_CHIPS = {
  law1: "Law 1: the corner can sit here",
  international: "International matches",
} as const;

/** The shortest gap Law 1 allows between the two lengths: the touchline is longer by at least 1 m. */
const MIN_GAP = 1;

/** Which Law 1 limit a size sits on, when it sits on one. */
export type Law1Limit = "touchline" | "goal-line" | "longer" | null;

export interface Readout {
  law1: { allowed: boolean; limit: Law1Limit };
  international: { allowed: boolean };
  k17: {
    matches: boolean;
    /** Touchline minus 105 m: positive is longer, negative is shorter. */
    lengthDiff: number;
    /** Goal line minus 68 m: positive is wider, negative is narrower. */
    widthDiff: number;
  };
}

function between(n: number, range: readonly [number, number]): boolean {
  return n >= range[0] && n <= range[1];
}

/** The whole-metre size in the Law 1 polygon nearest to the request (snap is the step in metres). */
export function clampSize(size: PitchSize, snap = 1): PitchSize {
  const step = Number.isFinite(snap) && snap > 0 ? snap : 1;
  const round = (n: number) => Math.round(n / step) * step;
  const length = Math.min(LAW1.length[1], Math.max(LAW1.length[0], round(size.length)));
  const widthMax = Math.min(LAW1.width[1], length - MIN_GAP);
  const width = Math.min(widthMax, Math.max(LAW1.width[0], round(size.width)));
  return { length, width };
}

/**
 * The size a request becomes: clamped like `clampSize`, or `previous` when the request is not a
 * finite number (threat T-07-07: bad input never reaches the readout).
 */
export function nextSize(previous: PitchSize, request: PitchSize, snap = 1): PitchSize {
  if (!Number.isFinite(request.length) || !Number.isFinite(request.width)) return previous;
  return clampSize(request, snap);
}

/** A corner point (drag or arrow key, in metres) as the nearest legal whole-metre corner. */
export function constrainCorner(p: Corner, snap = 1): Corner {
  const size = clampSize({ length: p.x, width: p.y }, snap);
  return { x: size.length, y: size.width };
}

/** The Law 1 limit the size sits on, for the one extra readout sentence at a clamp edge. */
export function limitOf(size: PitchSize): Law1Limit {
  if (size.width === size.length - MIN_GAP) return "longer";
  if (size.length === LAW1.length[0] || size.length === LAW1.length[1]) return "touchline";
  if (size.width === LAW1.width[0] || size.width === LAW1.width[1]) return "goal-line";
  return null;
}

/** The three verdicts for one size; comparisons are inclusive at each real threshold. */
export function readout(size: PitchSize): Readout {
  const law1 =
    between(size.length, LAW1.length) &&
    between(size.width, LAW1.width) &&
    size.length > size.width;
  return {
    law1: { allowed: law1, limit: law1 ? limitOf(size) : null },
    international: {
      allowed:
        between(size.length, INTERNATIONAL.length) && between(size.width, INTERNATIONAL.width),
    },
    k17: {
      matches: size.length === PREMIER_LEAGUE.length && size.width === PREMIER_LEAGUE.width,
      lengthDiff: size.length - PREMIER_LEAGUE.length,
      widthDiff: size.width - PREMIER_LEAGUE.width,
    },
  };
}

/** The heading line of the readout, "105 m by 68 m". */
export function sizeLabel(size: PitchSize): string {
  return `${size.length} m by ${size.width} m`;
}

/** The Premier League line of the readout; a zero part is left out. */
export function k17Line(size: PitchSize): string {
  const { matches, lengthDiff, widthDiff } = readout(size).k17;
  if (matches) {
    return `Premier League Rule K.17: matches ${PREMIER_LEAGUE.length} m by ${PREMIER_LEAGUE.width} m.`;
  }
  const parts: string[] = [];
  if (lengthDiff !== 0) {
    parts.push(`${Math.abs(lengthDiff)} m ${lengthDiff > 0 ? "longer" : "shorter"}`);
  }
  if (widthDiff !== 0) {
    parts.push(`${Math.abs(widthDiff)} m ${widthDiff > 0 ? "wider" : "narrower"}`);
  }
  return `Premier League Rule K.17: ${parts.join(" and ")} than ${PREMIER_LEAGUE.length} m by ${PREMIER_LEAGUE.width} m.`;
}

/**
 * The extra sentence the Law 1 line gets when the size sits on a Law 1 limit, or null away from the
 * limits (07-UI-SPEC "Readout"). The words are the UI-SPEC copy.
 */
export function limitSentence(size: PitchSize): string | null {
  const { allowed, limit } = readout(size).law1;
  if (!allowed) return null;
  if (limit === "touchline") return "This is the Law 1 limit: touchlines are 90–120 m.";
  if (limit === "goal-line") return "This is the Law 1 limit: goal lines are 45–90 m.";
  if (limit === "longer") return "Touchlines must be longer than goal lines.";
  return null;
}

/** The Law 1 line, with the extra sentence when the size sits on one of the Law 1 limits. */
export function law1Line(size: PitchSize): string {
  if (!readout(size).law1.allowed) return "Law 1: not allowed.";
  const limit = limitSentence(size);
  return limit === null ? "Law 1: allowed." : `Law 1: allowed. ${limit}`;
}

/** The international line of the readout. */
export function internationalLine(size: PitchSize): string {
  return readout(size).international.allowed
    ? "International matches: allowed."
    : "International matches: not allowed. They need 100–110 m by 64–75 m.";
}

/** What the live region says on a drag release, a stepper change or a key press: the whole readout. */
export function announcement(size: PitchSize): string {
  return [`${sizeLabel(size)}.`, law1Line(size), internationalLine(size), k17Line(size)].join(" ");
}

/** The accessible name of the corner handle (07-UI-SPEC "Drag"). */
export function handleName(size: PitchSize): string {
  return `Pitch corner: ${size.length} m by ${size.width} m. Use the arrow keys to resize.`;
}

/** One dashed size outline of display mode, and its chip. */
export interface Outline {
  length: number;
  width: number;
  label: string;
}

/** The `show` values of `<SizeStill>`, the only ones a lesson may use (threat T-07-08). */
export const SIZE_STILL_SHOWS = ["standard", "law1", "international", "ranges", "answer"] as const;
export type SizeStillShow = (typeof SIZE_STILL_SHOWS)[number];

export function isSizeStillShow(value: unknown): value is SizeStillShow {
  return typeof value === "string" && (SIZE_STILL_SHOWS as readonly string[]).includes(value);
}

/** What one still draws: the field, the dashed outlines, the corner zones, the answer diamond. */
export interface StillPreset {
  /** The field drawn in the frame. */
  field: PitchSize;
  outlines: readonly Outline[];
  zones: boolean;
  /** The ADR 0014 answer-key diamond at the corner of the Premier League size. */
  answer: boolean;
  /** The accessible name of the board. */
  title: string;
}

const START: PitchSize = { length: LAW1.length[0], width: LAW1.width[0] };
const PL: PitchSize = { length: PREMIER_LEAGUE.length, width: PREMIER_LEAGUE.width };

export const STILL_PRESETS: Readonly<Record<SizeStillShow, StillPreset>> = {
  standard: {
    field: PL,
    outlines: [],
    zones: false,
    answer: false,
    title: "A Premier League pitch, 105 m by 68 m",
  },
  law1: {
    field: START,
    outlines: [
      { length: 90, width: 45, label: "Smallest: 90 m by 45 m" },
      { length: 120, width: 90, label: "Largest: 120 m by 90 m" },
    ],
    zones: false,
    answer: false,
    title: "The smallest and largest pitch Law 1 allows",
  },
  international: {
    field: START,
    outlines: [
      { length: 100, width: 64, label: "International: smallest" },
      { length: 110, width: 75, label: "International: largest" },
    ],
    zones: false,
    answer: false,
    title: "The smallest and largest pitch for international matches",
  },
  ranges: {
    field: START,
    outlines: [],
    zones: true,
    answer: false,
    title: "Where the pitch corner can sit under Law 1 and for international matches",
  },
  answer: {
    field: PL,
    outlines: [],
    zones: true,
    answer: true,
    title: "The Premier League corner, 105 m by 68 m, inside both ranges",
  },
};
