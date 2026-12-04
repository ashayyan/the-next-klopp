// The list row of the browse pages (05-UI-SPEC "Tracks", "Track", "Chapter"): a title line and a
// muted meta line with optional badges. With `to` the whole row is one link (min 44 px, 8 px
// vertical padding, panel background on hover, focus ring on the row); without `to` it is plain
// text, not focusable and not a link. Rows sit in a `RowList` (an `<ol>`) with a 1 px
// `--control-border` rule between them: no card, no box, never the accent. Each row keeps 4 px
// above and below its target, so two link targets sit 9 px apart (05-UI-SPEC "Touch targets": at
// least 8 px from the next, the review tap-size check).
import { type ReactNode, useId } from "react";
import { useNavigate } from "react-router";
import { inAppClick } from "./Breadcrumb.tsx";

export interface ListRowProps {
  /** An in-app path. Absent: a plain row that is not focusable. */
  to?: string;
  title: string;
  /** The muted line under the title ("Track 1. 2 lessons ready."). */
  meta?: string;
  /** Badges after the meta text, 8 px apart. */
  badges?: ReactNode;
  /** Something at the row end, after the text (a compact progress ring); the text block shrinks and wraps beside it. */
  trailing?: ReactNode;
  /** Muted ink for the title: the "coming next" look of a plain row. */
  muted?: boolean;
  /** Words only a screen reader hears, as the row link's accessible description (a link row only). */
  description?: string;
}

/** The `<ol>` the rows sit in, with the rule between rows. */
export function RowList({ children, label }: { children: ReactNode; label?: string }) {
  return (
    <ol
      aria-label={label}
      className="m-0 list-none divide-y divide-control-border p-0"
      data-row-list
    >
      {children}
    </ol>
  );
}

export function ListRow({
  to,
  title,
  meta,
  badges,
  trailing,
  muted = false,
  description,
}: ListRowProps) {
  const navigate = useNavigate();
  const descriptionId = useId();
  const titleClass = to
    ? "font-semibold text-body text-ink"
    : `text-body ${muted ? "text-ink-muted" : "text-ink"}`;
  const text = (
    <>
      <span className={`block break-words ${titleClass}`}>{title}</span>
      {meta || badges ? (
        <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-ink-muted text-label">
          {meta ? <span>{meta}</span> : null}
          {badges}
        </span>
      ) : null}
    </>
  );
  const lines = trailing ? (
    <span className="flex items-center gap-3">
      <span className="block min-w-0 flex-1">{text}</span>
      <span className="shrink-0">{trailing}</span>
    </span>
  ) : (
    text
  );
  return (
    <li data-list-row={to ? "link" : "plain"} className="py-1">
      {to ? (
        <a
          href={to}
          onClick={inAppClick(navigate, to)}
          aria-describedby={description ? descriptionId : undefined}
          className="block min-h-11 py-2 text-ink no-underline outline-offset-2 hov:bg-surface-panel fv:outline-2 fv:outline-focus-ring"
        >
          {lines}
        </a>
      ) : (
        <div className="min-h-11 py-2">{lines}</div>
      )}
      {to && description ? (
        <span id={descriptionId} className="sr-only">
          {description}
        </span>
      ) : null}
    </li>
  );
}
