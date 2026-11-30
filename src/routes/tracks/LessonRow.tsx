// One lesson row of a browse list (05-UI-SPEC "Chapter", 06-17): a link to the lesson with "About
// {n} min", the ink "New" badge for a lesson in a What's new entry from the last 14 days, the dev
// status badge, and for a started lesson the Finished or In progress badge with the compact ring.
// Shared by the chapter page and the Track 0 page, so both list a lesson the same way.
import { isNewLesson } from "../../content/browse.ts";
import type { LessonSummary } from "../../content/lessons.ts";
import { buildDate, whatsNew } from "../../content/lessons.ts";
import { devBadgeFor } from "../../content/runtime/badges.ts";
import type { ListProgress } from "../../progress/listProgress.ts";
import { Badge } from "../../ui/lesson/Badge.tsx";
import { ListRow } from "../../ui/shell/ListRow.tsx";
import { lessonRowExtras } from "./rowProgress.tsx";

export function LessonRow({ lesson, progress }: { lesson: LessonSummary; progress: ListProgress }) {
  const status = devBadgeFor(lesson.status, {
    dev: import.meta.env.DEV,
    fixture: lesson.fixture,
  });
  const fresh = isNewLesson(lesson.id, whatsNew, buildDate);
  const extras = lessonRowExtras(lesson, progress);
  return (
    <ListRow
      to={`/learn/${lesson.id}`}
      title={lesson.title}
      meta={`About ${lesson.durationMin} min`}
      badges={
        fresh || status || extras.badges ? (
          <>
            {fresh ? <Badge kind="new">New</Badge> : null}
            {status ? <Badge kind="neutral">{status}</Badge> : null}
            {extras.badges}
          </>
        ) : null
      }
      trailing={extras.trailing}
    />
  );
}
