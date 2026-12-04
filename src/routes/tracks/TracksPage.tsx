// Tracks `/tracks` (05-UI-SPEC "Tracks"): the curriculum in two honest groups instead of 29
// identical badges. "Ready to study" holds the tracks with at least one lesson in this build, as
// one-link rows ("Track {n}. {k} lessons ready. {f} finished." and the done Badge "Track finished" when
// earned, 06-17); "Coming next" holds the rest as plain muted text, never a link, so no row leads
// to an empty page. The fixtures build adds a "Test fixtures" group of lesson rows. A list, not a
// card grid (DESIGN.md section 1), at most 720 px wide.
// Phase 12 (UI-02): above the lists, the map of every track (SectionMap): seven floors, one per part
// of the brief, a room per track and a square per micro-lesson, from the learner's real progress.
// The map replaces the "Coming next" list: a track with no lesson yet is a room with no link. The
// "Ready to study" rows stay as the words beside the drawing (STYLE.md §1 step 8).
import { useRef } from "react";
import { useLoaderData } from "react-router";
import {
  chapterLessons,
  fixtureLessons,
  studyLessons,
  trackLessonCount,
} from "../../content/browse.ts";
import { nextLesson } from "../../content/homeAction.ts";
import { curriculum, lessons, order } from "../../content/lessons.ts";
import { plural } from "../../content/plural.ts";
import { devBadgeFor } from "../../content/runtime/badges.ts";
import {
  emptyListProgress,
  finishedSet,
  type ListProgress,
  readListProgress,
} from "../../progress/listProgress.ts";
import { trackBadges } from "../../progress/mastery.ts";
import { Badge } from "../../ui/lesson/Badge.tsx";
import { AppBar } from "../../ui/shell/AppBar.tsx";
import { ListRow, RowList } from "../../ui/shell/ListRow.tsx";
import { ShellFooter } from "../../ui/shell/ShellFooter.tsx";
import { usePageTitle } from "../../ui/shell/usePageTitle.ts";
import { FLOORS } from "../home/building.generated.ts";
import { buildingState } from "../home/building.ts";
import { SHELL_H1, SHELL_MAIN } from "./layout.tsx";
import { lessonRowExtras } from "./rowProgress.tsx";
import { SectionMap } from "./SectionMap.tsx";

const H2 =
  "mb-2 font-display text-heading [font-stretch:var(--font-display-stretch)] focus:outline-none";

/** Reads the lesson checkpoints, the cards and the stored badges before the first render. Never throws. */
export async function loader(): Promise<ListProgress> {
  return readListProgress();
}

export default function TracksPage() {
  return <TracksPageView progress={useLoaderData() as ListProgress} />;
}

export function TracksPageView({ progress = emptyListProgress() }: { progress?: ListProgress }) {
  const heading = useRef<HTMLHeadingElement>(null);
  usePageTitle("Tracks", { heading });

  const withCount = curriculum.tracks.map((track) => ({
    track,
    ready: trackLessonCount(lessons, track.id),
  }));
  const readyTracks = withCount.filter((row) => row.ready > 0);
  const fixtures = fixtureLessons(lessons);
  // "Track finished" is an earned fact (D-32): stored, or every lesson of the track finished now.
  const finished = finishedSet(progress);
  const badges = trackBadges(
    readyTracks.map(({ track }) => ({
      id: track.id,
      lessonIds: track.parts.flatMap((part) =>
        chapterLessons(lessons, order, track.id, part.chapter).map((lesson) => lesson.id),
      ),
    })),
    finished,
    progress.badges,
    new Date(0),
  );

  const next = nextLesson({ lessons: studyLessons(lessons), order }, finished)?.lesson.id ?? null;
  const building = buildingState({
    floors: FLOORS,
    finished,
    built: new Set(studyLessons(lessons).map((lesson) => lesson.id)),
    nextLessonId: next,
  });
  const nextIndex =
    next === null
      ? -1
      : (FLOORS.flatMap((f) => f.tracks)
          .find((t) => t.slugs.includes(next))
          ?.slugs.indexOf(next) ?? -1);

  return (
    <>
      <AppBar current="tracks" />
      <main id="content" tabIndex={-1} className={SHELL_MAIN}>
        <h1 ref={heading} tabIndex={-1} className={SHELL_H1}>
          Tracks
        </h1>
        <p className="mt-2 max-w-180 text-ink-muted text-label">
          {`${plural(curriculum.tracks.length, "track", "tracks")}, from the laws of the game to running a club. Lessons ship one chapter at a time.`}
        </p>
        <SectionMap state={building} nextLessonIndex={nextIndex} />
        <div className="max-w-180">
          {readyTracks.length === 0 ? (
            <p className="mt-4 text-body">
              No track has a lesson in this build yet. Track 0, Start here, ships first.
            </p>
          ) : null}
          {readyTracks.length > 0 ? (
            <section className="mt-8">
              <h2 className={H2}>Ready to study</h2>
              <RowList>
                {readyTracks.map(({ track, ready }, i) => {
                  const badge = badges[i];
                  return (
                    <ListRow
                      key={track.id}
                      to={`/tracks/${track.id}`}
                      title={track.title}
                      meta={`Track ${track.number}. ${plural(ready, "lesson", "lessons")} ready. ${badge?.finished ?? 0} finished.`}
                      badges={badge?.earned ? <Badge kind="done">Track finished</Badge> : null}
                    />
                  );
                })}
              </RowList>
            </section>
          ) : null}
          {fixtures.length > 0 ? (
            <section className="mt-8">
              <h2 className={H2}>Test fixtures</h2>
              <RowList>
                {fixtures.map((lesson) => {
                  const badge = devBadgeFor(lesson.status, {
                    dev: import.meta.env.DEV,
                    fixture: lesson.fixture,
                  });
                  const extras = lessonRowExtras(lesson, progress);
                  return (
                    <ListRow
                      key={lesson.id}
                      to={`/learn/${lesson.id}`}
                      title={lesson.title}
                      meta={`About ${lesson.durationMin} min`}
                      badges={
                        badge || extras.badges ? (
                          <>
                            {badge ? <Badge kind="neutral">{badge}</Badge> : null}
                            {extras.badges}
                          </>
                        ) : null
                      }
                      trailing={extras.trailing}
                    />
                  );
                })}
              </RowList>
            </section>
          ) : null}
        </div>
      </main>
      <ShellFooter />
    </>
  );
}
