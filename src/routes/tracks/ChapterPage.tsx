// Chapter `/tracks/:trackId/:chapterId` (05-UI-SPEC "Chapter"): the lessons of one part in study
// order, each one link to the lesson. "New" marks a lesson in a What's new entry from the last 14
// days of the build date; the dev server also shows the status badge. A started lesson adds the
// Finished or In progress badge and, with review cards, the compact ring (06-17). A part with no lesson shows
// the coming-next panel, and an unknown track or part shows the not-found layout. The params are
// only compared with the curriculum ids and echoed as text (threat T-05-46).
import { useRef } from "react";
import { useLoaderData, useParams } from "react-router";
import {
  chapterLessons,
  findPart,
  findTrack,
  isNewLesson,
  partHasMoreToCome,
} from "../../content/browse.ts";
import type { CurriculumPart, CurriculumTrack } from "../../content/lessons.ts";
import { buildDate, curriculum, lessons, order, whatsNew } from "../../content/lessons.ts";
import { plural } from "../../content/plural.ts";
import { devBadgeFor } from "../../content/runtime/badges.ts";
import {
  emptyListProgress,
  type ListProgress,
  readListProgress,
} from "../../progress/listProgress.ts";
import { Badge } from "../../ui/lesson/Badge.tsx";
import { AppBar } from "../../ui/shell/AppBar.tsx";
import { Breadcrumb } from "../../ui/shell/Breadcrumb.tsx";
import { ListRow, RowList } from "../../ui/shell/ListRow.tsx";
import { StatusPanel } from "../../ui/shell/StatusPanel.tsx";
import { usePageTitle } from "../../ui/shell/usePageTitle.ts";
import { NotFoundLayout, SHELL_H1, SHELL_MAIN } from "./layout.tsx";
import { lessonRowExtras } from "./rowProgress.tsx";

/** Reads the lesson checkpoints and cards before the first render. Never throws. */
export async function loader(): Promise<ListProgress> {
  return readListProgress();
}

export default function ChapterPage() {
  return <ChapterPageView progress={useLoaderData() as ListProgress} />;
}

export function ChapterPageView({ progress = emptyListProgress() }: { progress?: ListProgress }) {
  const { trackId, chapterId } = useParams();
  const track = findTrack(curriculum.tracks, trackId);
  if (!track) {
    return (
      <NotFoundLayout
        pageTitle="Track not found"
        heading={`No track called “${trackId ?? ""}”`}
        body="This build has no track with that id. Pick one from the tracks list."
        primary={{ label: "Browse the tracks", to: "/tracks" }}
      />
    );
  }
  const part = findPart(track, chapterId);
  if (!part) {
    return (
      <NotFoundLayout
        pageTitle="Part not found"
        heading={`No part called “${chapterId ?? ""}” in ${track.title}`}
        body="This track has no part with that id. Pick one from the track page."
        primary={{ label: `Back to ${track.title}`, to: `/tracks/${track.id}` }}
      />
    );
  }
  return <ChapterView track={track} part={part} progress={progress} />;
}

function ChapterView({
  track,
  part,
  progress,
}: {
  track: CurriculumTrack;
  part: CurriculumPart;
  progress: ListProgress;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  const title = `${track.title}, part ${part.letter}`;
  usePageTitle(title, { heading });
  const rows = chapterLessons(lessons, order, track.id, part.chapter);
  const minutes = rows.reduce((sum, lesson) => sum + lesson.durationMin, 0);

  return (
    <>
      <AppBar current="tracks" />
      <main id="content" tabIndex={-1} className={SHELL_MAIN}>
        <div className="max-w-180">
          <Breadcrumb
            className="mb-4"
            items={[
              { label: "Tracks", href: "/tracks" },
              { label: track.title, href: `/tracks/${track.id}` },
              { label: `Part ${part.letter}` },
            ]}
          />
          <h1 ref={heading} tabIndex={-1} className={SHELL_H1}>
            {title}
          </h1>
          {rows.length > 0 ? (
            <>
              <p className="mt-2 text-ink-muted text-label">
                {`${plural(rows.length, "lesson", "lessons")}. About ${minutes} min in total.`}
              </p>
              <div className="mt-8">
                <RowList label="Lessons">
                  {rows.map((lesson) => {
                    const status = devBadgeFor(lesson.status, {
                      dev: import.meta.env.DEV,
                      fixture: lesson.fixture,
                    });
                    const fresh = isNewLesson(lesson.id, whatsNew, buildDate);
                    const extras = lessonRowExtras(lesson, progress);
                    return (
                      <ListRow
                        key={lesson.id}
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
                  })}
                </RowList>
                {partHasMoreToCome(part, rows) ? (
                  <p className="mt-4 text-ink-muted text-label">
                    More lessons in this part are coming next.
                  </p>
                ) : null}
              </div>
            </>
          ) : (
            <div className="mt-8">
              <StatusPanel
                heading="This part is coming next"
                body="No lesson in this part has shipped yet."
                links={[{ label: `Back to ${track.title}`, to: `/tracks/${track.id}` }]}
              />
            </div>
          )}
        </div>
      </main>
    </>
  );
}
