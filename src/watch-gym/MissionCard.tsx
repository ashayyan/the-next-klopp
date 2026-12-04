// The mission card (08-08, UI-SPEC "Watch Gym player" item 2): the one question, shown before the
// clip plays (prequestion, D-31), then "While it plays, watch:" and its 1-3 items with 4 px square ink
// markers drawn in CSS, never emoji. A Surface panel; it never moves.
import { Surface } from "../ui/Surface.tsx";

export const WATCH_FOR = "While it plays, watch:";

export interface MissionCardProps {
  question: string;
  watch: readonly string[];
  /** `h2` on the player page; `h3` where the player sits inside a page section (embedded). */
  headingLevel?: 2 | 3;
}

export function MissionCard({ question, watch, headingLevel = 2 }: MissionCardProps) {
  const Heading = headingLevel === 2 ? "h2" : "h3";
  return (
    <Surface level="panel" className="rounded-md px-4 py-4 md:px-6">
      <div data-mission-card="" className="flex flex-col gap-4">
        <Heading
          data-mission-question=""
          className="max-w-prose font-display text-heading [font-stretch:var(--font-display-stretch)]"
        >
          {question}
        </Heading>
        <div className="flex flex-col gap-2">
          <p className="text-label text-ink-muted">{WATCH_FOR}</p>
          <ul className="m-0 flex list-none flex-col gap-2 p-0">
            {watch.map((item) => (
              <li key={item} className="flex items-baseline gap-3 text-body">
                <span aria-hidden="true" className="size-1 shrink-0 translate-y-[-0.2em] bg-ink" />
                <span className="min-w-0">{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Surface>
  );
}
