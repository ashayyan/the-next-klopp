// Tracks `/tracks` (05-UI-SPEC "Tracks"): the curriculum in two honest groups instead of 29
// identical badges. "Ready to study" holds the tracks with at least one lesson in this build, as
// one-link rows; "Coming next" holds the rest as plain muted text, never a link, so no row leads
// to an empty page. The fixtures build adds a "Test fixtures" group of lesson rows. A list, not a
// card grid (DESIGN.md section 1), at most 720 px wide.
import { useRef } from "react";
import { fixtureLessons, trackLessonCount } from "../../content/browse.ts";
import { curriculum, lessons } from "../../content/lessons.ts";
import { plural } from "../../content/plural.ts";
import { devBadgeFor } from "../../content/runtime/badges.ts";
import { Badge } from "../../ui/lesson/Badge.tsx";
import { AppBar } from "../../ui/shell/AppBar.tsx";
import { ListRow, RowList } from "../../ui/shell/ListRow.tsx";
import { usePageTitle } from "../../ui/shell/usePageTitle.ts";

export const SHELL_MAIN =
  "mx-auto w-full max-w-360 px-4 pt-8 pb-12 outline-none md:px-6 lg:pt-12 lg:pb-16 xl:px-8";
export const SHELL_H1 =
  "text-display font-display [font-stretch:var(--font-display-stretch)] focus:outline-none";
const H2 =
  "mb-2 font-display text-heading [font-stretch:var(--font-display-stretch)] focus:outline-none";

export default function TracksPage() {
  const heading = useRef<HTMLHeadingElement>(null);
  usePageTitle("Tracks", { heading });

  const withCount = curriculum.tracks.map((track) => ({
    track,
    ready: trackLessonCount(lessons, track.id),
  }));
  const readyTracks = withCount.filter((row) => row.ready > 0);
  const comingTracks = withCount.filter((row) => row.ready === 0);
  const fixtures = fixtureLessons(lessons);

  return (
    <>
      <AppBar current="tracks" />
      <main id="content" tabIndex={-1} className={SHELL_MAIN}>
        <div className="max-w-180">
          <h1 ref={heading} tabIndex={-1} className={SHELL_H1}>
            Tracks
          </h1>
          <p className="mt-2 text-ink-muted text-label">
            {`${plural(curriculum.tracks.length, "track", "tracks")}, from the laws of the game to running a club. Lessons ship one chapter at a time.`}
          </p>
          {readyTracks.length === 0 ? (
            <p className="mt-4 text-body">
              No track has a lesson in this build yet. Track 0, Start here, ships first.
            </p>
          ) : null}
          {readyTracks.length > 0 ? (
            <section className="mt-8">
              <h2 className={H2}>Ready to study</h2>
              <RowList>
                {readyTracks.map(({ track, ready }) => (
                  <ListRow
                    key={track.id}
                    to={`/tracks/${track.id}`}
                    title={track.title}
                    meta={`Track ${track.number}. ${plural(ready, "lesson", "lessons")} ready.`}
                  />
                ))}
              </RowList>
            </section>
          ) : null}
          {comingTracks.length > 0 ? (
            <section className="mt-8">
              <h2 className={H2}>Coming next</h2>
              <RowList>
                {comingTracks.map(({ track }) => (
                  <ListRow
                    key={track.id}
                    title={track.title}
                    meta={`Track ${track.number}`}
                    muted
                  />
                ))}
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
                  return (
                    <ListRow
                      key={lesson.id}
                      to={`/learn/${lesson.id}`}
                      title={lesson.title}
                      meta={`About ${lesson.durationMin} min`}
                      badges={badge ? <Badge kind="neutral">{badge}</Badge> : null}
                    />
                  );
                })}
              </RowList>
            </section>
          ) : null}
        </div>
      </main>
    </>
  );
}
