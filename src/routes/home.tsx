// Home `/` (05-UI-SPEC "Home /", 06-UI-SPEC "Home /", D-50, D-38): exactly one primary action chosen
// from real progress, and nothing competing. In order: resume the unfinished lesson, today's reviews,
// the next lesson, else browse the tracks. After a gap, the first visit of a new learner day shows the
// recap instead (RecapCard): where the learner was and one easy first step, never a count of days.
// No pitch, because a pitch with nothing to teach is decoration. The route loader reads the progress
// snapshot before the first render, so the page opens on the right action with no flash of another one.
// Storage errors: no IndexedDB gives one status line (lessons still run); a database upgrade held up
// by another tab gives the one panel with "Reload page".
import { type ReactNode, useRef } from "react";
import { useLoaderData, useNavigate } from "react-router";
import { studyLessons } from "../content/browse.ts";
import {
  finishedIds,
  type HomeAction,
  homeAction,
  latestUnfinished,
  nextLesson,
} from "../content/homeAction.ts";
import { loadLessonMetas } from "../content/lessonMeta.ts";
import {
  appTour,
  conceptSummaries,
  type LessonSummary,
  lessons,
  order,
  stepHeading,
} from "../content/lessons.ts";
import { type HomeSnapshot, homeSnapshot } from "../progress/homeSnapshot.ts";
import { recap as recapOf } from "../progress/recap.ts";
import { Button } from "../ui/Button.tsx";
import { Link } from "../ui/Link.tsx";
import { AppBar } from "../ui/shell/AppBar.tsx";
import { inAppClick } from "../ui/shell/Breadcrumb.tsx";
import { ShellFooter } from "../ui/shell/ShellFooter.tsx";
import { usePageTitle } from "../ui/shell/usePageTitle.ts";
import { FLOORS } from "./home/building.generated.ts";
import { buildingState, figure } from "./home/building.ts";
import { ClubBuilding } from "./home/ClubBuilding.tsx";
import { RecapCard } from "./home/RecapCard.tsx";
import { BlockedPanel, UnavailableLine, useStoreStatus } from "./storageStatus.tsx";

const H1 =
  "break-words text-display font-display [font-stretch:var(--font-display-stretch)] focus:outline-none";
// From 1024 px the words take five of twelve columns beside the building (seven), centred on it, so
// the page reads as one drawing with its caption (STYLE.md §1, Phase 12). Narrower screens stack the
// words first, then the building redrawn as an elevation (STYLE.md §6).
const MAIN =
  "mx-auto w-full max-w-360 px-4 pt-8 pb-12 outline-none md:px-6 lg:grid lg:grid-cols-12 lg:items-center lg:gap-x-12 lg:pt-12 lg:pb-16 xl:px-8";
const COLUMN = "max-w-[65ch] lg:col-span-5";
const FIGURE = "mt-10 min-w-0 lg:col-span-7 lg:mt-0";
// The action row: the one primary and, when a short session has something to offer, the quiet
// "Short session" button 8 px after it: one row from 480 px, stacked full width below.
const ACTIONS =
  "mt-6 flex flex-col items-stretch gap-2 min-[480px]:flex-row min-[480px]:items-center";
const CTA =
  "h-auto w-full min-w-0 whitespace-normal break-words py-2 text-center min-[480px]:w-auto";
const STATUS_LINE = "mt-2 break-words text-ink-muted text-label";

/**
 * Reads what home shows before it renders, then the meta chunks of the lessons home may name (a
 * screen heading in the recap, the next lesson's summary; 08-01), so the page opens with its words.
 * Never rejects: a failed read is an empty snapshot, a meta that fails to load leaves its words out.
 */
export async function loader(): Promise<HomeSnapshot> {
  const snapshot = await homeSnapshot();
  await loadLessonMetas(homeMetaIds(snapshot));
  return snapshot;
}

/** The lessons whose words home may show: the last unit's lesson, the one to resume, the next one. */
export function homeMetaIds(snapshot: Pick<HomeSnapshot, "lastUnit" | "progress">): string[] {
  const ids = [
    snapshot.lastUnit?.lessonId,
    latestUnfinished(lessons, snapshot.progress)?.lesson.id,
    nextLesson({ lessons, order }, finishedIds(snapshot.progress))?.lesson.id,
  ];
  return [...new Set(ids.filter((id): id is string => id !== undefined))];
}

