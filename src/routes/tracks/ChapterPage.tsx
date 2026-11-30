// Chapter `/tracks/:trackId/:chapterId` (05-UI-SPEC "Chapter"): the lessons of one part in study
// order, each one link to the lesson. "New" marks a lesson in a What's new entry from the last 14
// days of the build date; the dev server also shows the status badge. A started lesson adds the
// Finished or In progress badge and, with review cards, the compact ring (06-17). A part with no lesson shows
// the coming-next panel, and an unknown track or part shows the not-found layout. The params are
// only compared with the curriculum ids and echoed as text (threat T-05-46). A track with a chapters
// file (08-10, D-02) lists the part as chapter sections from a lazy chapters module; a track without
// one lists its lessons as before.
import { useRef } from "react";
import { useLoaderData, useParams } from "react-router";
import { chapterLessons, findPart, findTrack, partHasMoreToCome } from "../../content/browse.ts";
import { type ChapterEntry, type ChaptersLoad, loadChapters } from "../../content/chapters.ts";
import type { CurriculumPart, CurriculumTrack, LessonSummary } from "../../content/lessons.ts";
import { curriculum, lessons, order } from "../../content/lessons.ts";
import { plural } from "../../content/plural.ts";
import { type ChapterEndsDone, readChapterEnds } from "../../progress/chapterEnds.ts";
import {
  emptyListProgress,
  type ListProgress,
  readListProgress,
} from "../../progress/listProgress.ts";
import { AppBar } from "../../ui/shell/AppBar.tsx";
import { Breadcrumb } from "../../ui/shell/Breadcrumb.tsx";
import { RowList } from "../../ui/shell/ListRow.tsx";
import { ShellFooter } from "../../ui/shell/ShellFooter.tsx";
import { StatusPanel } from "../../ui/shell/StatusPanel.tsx";
import { usePageTitle } from "../../ui/shell/usePageTitle.ts";
import { ChapterSection } from "./ChapterSection.tsx";
import { LessonRow } from "./LessonRow.tsx";
import { NotFoundLayout, SHELL_H1, SHELL_MAIN } from "./layout.tsx";

/**
 * What the route loader reads: the lesson progress, the track's chapters (null: it has none) and the
 * wrap-ups the learner finished (08-22).
 */
export interface ChapterPageData {
  progress: ListProgress;
  chapters: ChaptersLoad | null;
  ends: ChapterEndsDone;
}

/** Reads the lesson checkpoints, the cards and the track's chapters before the first render. Never throws. */
export async function loader({
  params,
}: {
  params: { trackId?: string };
}): Promise<ChapterPageData> {
  const [progress, chapters, ends] = await Promise.all([
    readListProgress(),
    loadChapters(params.trackId),
    readChapterEnds(),
  ]);
  return { progress, chapters, ends };
}

export default function ChapterPage() {
  const data = useLoaderData() as ChapterPageData;
  return <ChapterPageView progress={data.progress} chapters={data.chapters} ends={data.ends} />;
}

export function ChapterPageView({
  progress = emptyListProgress(),
  chapters = null,
  ends = {},
}: {
  progress?: ListProgress;
  chapters?: ChaptersLoad | null;
  ends?: ChapterEndsDone;
}) {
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
  return (
    <ChapterView track={track} part={part} progress={progress} chapters={chapters} ends={ends} />
  );
}

