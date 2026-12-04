// The coordinate read-out (DESIGN.md §4 "Coordinate read-out", STYLE.md §7): a raised panel beside or
// under the pitch, never on it, so it cannot collide with a disc or a callout. Each row names a player
// in mono capitals and gives where it is in canonical metres to 0.1 ("STONES 52.5, 30.0"); with a
// start point it adds FROM and MOVED. It is announced politely, so a drag is heard as it settles.
import { formatMetres } from "./Pitch.tsx";

export interface ReadoutRow {
  /** The player or point, for example "Stones" (shown in capitals). */
  name: string;
  x: number;
  y: number;
  /** Where it started; adds the FROM and MOVED lines. */
  from?: { x: number; y: number };
}

export interface PitchReadoutProps {
  rows: readonly ReadoutRow[];
  /** The panel's accessible name. Default "Coordinates in metres". */
  label?: string;
  className?: string;
}

const pair = (p: { x: number; y: number }): string => `${formatMetres(p.x)}, ${formatMetres(p.y)}`;

/** Distance between two canonical points in metres. */
export function movedMetres(a: { x: number; y: number }, b: { x: number; y: number }): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

export function PitchReadout({
  rows,
  label = "Coordinates in metres",
  className,
}: PitchReadoutProps) {
  return (
    <section
      aria-label={label}
      aria-live="polite"
      data-pitch-readout
      className={`rounded-lg border border-control-border bg-surface-raised p-3 font-mono text-label text-ink tabular-nums${className ? ` ${className}` : ""}`}
    >
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
        {rows.map((row) => (
          <div key={row.name} className="contents">
            <dt className="uppercase tracking-wide">{row.name}</dt>
            <dd>{pair(row)}</dd>
            {row.from ? (
              <>
                <dt className="uppercase tracking-wide text-ink-muted">From</dt>
                <dd className="text-ink-muted">{pair(row.from)}</dd>
                <dt className="uppercase tracking-wide text-ink-muted">Moved</dt>
                <dd>{`${formatMetres(movedMetres(row.from, row))} m`}</dd>
              </>
            ) : null}
          </div>
        ))}
      </dl>
    </section>
  );
}