export interface HomeViewProps {
  snapshot: HomeSnapshot;
}

/** "Start here: how this app works" for a Track 0 lesson (D-14), "Start: {title}" for any other. */
function nextLabel(lesson: LessonSummary): string {
  return lesson.track === "t00-start-here"
    ? `Start here: ${lesson.title.charAt(0).toLowerCase()}${lesson.title.slice(1)}`
    : `Start: ${lesson.title}`;
}

/** The one primary of a case: its label and where it goes. */
function primaryOf(action: HomeAction<LessonSummary>): { label: string; to: string } {
  switch (action.kind) {
    case "resume":
      return { label: `Resume: ${action.lesson.title}`, to: `/learn/${action.lesson.id}` };
    case "reviews":
      return { label: "Start today’s reviews", to: "/review" };
    case "placement":
      return { label: "Start part 1: The game", to: "/start/placement/the-game" };
    case "next":
      return { label: nextLabel(action.lesson), to: `/learn/${action.lesson.id}` };
    default:
      return { label: "Browse the tracks", to: "/tracks" };
  }
}

interface PlainCase {
  heading: string;
  context: string | null;
  body: string | null;
}

/** The words of the plain case: heading, context line and body, by case (06-UI-SPEC "Home /"). */
function plainCase(action: HomeAction<LessonSummary>): PlainCase {
  switch (action.kind) {
    case "resume":
      return {
        heading: action.lesson.title,
        context: `${action.railLabel}, screen ${action.stepIndex + 1} of ${action.total}. About ${action.minutesLeft} min left.`,
        body: null,
      };
    case "reviews":
      return {
        heading: "Today’s reviews",
        context: `${action.n} ${action.n === 1 ? "card" : "cards"}, about ${action.minutes} min. One card at a time.`,
        body: null,
      };
    case "placement":
      return {
        heading: "Find your starting point",
        context: "4 short parts, about 3 min each. No score.",
        body: null,
      };
    case "next":
      return {
        heading: action.lesson.title,
        context: `Next in the study order. ${action.trackTitle}, part ${action.partLetter}. About ${action.minutes} min.`,
        body: action.summary || null,
      };
    case "all-done":
      return {
        heading: "Nothing due today",
        context: null,
        body: "Every lesson in this build is finished and no card is due. New lessons appear in What’s new.",
      };
    case "browse":
      return {
        heading: "Choose your next lesson",
        context: null,
        body: "The tracks page shows every lesson and where it sits.",
      };
    default:
      return {
        heading: "The first lesson is on its way",
        context: null,
        body: "Track 0, Start here, ships first. The tracks page shows what is coming next.",
      };
  }
}

/** The cases whose primary already is "Browse the tracks", so the quiet link would repeat it. */
const PRIMARY_IS_BROWSE: ReadonlySet<HomeAction["kind"]> = new Set(["all-done", "browse", "empty"]);

