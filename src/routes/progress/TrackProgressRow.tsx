// One track block on /progress (06-UI-SPEC "Progress /progress" item 3, D-31, D-32): the track line
// with its badges, how many lessons are finished, and one row per part with a static mastery ring and
// the exact counts in words. A list, not a card grid. The badges say what happened ("Track finished",
// "{k} new lessons"); nothing here can say that something was lost or is overdue.
import { plural } from "../../content/plural.ts";
import { Badge } from "../../ui/lesson/Badge.tsx";
import { ProgressRing } from "../../ui/lesson/ProgressRing.tsx";
import type { PartRow, TrackBlock } from "./blocks.ts";

/** The words beside a ring: "{s} of {c} cards secure, {l} learning." or "Not started." */
export function partLine(counts: PartRow["counts"]): string {
  if (counts.s + counts.l === 0) return "Not started.";
  return `${counts.s} of ${plural(counts.c, "card", "cards")} secure, ${counts.l} learning.`;
}

/** The ring's name: the same counts with the part, without a full stop. */
export function partMeterName(part: PartRow): string {
  const { s, l, c } = part.counts;
  return `Part ${part.letter}: ${s} of ${plural(c, "card", "cards")} secure, ${l} learning`;
}

function PartRowView({ part }: { part: PartRow }) {
  const { s, l, c } = part.counts;
  return (
    <li data-part-row={part.chapter} className="flex items-center gap-4">
      <ProgressRing value={s} max={c} learning={l} label={partMeterName(part)} hideLabel />
      <div className="flex min-w-0 flex-col">
        <span className="break-words font-semibold text-body">{`Part ${part.letter}`}</span>
        <span data-part-line className="break-words text-ink-muted text-label">
          {partLine(part.counts)}
        </span>
      </div>
    </li>
  );
}

export function TrackProgressRow({ block }: { block: TrackBlock }) {
  const { badge } = block;
  return (
    <li data-track-block={block.id} className="flex flex-col gap-4 py-6 first:pt-0 last:pb-0">
      <div className="flex flex-col gap-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <h3 className="break-words font-semibold text-body">{block.title}</h3>
          {badge.earned ? <Badge kind="done">Track finished</Badge> : null}
          {badge.newCount > 0 ? (
            <Badge kind="neutral">{plural(badge.newCount, "new lesson", "new lessons")}</Badge>
          ) : null}
        </div>
        <p data-track-finished className="text-ink-muted text-label">
          {`${badge.finished} of ${plural(badge.total, "lesson", "lessons")} finished.`}
        </p>
      </div>
      {block.parts.length > 0 ? (
        <ul className="flex flex-col gap-4">
          {block.parts.map((part) => (
            <PartRowView key={part.chapter} part={part} />
          ))}
        </ul>
      ) : null}
    </li>
  );
}
