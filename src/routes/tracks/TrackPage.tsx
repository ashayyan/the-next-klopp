// Track `/tracks/:trackId` (05-UI-SPEC "Track"): the parts of one track. A part with a lesson in
// this build is a link row, any other part is a plain row with the "Coming next" badge. A track
// with no lesson shows the coming-next panel instead of the list (no primary button), and an
// unknown id shows the not-found layout. The `:trackId` param is only compared with the curriculum
// ids and echoed as text (threat T-05-46).
// Track 0, Start here (07-16, D-36), lists its lessons and its three activities as one list in
// curriculum order instead of the parts. Its loader reads the lesson progress and the placement
// row before the first render, so the row badges appear with the rows and never shift the layout.
// Any other track with an activities file (Track 4: the Watch Gym, 08-14, D-34) lists its activity rows
// under its parts, or under the coming-next panel while it has no lesson.
// Activities never change the Track 0 badge (it counts shipped lessons only) and never gate a lesson.
import { useRef } from "react";
import { type LoaderFunctionArgs, useLoaderData, useParams } from "react-router";
import {
  activityLine,
  chapterLessonCount,
  findTrack,
  TRACK_ZERO,
  track0Rows,
  trackConceptCount,
  trackLessonCount,
} from "../../content/browse.ts";
import type { CurriculumTrack, TrackActivity } from "../../content/lessons.ts";
import { activities, curriculum, lessons } from "../../content/lessons.ts";
import { plural } from "../../content/plural.ts";
import {
  emptyListProgress,
  type ListProgress,
  readListProgress,
} from "../../progress/listProgress.ts";
import { Badge } from "../../ui/lesson/Badge.tsx";
import { AppBar } from "../../ui/shell/AppBar.tsx";
import { Breadcrumb } from "../../ui/shell/Breadcrumb.tsx";
import { ListRow, RowList } from "../../ui/shell/ListRow.tsx";
import { ShellFooter } from "../../ui/shell/ShellFooter.tsx";
import { StatusPanel } from "../../ui/shell/StatusPanel.tsx";
import { usePageTitle } from "../../ui/shell/usePageTitle.ts";
import { LessonRow } from "./LessonRow.tsx";
import { NotFoundLayout, SHELL_H1, SHELL_MAIN } from "./layout.tsx";

/** What the placement row shows on the Track 0 page. */
export type PlacementBadge = "none" | "in-progress" | "finished";

export interface TrackData {
  progress: ListProgress;
  placement: PlacementBadge;
}

const nothingRead = (): TrackData => ({ progress: emptyListProgress(), placement: "none" });

/**
 * Reads what only Track 0 shows: the lesson progress for its lesson rows and the placement row for
 * the placement activity's badge. Any other track reads nothing. The placement code is imported
 * here, lazily, so it stays out of every other chunk. Never throws: an unreadable store reads as
 * "nothing started".
 */
export async function loader({ params }: LoaderFunctionArgs): Promise<TrackData> {
  if (params.trackId !== TRACK_ZERO) return nothingRead();
  try {
    const [progress, placement] = await Promise.all([
      readListProgress(),
      (async (): Promise<PlacementBadge> => {
        const [{ readPlacement }, { placementOverall }] = await Promise.all([
          import("../../placement/store.ts"),
          import("../../placement/state.ts"),
        ]);
        return placementOverall(await readPlacement());
      })(),
    ]);
    return { progress, placement };
  } catch {
    return nothingRead();
  }
}

export default function TrackPage() {
  const data = useLoaderData() as TrackData;
  return <TrackPageView progress={data.progress} placement={data.placement} />;
}

export function TrackPageView({
  progress = emptyListProgress(),
  placement = "none",
}: {
  progress?: ListProgress;
  placement?: PlacementBadge;
}) {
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
  return <TrackView track={track} data={{ progress, placement }} />;
}

function PlacementStatus({ placement }: { placement: PlacementBadge }) {
  if (placement === "finished") return <Badge kind="done">Finished</Badge>;
  if (placement === "in-progress") return <Badge kind="neutral">In progress</Badge>;
  return null;
}

function TrackZeroRows({ data }: { data: TrackData }) {
  const rows = track0Rows(lessons, activities.entries, activities.conceptOrder);
  return (
    <RowList label="Lessons and activities">
      {rows.map((row) =>
        row.kind === "lesson" ? (
          <LessonRow key={`lesson-${row.lesson.id}`} lesson={row.lesson} progress={data.progress} />
        ) : (
          <ListRow
            key={`activity-${row.activity.id}`}
            to={row.activity.route}
            title={row.activity.title}
            meta={activityLine(row.activity)}
            badges={
              row.activity.id === "placement" ? (
                <PlacementStatus placement={data.placement} />
              ) : null
            }
          />
        ),
      )}
    </RowList>
  );
}

/** The rows of the activities a track other than Track 0 lists (an empty list for a track with none). */
function ActivityRows({ items }: { items: readonly TrackActivity[] }) {
  return items.map((activity) => (
    <ListRow
      key={`activity-${activity.id}`}
      to={activity.route}
      title={activity.title}
      meta={activityLine(activity)}
    />
  ));
}

function TrackView({ track, data }: { track: CurriculumTrack; data: TrackData }) {
  const heading = useRef<HTMLHeadingElement>(null);
  usePageTitle(track.title, { heading });
  const ready = trackLessonCount(lessons, track.id);
  const extra = track.id === TRACK_ZERO ? [] : (activities.byTrack[track.id] ?? []);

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
            ) : null}
            {ready === 0 && extra.length > 0 ? (
              <div className="mt-6">
                <RowList label="Activities">
                  <ActivityRows items={extra} />
                </RowList>
              </div>
            ) : null}
            {ready === 0 ? null : track.id === TRACK_ZERO ? (
              <TrackZeroRows data={data} />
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
                <ActivityRows items={extra} />
              </RowList>
            )}
          </div>
        </div>
      </main>
      <ShellFooter />
    </>
  );
}
