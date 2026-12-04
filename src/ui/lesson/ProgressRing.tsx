import { Meter } from "@base-ui/react/meter";
import { ringPercent } from "../../progress/mastery.ts";

export interface ProgressRingProps {
  /** The secure share: the chalk arc. */
  value: number;
  max: number;
  /** The visible words and the meter's name, for example "4 of 10 concepts". */
  label: string;
  /** Cards still learning: a second, thinner arc in muted ink after the chalk arc (D-31). */
  learning?: number;
  /** A 32 px ring with no centre text, for list rows; the visible counts beside it are its name. */
  compact?: boolean;
  /** Keep the label for assistive technology only; the caller shows the same words (or more) itself. */
  hideLabel?: boolean;
  /** Put the label under the ring instead of beside it. */
  stacked?: boolean;
  /** Ring diameter in CSS pixels. */
  size?: number;
}

const RADIUS = 16;
const VIEW = 40;
/** Stroke widths in CSS pixels at every size: the secure arc 4, the learning arc 2, the track 4. */
const SECURE_PX = 4;
const LEARNING_PX = 2;
const COMPACT_SIZE = 32;

/** Two decimals, so the markup stays short. */
const tidy = (n: number) => Math.round(n * 100) / 100;

/**
 * An SVG progress ring with Base UI Meter semantics (`role="meter"` with value, min, max and the
 * label as its name). From 12 o'clock clockwise: the secure share in chalk at 4 px (never orange:
 * DESIGN.md §3.1 lists progress rings under "Never orange"), then the learning share in muted ink at 2 px on the same radius
 * (thinner, so it differs by shape and not by colour alone), then the track in the panel tone for
 * what is still new. The secure share is also written as a number in the middle (64 px ring), so the
 * fill is never the only carrier. Static: no fill animation and no count-up (D-48). There is no
 * streak, no "lost" look and no urgency: a ring at 0 is just empty.
 */
export function ProgressRing({
  value,
  max,
  label,
  learning = 0,
  compact = false,
  hideLabel = false,
  stacked = false,
  size = 64,
}: ProgressRingProps) {
  const diameter = compact ? COMPACT_SIZE : size;
  const safeMax = max > 0 ? max : 1;
  const secure = Math.min(Math.max(value, 0), safeMax);
  const still = Math.min(Math.max(learning, 0), safeMax - secure);
  const percent = ringPercent(secure, safeMax);
  // Arc lengths on a path of length 100. Any secure card draws at least one unit, so it is seen.
  const secureArc = secure > 0 ? Math.min(100, Math.max(1, (secure / safeMax) * 100)) : 0;
  const learningArc =
    still > 0 ? Math.min(100 - secureArc, Math.max(1, (still / safeMax) * 100)) : 0;
  const unit = VIEW / diameter;
  return (
    <Meter.Root
      value={secure}
      min={0}
      max={safeMax}
      getAriaValueText={() => label}
      data-progress-ring
      className={`inline-flex items-center gap-3 ${stacked ? "flex-col text-center" : ""}`}
    >
      <span className="relative inline-flex shrink-0" style={{ width: diameter, height: diameter }}>
        <svg
          viewBox={`0 0 ${VIEW} ${VIEW}`}
          width={diameter}
          height={diameter}
          aria-hidden="true"
          focusable="false"
          className="-rotate-90 block"
        >
          <circle
            cx={20}
            cy={20}
            r={RADIUS}
            fill="none"
            strokeWidth={SECURE_PX * unit}
            className="stroke-surface-panel"
          />
          {learningArc > 0 ? (
            <circle
              data-ring-learning
              cx={20}
              cy={20}
              r={RADIUS}
              fill="none"
              strokeWidth={LEARNING_PX * unit}
              pathLength={100}
              strokeDasharray={`${tidy(learningArc)} ${tidy(100 - learningArc)}`}
              strokeDashoffset={-tidy(secureArc)}
              className="stroke-ink-muted"
            />
          ) : null}
          {secureArc > 0 ? (
            <circle
              data-ring-fill
              cx={20}
              cy={20}
              r={RADIUS}
              fill="none"
              strokeWidth={SECURE_PX * unit}
              pathLength={100}
              strokeDasharray={`${tidy(secureArc)} ${tidy(100 - secureArc)}`}
              className="stroke-ink"
            />
          ) : null}
        </svg>
        {compact ? null : (
          <span aria-hidden="true" className="absolute inset-0 flex items-center justify-center">
            {/* The number sits in the hole of the ring on the page tone, so a contrast check reads a plain background and not the arcs beneath. */}
            <span className="rounded-sm bg-surface-page px-0.5 font-mono text-label tabular-nums">
              {`${percent}%`}
            </span>
          </span>
        )}
      </span>
      <Meter.Label className={hideLabel ? "sr-only" : "text-label text-ink"}>{label}</Meter.Label>
    </Meter.Root>
  );
}
