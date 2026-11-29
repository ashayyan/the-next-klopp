// Home `/` (05-UI-SPEC "Home /", 06-UI-SPEC "Home /", D-50, D-38): exactly one primary action chosen
// from real progress, and nothing competing. In order: resume the unfinished lesson, today's reviews,
// the next lesson, else browse the tracks. After a gap, the first visit of a new learner day shows the
// recap instead (RecapCard): where the learner was and one easy first step, never a count of days.
// No pitch, because a pitch with nothing to teach is decoration. The route loader reads the progress
// snapshot before the first render, so the page opens on the right action with no flash of another one.
// Storage errors: no IndexedDB gives one status line (lessons still run); a database upgrade held up
// by another tab gives the one panel with "Reload page".
import { type ReactNode, useEffect, useRef, useState } from "react";
import { useLoaderData, useNavigate } from "react-router";
import { type HomeAction, homeAction } from "../content/homeAction.ts";
import {
  conceptSummaries,
  type LessonEntry,
  lessons,
  order,
  stepHeading,
} from "../content/lessons.ts";
import { type HomeSnapshot, homeSnapshot } from "../progress/homeSnapshot.ts";
import { recap as recapOf } from "../progress/recap.ts";
import { onStoreStatus, type StoreStatus } from "../progress/store.ts";
import { Button } from "../ui/Button.tsx";
import { Link } from "../ui/Link.tsx";
import { AppBar } from "../ui/shell/AppBar.tsx";
import { inAppClick } from "../ui/shell/Breadcrumb.tsx";
import { StatusPanel } from "../ui/shell/StatusPanel.tsx";
import { usePageTitle } from "../ui/shell/usePageTitle.ts";
import { RecapCard } from "./home/RecapCard.tsx";

const H1 =
  "break-words text-display font-display [font-stretch:var(--font-display-stretch)] focus:outline-none";
const MAIN =
  "mx-auto w-full max-w-360 px-4 pt-8 pb-12 outline-none md:px-6 lg:pt-12 lg:pb-16 xl:px-8";
// The action row: the one primary and, when a short session has something to offer, the quiet
// "Short session" button 8 px after it: one row from 480 px, stacked full width below.
const ACTIONS =
  "mt-6 flex flex-col items-stretch gap-2 min-[480px]:flex-row min-[480px]:items-center";
const CTA =
  "h-auto w-full min-w-0 whitespace-normal break-words py-2 text-center min-[480px]:w-auto";
const STATUS_LINE = "mt-2 break-words text-ink-muted text-label";

/** Reads what home shows before it renders. Never rejects: a failed read is an empty snapshot. */
export async function loader(): Promise<HomeSnapshot> {
  return homeSnapshot();
}

export interface HomeViewProps {
  snapshot: HomeSnapshot;
}

/** The one primary of a case: its label and where it goes. */
function primaryOf(action: HomeAction<LessonEntry>): { label: string; to: string } {
  switch (action.kind) {
    case "resume":
      return { label: `Resume: ${action.lesson.title}`, to: `/learn/${action.lesson.id}` };
    case "reviews":
      return { label: "Start today’s reviews", to: "/review" };
    case "next":
      return { label: `Start: ${action.lesson.title}`, to: `/learn/${action.lesson.id}` };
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
function plainCase(action: HomeAction<LessonEntry>): PlainCase {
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

/** The store status as it changes: another tab upgrading the database makes it "blocked". */
function useStoreStatus(initial: StoreStatus): StoreStatus {
  const [status, setStatus] = useState(initial);
  useEffect(() => {
    setStatus(initial);
    return onStoreStatus(setStatus);
  }, [initial]);
  return status;
}

/** No IndexedDB (a private window): one muted status line; lessons still run on the memory store. */
function UnavailableLine() {
  return (
    <p data-storage-status="unavailable" role="status" className={STATUS_LINE}>
      Progress can’t be saved in this window, so it lasts until you close it. Open the app in a
      normal window to keep it.
    </p>
  );
}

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
      {snapshot.session ? (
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
    content = (
      <StatusPanel
        headingLevel={1}
        headingRef={heading}
        tone="danger"
        heading="The app was updated in another tab"
        body="Close the other tabs of The Next Klopp, then reload this page."
        primary={{ label: "Reload page", onClick: () => window.location.reload() }}
      />
    );
  } else if (recap) {
    content = (
      <>
        <RecapCard recap={recap} headingRef={heading} headingClassName={H1}>
          {button}
        </RecapCard>
        {status === "unavailable" ? <UnavailableLine /> : null}
      </>
    );
  } else {
    const plain = plainCase(action);
    content = (
      <>
        <h1 ref={heading} tabIndex={-1} className={H1}>
          {plain.heading}
        </h1>
        {status === "unavailable" ? <UnavailableLine /> : null}
        {plain.context ? <p className={STATUS_LINE}>{plain.context}</p> : null}
        {plain.body ? <p className="mt-4 text-body">{plain.body}</p> : null}
        {button}
      </>
    );
  }

  const showTracksLink = recap
    ? recap.primary.kind !== "browse"
    : !PRIMARY_IS_BROWSE.has(action.kind);
  return (
    <>
      <AppBar current="home" />
      <main id="content" tabIndex={-1} className={MAIN}>
        <div className="max-w-[65ch]">
          {content}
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
      </main>
    </>
  );
}

export default function HomePage() {
  return <HomeView snapshot={useLoaderData() as HomeSnapshot} />;
}
