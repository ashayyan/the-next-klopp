// Home `/` (05-UI-SPEC "Home /", 05-CONTEXT "Home next action before progress exists?"): one obvious
// next action and nothing competing. Populated: the next lesson's title, a context line, the first
// concept's summary and one primary "Start: {title}". Empty (no shipped lesson in this build, the
// Phase 5 production state): "The first lesson is on its way" and "Browse the tracks". No pitch,
// because a pitch with nothing to teach is decoration. Phase 6 swaps the empty `completed` set.
import { useRef } from "react";
import { useNavigate } from "react-router";
import { conceptSummaries, lessons, order } from "../content/lessons.ts";
import { nextAction } from "../content/nextAction.ts";
import { Button } from "../ui/Button.tsx";
import { Link } from "../ui/Link.tsx";
import { AppBar } from "../ui/shell/AppBar.tsx";
import { inAppClick } from "../ui/shell/Breadcrumb.tsx";
import { usePageTitle } from "../ui/shell/usePageTitle.ts";

const H1 =
  "text-display font-display [font-stretch:var(--font-display-stretch)] focus:outline-none";
const MAIN =
  "mx-auto w-full max-w-360 px-4 pt-8 pb-12 outline-none md:px-6 lg:pt-12 lg:pb-16 xl:px-8";
const CTA = "h-auto w-full whitespace-normal py-2 text-center md:w-auto";

export default function HomePage() {
  const navigate = useNavigate();
  const heading = useRef<HTMLHeadingElement>(null);
  usePageTitle(null, { heading });
  const next = nextAction(lessons, order, new Set(), conceptSummaries);

  return (
    <>
      <AppBar current="home" />
      <main id="content" tabIndex={-1} className={MAIN}>
        <div className="max-w-[65ch]">
          {next ? (
            <>
              <h1 ref={heading} tabIndex={-1} className={H1}>
                {next.lesson.title}
              </h1>
              <p className="mt-2 text-ink-muted text-label">
                {`Next in the study order. ${next.trackTitle}, part ${next.partLetter}. About ${next.minutes} min.`}
              </p>
              {next.summary ? <p className="mt-4 text-body">{next.summary}</p> : null}
              <div className="mt-6">
                <Button
                  variant="primary"
                  className={CTA}
                  onClick={() => navigate(`/learn/${next.lesson.id}`)}
                >
                  {`Start: ${next.lesson.title}`}
                </Button>
              </div>
            </>
          ) : (
            <>
              <h1 ref={heading} tabIndex={-1} className={H1}>
                The first lesson is on its way
              </h1>
              <p className="mt-4 text-body">
                Track 0, Start here, ships first. The tracks page shows what is coming next.
              </p>
              <div className="mt-6">
                <Button variant="primary" className={CTA} onClick={() => navigate("/tracks")}>
                  Browse the tracks
                </Button>
              </div>
            </>
          )}
          <div className="mt-6 flex flex-wrap items-center gap-x-4">
            {next ? (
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
