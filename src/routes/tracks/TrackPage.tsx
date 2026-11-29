// Track `/tracks/:trackId` (05-UI-SPEC "Track"): the parts of one track. A part with a lesson in
// this build is a link row, any other part is a plain row with the "Coming next" badge. A track
// with no lesson shows the coming-next panel instead of the list (no primary button), and an
// unknown id shows the not-found layout. The `:trackId` param is only compared with the curriculum
// ids and echoed as text (threat T-05-46).
import { useRef } from "react";
import { useParams } from "react-router";
import {
  chapterLessonCount,
  findTrack,
  trackConceptCount,
  trackLessonCount,
} from "../../content/browse.ts";
import type { CurriculumTrack } from "../../content/lessons.ts";
import { curriculum, lessons } from "../../content/lessons.ts";
import { plural } from "../../content/plural.ts";
import { Badge } from "../../ui/lesson/Badge.tsx";
import { AppBar } from "../../ui/shell/AppBar.tsx";
import { Breadcrumb } from "../../ui/shell/Breadcrumb.tsx";
import { ListRow, RowList } from "../../ui/shell/ListRow.tsx";
import { StatusPanel } from "../../ui/shell/StatusPanel.tsx";
import { usePageTitle } from "../../ui/shell/usePageTitle.ts";
import { NotFoundLayout, SHELL_H1, SHELL_MAIN } from "./layout.tsx";

export default function TrackPage() {
  const { trackId } = useParams();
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
  return <TrackView track={track} />;
}

function TrackView({ track }: { track: CurriculumTrack }) {
  const heading = useRef<HTMLHeadingElement>(null);
  usePageTitle(track.title, { heading });
  const ready = trackLessonCount(lessons, track.id);

  return (
    <>
      <AppBar current="tracks" />
      <main id="content" tabIndex={-1} className={SHELL_MAIN}>
        <div className="max-w-180">
          <Breadcrumb
            className="mb-4"
            items={[{ label: "Tracks", href: "/tracks" }, { label: track.title }]}
          />
          <h1 ref={heading} tabIndex={-1} className={SHELL_H1}>
            {track.title}
          </h1>
          <p className="mt-2 text-ink-muted text-label">
            {`Track ${track.number}. ${plural(trackConceptCount(track), "concept", "concepts")} in ${plural(track.parts.length, "part", "parts")}.`}
          </p>
          <div className="mt-8">
            {ready === 0 ? (
              <StatusPanel
                heading="This track is coming next"
                body={
                  "Its lessons are still being built. Lessons ship one chapter at a time, so check What’s new for each one."
                }
                links={[
                  { label: "Browse the tracks", to: "/tracks" },
                  { label: "What’s new", to: "/whats-new" },
                ]}
              />
            ) : (
              <RowList label="Parts">
                {track.parts.map((part) => {
                  const k = chapterLessonCount(lessons, track.id, part.chapter);
                  return k > 0 ? (
                    <ListRow
                      key={part.chapter}
                      to={`/tracks/${track.id}/${part.chapter}`}
                      title={`Part ${part.letter}`}
                      meta={`${plural(k, "lesson", "lessons")} ready`}
                    />
                  ) : (
                    <ListRow
                      key={part.chapter}
                      title={`Part ${part.letter}`}
                      muted
                      badges={<Badge kind="neutral">Coming next</Badge>}
                    />
                  );
                })}
              </RowList>
            )}
          </div>
        </div>
      </main>
    </>
  );
}
