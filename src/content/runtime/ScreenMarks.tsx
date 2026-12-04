// The lesson shell's title block (Phase 12, UI-03, REBRAND.md §1 finding 8): where the learner is,
// drawn instead of written. A mono coordinate names the chapter (track code and part), one square per
// screen shows the way through the lesson (filled chalk: passed, a heavy chalk outline: this screen,
// a worn dot: to come; STYLE.md §3 "the pixel cell", §4), and the screen number is a pixel numeral
// with the count in mono beside it (STYLE.md §7). Never orange: on a lesson the ball is the orange
// (DESIGN.md §3.1). The words stay in the context line and the screen announcer, so the block is
// aria-hidden and adds no second reading.

/** "T01" from a track id such as `t01-the-game`; empty for an id without a number. */
export function trackCodeOf(trackId: string): string {
  const m = /^t(\d{2})-/.exec(trackId);
  return m ? `T${m[1]}` : "";
}

export interface ScreenMarksProps {
  trackId: string;
  letter: string;
  /** Zero-based index of the screen on view. */
  index: number;
  total: number;
  /** True once the lesson is finished: every square is filled. */
  finished?: boolean;
}

export function ScreenMarks({ trackId, letter, index, total, finished = false }: ScreenMarksProps) {
  const code = trackCodeOf(trackId);
  const label = [code, letter ? `PART ${letter}` : ""].filter(Boolean).join(" · ");
  const two = (n: number) => String(n).padStart(2, "0");
  return (
    <div
      data-title-block=""
      data-screen-marks=""
      aria-hidden="true"
      className="mt-2 mb-1 flex flex-wrap items-center gap-x-5 gap-y-2"
    >
      <span className="flex items-baseline gap-2">
        <span className="font-pixel text-[32px] text-ink leading-none tabular-nums">
          {two(Math.min(index + 1, total))}
        </span>
        <span className="coord text-[13px] text-ink-muted">{`/ ${two(total)}`}</span>
      </span>
      <span className="flex flex-col gap-2">
        {label ? <span className="coord text-[12px] text-ink-muted">{label}</span> : null}
        <span className="flex flex-wrap gap-1">
          {Array.from({ length: total }, (_, i) => {
            const passed = finished || i < index;
            const here = !finished && i === index;
            return (
              <span
                // biome-ignore lint/suspicious/noArrayIndexKey: one fixed square per screen
                key={i}
                data-mark={passed ? "done" : here ? "here" : "todo"}
                className={
                  passed
                    ? "block size-3 bg-ink"
                    : here
                      ? "block size-3 border-2 border-ink"
                      : "flex size-3 items-center justify-center"
                }
              >
                {passed || here ? null : <span className="block size-1 bg-ink-muted" />}
              </span>
            );
          })}
        </span>
      </span>
    </div>
  );
}