function ChapterView({
  track,
  part,
  progress,
  chapters,
  ends,
}: {
  track: CurriculumTrack;
  part: CurriculumPart;
  progress: ListProgress;
  chapters: ChaptersLoad | null;
  ends: ChapterEndsDone;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  const title = `${track.title}, part ${part.letter}`;
  usePageTitle(title, { heading });
  const rows = chapterLessons(lessons, order, track.id, part.chapter);
  const minutes = rows.reduce((sum, lesson) => sum + lesson.durationMin, 0);
  // The fixtures build's fixture chapter lists fixture lessons, which no other list counts (08-22).
  const fixtureRows = lessons.filter(
    (lesson) => lesson.fixture && lesson.track === track.id && lesson.chapter === part.chapter,
  );
  const grouped =
    chapters?.kind === "loaded"
      ? groupByChapter(chapters.chapters.chapters, rows, fixtureRows)
      : null;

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
          {chapters?.kind === "failed" ? (
            <div className="mt-8">
              <StatusPanel
                heading="The chapter list didn’t load"
                body="Reload the page. If it happens again, run npm run validate and read its message."
                links={[{ label: `Back to ${track.title}`, to: `/tracks/${track.id}` }]}
              />
            </div>
          ) : grouped && (grouped.sections.length > 0 || grouped.rest.length > 0) ? (
            <>
              {rows.length > 0 ? (
                <p className="mt-2 text-ink-muted text-label">
                  {`${plural(rows.length, "lesson", "lessons")}. About ${minutes} min in total.`}
                </p>
              ) : null}
              <div className="mt-8">
                {grouped.sections.map(({ chapter, rows: chapterRows }, i) => (
                  <ChapterSection
                    key={chapter.id}
                    chapter={chapter}
                    rows={chapterRows}
                    progress={progress}
                    first={i === 0}
                    wrap={
                      chapter.end
                        ? {
                            href: `/tracks/${track.id}/${part.chapter}/chapters/${chapter.id}/wrap`,
                            done: ends[chapter.id] !== undefined,
                          }
                        : undefined
                    }
                  />
                ))}
                {grouped.rest.length > 0 ? (
                  <div
                    className={
                      grouped.sections.length > 0 ? "mt-8 border-t border-control-border pt-8" : ""
                    }
                  >
                    <RowList label="More lessons">
                      {grouped.rest.map((lesson) => (
                        <LessonRow key={lesson.id} lesson={lesson} progress={progress} />
                      ))}
                    </RowList>
                  </div>
                ) : null}
                {partHasMoreToCome(part, rows) ? (
                  <p className="mt-4 text-ink-muted text-label">
                    More lessons in this part are coming next.
                  </p>
                ) : null}
              </div>
            </>
          ) : rows.length > 0 ? (
            <>
              <p className="mt-2 text-ink-muted text-label">
                {`${plural(rows.length, "lesson", "lessons")}. About ${minutes} min in total.`}
              </p>
              <div className="mt-8">
                <RowList label="Lessons">
                  {rows.map((lesson) => (
                    <LessonRow key={lesson.id} lesson={lesson} progress={progress} />
                  ))}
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
      <ShellFooter />
    </>
  );
}

/** A chapter and its lessons that sit in this part. */
interface ChapterGroup {
  chapter: ChapterEntry;
  rows: LessonSummary[];
}

/**
 * The part's lessons as chapter sections (D-02, D-04): each chapter lists its lessons of this part in
 * chapters.json order; a chapter with none of them is left out unless it is the "Coming next"
 * placeholder (no lessons at all). Lessons of the part that sit in no chapter come after, as `rest`.
 * `fixtureRows` are fixture lessons a fixture chapter lists (fixtures build only); they never join `rest`.
 */
export function groupByChapter(
  chapters: readonly ChapterEntry[],
  rows: readonly LessonSummary[],
  fixtureRows: readonly LessonSummary[] = [],
): { sections: ChapterGroup[]; rest: LessonSummary[] } {
  const byId = new Map([...fixtureRows, ...rows].map((lesson) => [lesson.id, lesson]));
  const placed = new Set<string>();
  const sections: ChapterGroup[] = [];
  for (const chapter of chapters) {
    const own = chapter.lessons.flatMap((id) => {
      const lesson = byId.get(id);
      return lesson ? [lesson] : [];
    });
    for (const lesson of own) placed.add(lesson.id);
    if (own.length > 0 || chapter.lessons.length === 0) sections.push({ chapter, rows: own });
  }
  return { sections, rest: rows.filter((lesson) => !placed.has(lesson.id)) };
}