export function HomeView({ snapshot }: HomeViewProps) {
  const navigate = useNavigate();
  const heading = useRef<HTMLHeadingElement>(null);
  usePageTitle(null, { heading });
  const status = useStoreStatus(snapshot.status);
  const action = homeAction({
    lessons,
    order,
    conceptSummaries,
    progress: snapshot.progress,
    due: snapshot.due,
    tourId: appTour?.id ?? null,
    placementStarted: snapshot.placementStarted,
  });
  const recap = recapOf({
    today: snapshot.today,
    lastStudyDay: snapshot.lastStudyDay,
    lastUnit: snapshot.lastUnit,
    lessons,
    order,
    conceptSummaries,
    progress: snapshot.progress,
    due: snapshot.due,
    headingOf: stepHeading,
  });
  const primary = recap ? recap.primary : primaryOf(action);
  // A short session is offered only once a lesson is finished: before that there is nothing to keep
  // short, and the first lesson is the one primary (07-UI-REVIEW fix 3).
  const offerSession = snapshot.session !== null && finishedIds(snapshot.progress).size > 0;

  const button = (
    <div className={ACTIONS}>
      <Button
        variant="primary"
        data-primary=""
        className={CTA}
        onClick={() => navigate(primary.to)}
      >
        {primary.label}
      </Button>
      {offerSession ? (
        // One tap, no setup (D-35). Hidden, never disabled, when D-36 has nothing to offer.
        <Button
          variant="quiet"
          data-session-button=""
          className={CTA}
          onClick={() => navigate("/session")}
        >
          Short session, about 4 min
        </Button>
      ) : null}
    </div>
  );

  let content: ReactNode;
  if (status === "blocked") {
    // The one panel replaces the action: one primary on screen.
    content = <BlockedPanel headingLevel={1} headingRef={heading} />;
  } else if (recap) {
    content = (
      <>
        <RecapCard recap={recap} headingRef={heading} headingClassName={H1}>
          {button}
        </RecapCard>
        {status === "unavailable" ? <UnavailableLine className={STATUS_LINE} /> : null}
      </>
    );
  } else {
    const plain = plainCase(action);
    content = (
      <>
        <h1 ref={heading} tabIndex={-1} className={H1}>
          {plain.heading}
        </h1>
        {status === "unavailable" ? <UnavailableLine className={STATUS_LINE} /> : null}
        {plain.context ? <p className={STATUS_LINE}>{plain.context}</p> : null}
        {plain.body ? <p className="mt-4 text-body">{plain.body}</p> : null}
        {button}
      </>
    );
  }

  // The building: real finished lessons, this build's lessons, and the track of the one action.
  const nextLessonId = action.kind === "resume" || action.kind === "next" ? action.lesson.id : null;
  const building = buildingState({
    floors: FLOORS,
    finished: finishedIds(snapshot.progress),
    built: new Set(studyLessons(lessons).map((lesson) => lesson.id)),
    nextLessonId,
  });

  const showTracksLink = recap
    ? recap.primary.kind !== "browse"
    : !PRIMARY_IS_BROWSE.has(action.kind);
  return (
    <>
      <AppBar current="home" />
      <main id="content" tabIndex={-1} className={MAIN}>
        <div className={COLUMN}>
          {content}
          {status === "blocked" ? null : (
            <p
              data-figure="count"
              className="mt-8 flex items-end gap-4 border-hairline border-t pt-6"
            >
              <span className="numeral text-ink">{building.totals.done}</span>
              <span className="coord pb-2 text-ink-muted text-label">
                {`of ${figure(building.totals.micro)} micro-lessons finished`}
              </span>
            </p>
          )}
          <div className="mt-6 flex flex-wrap items-center gap-x-4">
            {showTracksLink ? (
              <Link variant="standalone" href="/tracks" onClick={inAppClick(navigate, "/tracks")}>
                Browse the tracks
              </Link>
            ) : null}
            <Link
              variant="standalone"
              href="/whats-new"
              onClick={inAppClick(navigate, "/whats-new")}
            >
              {"What’s new"}
            </Link>
            {import.meta.env.DEV ? (
              <Link variant="standalone" href="/dev" onClick={inAppClick(navigate, "/dev")}>
                Dev routes
              </Link>
            ) : null}
          </div>
          {snapshot.counts.total > 0 ? (
            <p
              data-days-summary
              className="mt-4 flex flex-wrap items-center gap-x-3 break-words text-ink-muted text-label"
            >
              <span>{`Days learned this month: ${snapshot.counts.thisMonth}. In total: ${snapshot.counts.total}.`}</span>
              <Link
                variant="standalone"
                href="/progress"
                onClick={inAppClick(navigate, "/progress")}
              >
                Your progress
              </Link>
            </p>
          ) : null}
        </div>
        {status === "blocked" ? null : (
          <div data-figure="building" className={FIGURE}>
            <ClubBuilding state={building} />
          </div>
        )}
      </main>
      <ShellFooter omit={primary.to} />
    </>
  );
}

export default function HomePage() {
  return <HomeView snapshot={useLoaderData() as HomeSnapshot} />;
}
