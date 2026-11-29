// Home `/` (05-UI-SPEC "Home /", 06-UI-SPEC "Home /", D-50): exactly one primary action chosen from
// real progress, and nothing competing. In order: resume the unfinished lesson, today's reviews, the
// next lesson, else browse the tracks. No pitch, because a pitch with nothing to teach is decoration.
// The route loader reads the progress snapshot before the first render, so the page opens on the right
// action with no flash of another one.
import { useRef } from "react";
import { useLoaderData, useNavigate } from "react-router";
import { type HomeAction, homeAction } from "../content/homeAction.ts";
import { conceptSummaries, type LessonEntry, lessons, order } from "../content/lessons.ts";
import { type HomeSnapshot, homeSnapshot } from "../progress/homeSnapshot.ts";
import { Button } from "../ui/Button.tsx";
import { Link } from "../ui/Link.tsx";
import { AppBar } from "../ui/shell/AppBar.tsx";
import { inAppClick } from "../ui/shell/Breadcrumb.tsx";
import { usePageTitle } from "../ui/shell/usePageTitle.ts";

const H1 =
  "break-words text-display font-display [font-stretch:var(--font-display-stretch)] focus:outline-none";
const MAIN =
  "mx-auto w-full max-w-360 px-4 pt-8 pb-12 outline-none md:px-6 lg:pt-12 lg:pb-16 xl:px-8";
const CTA = "h-auto w-full whitespace-normal break-words py-2 text-center md:w-auto";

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

function Heading({ children }: { children: string }) {
  const ref = useRef<HTMLHeadingElement>(null);
  usePageTitle(null, { heading: ref });
  return (
    <h1 ref={ref} tabIndex={-1} className={H1}>
      {children}
    </h1>
  );
}

export function HomeView({ snapshot }: HomeViewProps) {
  const navigate = useNavigate();
  const action = homeAction({
    lessons,
    order,
    conceptSummaries,
    progress: snapshot.progress,
    due: snapshot.due,
  });
  const primary = primaryOf(action);

  let heading: string;
  let context: string | null = null;
  let body: string | null = null;
  switch (action.kind) {
    case "resume":
      heading = action.lesson.title;
      context = `${action.railLabel}, screen ${action.stepIndex + 1} of ${action.total}. About ${action.minutesLeft} min left.`;
      break;
    case "reviews":
      heading = "Today’s reviews";
      context = `${action.n} ${action.n === 1 ? "card" : "cards"}, about ${action.minutes} min. One card at a time.`;
      break;
    case "next":
      heading = action.lesson.title;
      context = `Next in the study order. ${action.trackTitle}, part ${action.partLetter}. About ${action.minutes} min.`;
      body = action.summary || null;
      break;
    case "all-done":
      heading = "Nothing due today";
      body =
        "Every lesson in this build is finished and no card is due. New lessons appear in What’s new.";
      break;
    case "browse":
      heading = "Choose your next lesson";
      body = "The tracks page shows every lesson and where it sits.";
      break;
    default:
      heading = "The first lesson is on its way";
      body = "Track 0, Start here, ships first. The tracks page shows what is coming next.";
  }

  return (
    <>
      <AppBar current="home" />
      <main id="content" tabIndex={-1} className={MAIN}>
        <div className="max-w-[65ch]">
          <Heading>{heading}</Heading>
          {context ? <p className="mt-2 break-words text-ink-muted text-label">{context}</p> : null}
          {body ? <p className="mt-4 text-body">{body}</p> : null}
          <div className="mt-6">
            <Button
              variant="primary"
              data-primary=""
              className={CTA}
              onClick={() => navigate(primary.to)}
            >
              {primary.label}
            </Button>
          </div>
          <div className="mt-6 flex flex-wrap items-center gap-x-4">
            {action.kind !== "all-done" && action.kind !== "browse" && action.kind !== "empty" ? (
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
        </div>
      </main>
    </>
  );
}

export default function HomePage() {
  return <HomeView snapshot={useLoaderData() as HomeSnapshot} />;
}
