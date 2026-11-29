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

/** The Law 1 line, with the extra sentence when the size sits on one of the Law 1 limits. */
export function law1Line(size: PitchSize): string {
  const { allowed, limit } = readout(size).law1;
  if (!allowed) return "Law 1: not allowed.";
  if (limit === "touchline") {
    return "Law 1: allowed. This is the Law 1 limit: touchlines are 90–120 m.";
  }
  if (limit === "goal-line") {
    return "Law 1: allowed. This is the Law 1 limit: goal lines are 45–90 m.";
  }
  if (limit === "longer") return "Law 1: allowed. Touchlines must be longer than goal lines.";
  return "Law 1: allowed.";
}

/** The international line of the readout. */
export function internationalLine(size: PitchSize): string {
  return readout(size).international.allowed
    ? "International matches: allowed."
    : "International matches: not allowed. They need 100–110 m by 64–75 m.";
}
