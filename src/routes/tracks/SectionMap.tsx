// The tracks map (Phase 12, UI-02, REBRAND.md §1 finding 3): Section B–B, the club building cut
// open. One floor per part of the brief (A to G), one room per track, one square per micro-lesson
// (ADR 0032 borrow list, STYLE.md §3 "the pixel cell"). A filled chalk square is finished, a chalk
// outline is a lesson in this build, a worn dot is still to come: they differ by shape and fill,
// never colour alone (STYLE.md §4). The square of the learner's next lesson is the one orange thing.
// HTML, not SVG: every floor is a section with a heading and every room a list item, so the map is
// read and tabbed in study order (A first). From 1024 px the floors stack as a building, A at the
// ground; below it the learner's floor A comes first (REBRAND.md §5 Section defect).
import type { CSSProperties } from "react";
import { useNavigate } from "react-router";
import { inAppClick } from "../../ui/shell/Breadcrumb.tsx";
import {
  type BuildingState,
  figure,
  type Mark,
  type TrackState,
  trackCode,
} from "../home/building.ts";

const CELL = "block size-2 shrink-0";

function Square({ mark, next }: { mark: Mark; next: boolean }) {
  if (next) return <span className={`${CELL} bg-accent`} data-mark="next" />;
  if (mark === "done") return <span className={`${CELL} bg-ink`} data-mark="done" />;
  if (mark === "open") return <span className={`${CELL} border border-ink`} data-mark="open" />;
  return (
    <span className={`${CELL} flex items-center justify-center`} data-mark="todo">
      <span className="block size-1 bg-ink-muted" />
    </span>
  );
}

function Room({ track, nextLessonIndex }: { track: TrackState; nextLessonIndex: number }) {
  const navigate = useNavigate();
  const style = { flex: `${Math.max(track.marks.length, 8)} 1 9rem` } as CSSProperties;
  const words = `${track.done} of ${track.marks.length} micro-lessons finished, ${track.open} in this build.`;
  return (
    <li
      data-room={trackCode(track.n)}
      data-next={track.next ? "" : undefined}
      style={style}
      className="flex min-h-24 min-w-0 flex-col gap-2 border-ink-muted border-t border-r p-3"
    >
      <span className="coord text-[12px] text-ink-muted">{trackCode(track.n)}</span>
      {track.href ? (
        <a
          href={track.href}
          onClick={inAppClick(navigate, track.href)}
          className="min-h-11 text-[15px] text-ink leading-tight font-semibold underline decoration-1 underline-offset-4 hov:decoration-2 fv:outline-2 fv:outline-focus-ring fv:outline-offset-2"
        >
          {track.title}
          <span className="sr-only">{`. ${words}`}</span>
        </a>
      ) : (
        <span className="text-[15px] text-ink-muted leading-tight font-semibold">
          {track.title}
          <span className="sr-only">{`. Coming later. ${track.marks.length} micro-lessons.`}</span>
        </span>
      )}
      <span aria-hidden="true" className="mt-auto flex flex-wrap gap-1">
        {track.marks.map((mark, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: one fixed square per micro-lesson
          <Square key={i} mark={mark} next={track.next && i === nextLessonIndex} />
        ))}
      </span>
      <span aria-hidden="true" className="coord text-[12px] text-ink-muted tabular-nums">
        {`${track.done}/${track.marks.length}`}
      </span>
    </li>
  );
}

export function SectionMap({
  state,
  nextLessonIndex,
}: {
  state: BuildingState;
  /** Index of the next lesson's square inside the next track, or -1. */
  nextLessonIndex: number;
}) {
  return (
    <section aria-labelledby="tracks-map-title" data-figure="tracks-map" className="mt-8">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
        <h2 id="tracks-map-title" className="coord text-[13px] text-ink-muted">
          Section B–B · the club cut open
        </h2>
        <ul
          aria-label="Legend"
          className="coord flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-ink-muted"
        >
          <li className="flex items-center gap-2">
            <Square mark="done" next={false} />
            Finished
          </li>
          <li className="flex items-center gap-2">
            <Square mark="open" next={false} />
            To study
          </li>
          <li className="flex items-center gap-2">
            <Square mark="todo" next={false} />
            To come
          </li>
          {state.nextTrack ? (
            <li className="flex items-center gap-2">
              <Square mark="open" next />
              You are here
            </li>
          ) : null}
        </ul>
      </div>
      <ol className="mt-4 flex flex-col border-ink border-x-2 border-t-2 lg:flex-col-reverse">
        {state.floors.map((floor) => (
          <li
            key={floor.letter}
            data-floor={floor.letter}
            className="flex flex-col border-ink border-b-2 md:flex-row"
          >
            <section aria-labelledby={`floor-${floor.letter}`} className="contents">
              <div className="flex items-baseline gap-3 border-ink-muted border-b p-3 md:w-30 md:shrink-0 md:flex-col md:gap-1 md:border-r md:border-b-0">
                <span aria-hidden="true" className="font-pixel text-[40px] text-ink leading-none">
                  {floor.letter}
                </span>
                <h3
                  id={`floor-${floor.letter}`}
                  className="text-[15px] text-ink leading-tight font-semibold"
                >
                  <span className="sr-only">{`Part ${floor.letter}: `}</span>
                  {floor.name}
                </h3>
                <span className="coord ml-auto text-[12px] text-ink-muted tabular-nums md:ml-0">
                  {`${floor.tracks.length} ${floor.tracks.length === 1 ? "track" : "tracks"} · ${figure(floor.micro)}`}
                </span>
              </div>
              <ul className="-mt-px -mr-px flex min-w-0 flex-1 flex-wrap">
                {floor.tracks.map((track) => (
                  <Room
                    key={track.n}
                    track={track}
                    nextLessonIndex={track.next ? nextLessonIndex : -1}
                  />
                ))}
              </ul>
            </section>
          </li>
        ))}
      </ol>
      {/* The ground: cut earth, hatched at 45 degrees (STYLE.md §2 "Section"). */}
      <svg
        aria-hidden="true"
        width="100%"
        height="14"
        className="block border-ink border-t-4 max-lg:hidden"
      >
        <defs>
          <pattern
            id="tracks-map-earth"
            width="14"
            height="14"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(45)"
          >
            <line
              x1="0"
              y1="0"
              x2="0"
              y2="14"
              style={{ stroke: "var(--ink-muted)" }}
              strokeWidth={1}
            />
          </pattern>
        </defs>
        <rect width="100%" height="14" fill="url(#tracks-map-earth)" />
      </svg>
    </section>
  );
}
