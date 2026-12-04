// The wrap-up row that ends a chapter section on the part page (08-22, D-21, 08-UI-SPEC "Track 1 part
// page with chapters" item 3, E2). It has the lesson row's form: a link with the title "Wrap-up:
// {chapter title}", a muted second line and, once the wrap-up is finished, the done Badge "Finished".
// It is never locked and never counts anything: while a lesson of the chapter is unfinished it only
// hints that the wrap-up comes best after the lessons, and the link still opens.
import { Badge } from "../../ui/lesson/Badge.tsx";
import { ListRow, RowList } from "../../ui/shell/ListRow.tsx";

export const WRAP_ROW_LINE = "A clip, two sentences and a scout question. About 5 min.";
export const WRAP_BEST_AFTER = " Best after the chapter’s lessons.";

export interface WrapRowProps {
  chapterNumber: number;
  /** The chapter title; the row reads "Wrap-up: {title}". */
  chapterTitle: string;
  /** The wrap-up page of the chapter. */
  href: string;
  /** The wrap-up was finished. */
  done: boolean;
  /** Every lesson of the chapter is finished. */
  lessonsDone: boolean;
}

/** Line 2 of the row: the fixed line, plus the "Best after" hint while a lesson is unfinished. */
export function wrapRowLine(lessonsDone: boolean): string {
  return lessonsDone ? WRAP_ROW_LINE : `${WRAP_ROW_LINE}${WRAP_BEST_AFTER}`;
}

export function WrapRow({ chapterNumber, chapterTitle, href, done, lessonsDone }: WrapRowProps) {
  return (
    <div data-wrap-row="" className="mt-2 border-control-border border-t">
      <RowList label={`Wrap-up for chapter ${chapterNumber}`}>
        <ListRow
          to={href}
          title={`Wrap-up: ${chapterTitle}`}
          meta={wrapRowLine(lessonsDone)}
          badges={done ? <Badge kind="done">Finished</Badge> : null}
        />
      </RowList>
    </div>
  );
}
