// What’s new `/whats-new` (05-UI-SPEC "What’s new", FEED-01..02): the build feed from
// content/whats-new.json, newest first, under a short "where the build is" block. Each entry is an
// `<article>` with its date, kind and atom id, an `h2` title, the summary, an optional deep link and
// links to the lessons it names. A lesson id that is not in this build is left out of the links and
// the entry stays. The text is schema-validated at build and rendered as React text, and links are
// built only from ids found in the build or from an internal path the validator matched to a route
// (threats T-05-47, T-14-01).
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { formatLongDate, newestFirst } from "../content/browse.ts";
import { lessons, whatsNew } from "../content/lessons.ts";
import { readChapterEnds } from "../progress/chapterEnds.ts";
import { Link } from "../ui/Link.tsx";
import { AppBar } from "../ui/shell/AppBar.tsx";
import { inAppClick } from "../ui/shell/Breadcrumb.tsx";
import { ShellFooter } from "../ui/shell/ShellFooter.tsx";
import { StatusPanel } from "../ui/shell/StatusPanel.tsx";
import { usePageTitle } from "../ui/shell/usePageTitle.ts";
import { SHELL_H1, SHELL_MAIN } from "./tracks/layout.tsx";
import { aheadLine, chaptersAhead } from "./whats-new/ahead.ts";
import { buildPosition } from "./whats-new/position.generated.ts";

const KIND_LABEL = {
  chapter: "Chapter",
  atom: "Lesson",
  platform: "App",
  fix: "Fix",
} as const;

const H2 = "font-display text-heading [font-stretch:var(--font-display-stretch)]";

/** A path inside the app: one leading slash, no scheme, no `//`, no backslash (defence in depth, T-14-01). */
function isInternalPath(href: string): boolean {
  return /^\/(?!\/)[^\\\s]*$/.test(href);
}

/** How many chapters of the build are ahead of the learner (unfinished); null until the store is read. */
function useChaptersAhead(chapterIds: readonly string[]): number | null {
  const [ahead, setAhead] = useState<number | null>(null);
  useEffect(() => {
    let live = true;
    void readChapterEnds().then((done) => {
      if (live) setAhead(chaptersAhead(chapterIds, done));
    });
    return () => {
      live = false;
    };
  }, [chapterIds]);
  return ahead;
}

function BuildPosition() {
  const { phasesDone, phasesTotal, nextAtoms, chapterIds } = buildPosition;
  const ahead = useChaptersAhead(chapterIds);
  return (
    <section aria-labelledby="build-position" className="mt-8 border-control-border border-y py-6">
      <h2 id="build-position" className={H2}>
        Where the build is
      </h2>
      <p className="mt-2 text-body">
        <span className="font-mono font-semibold tabular-nums">
          {`${phasesDone} of ${phasesTotal}`}
        </span>{" "}
        phases done.
      </p>
      <p className="mt-1 text-body" aria-live="polite">
        {aheadLine(ahead)}
      </p>
      {nextAtoms.length > 0 ? (
        <>
          <p className="mt-4 text-ink-muted text-label">Next in the build</p>
          <ul className="m-0 mt-1 list-none p-0 text-body">
            {nextAtoms.map((atom) => (
              <li key={atom.id}>
                <span className="font-mono tabular-nums">{atom.id}</span>
                {` ${atom.title}`}
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </section>
  );
}

export default function WhatsNewPage() {
  const navigate = useNavigate();
  const heading = useRef<HTMLHeadingElement>(null);
  usePageTitle("What’s new", { heading });
  const entries = newestFirst(whatsNew.entries);
  const byId = new Map(lessons.map((lesson) => [lesson.id, lesson]));

  return (
    <>
      <AppBar current="whats-new" />
      <main id="content" tabIndex={-1} className={SHELL_MAIN}>
        <div className="max-w-180">
          <h1 ref={heading} tabIndex={-1} className={SHELL_H1}>
            {"What’s new"}
          </h1>
          <p className="mt-2 text-ink-muted text-label">New lessons and changes, newest first.</p>
          <BuildPosition />
          {entries.length > 0 ? (
            <div className="mt-8 flex flex-col gap-8">
              {entries.map((entry, index) => {
                const linked = entry.lessonIds.flatMap((id) => {
                  const lesson = byId.get(id);
                  return lesson ? [lesson] : [];
                });
                const href =
                  entry.href !== undefined && isInternalPath(entry.href) ? entry.href : null;
                return (
                  <article
                    key={`${entry.date}-${entry.title}`}
                    className={index > 0 ? "border-control-border border-t pt-8" : undefined}
                  >
                    <div className="flex flex-wrap items-baseline gap-x-3 text-ink-muted text-label">
                      <time dateTime={entry.date}>{formatLongDate(entry.date)}</time>
                      {entry.kind !== undefined ? <span>{KIND_LABEL[entry.kind]}</span> : null}
                      {entry.atom ? (
                        <span className="font-mono tabular-nums">{entry.atom}</span>
                      ) : null}
                    </div>
                    <h2 className={`mt-1 ${H2}`}>{entry.title}</h2>
                    <p className="mt-2 text-body">{entry.summary}</p>
                    {href !== null ? (
                      <p className="m-0 mt-2 text-label">
                        <Link variant="standalone" href={href} onClick={inAppClick(navigate, href)}>
                          Go to <span className="font-mono">{href}</span>
                        </Link>
                      </p>
                    ) : null}
                    {linked.length > 0 ? (
                      <ul className="m-0 mt-2 list-none p-0 text-label">
                        {linked.map((lesson) => (
                          <li key={lesson.id}>
                            <Link
                              variant="standalone"
                              href={`/learn/${lesson.id}`}
                              onClick={inAppClick(navigate, `/learn/${lesson.id}`)}
                            >
                              {lesson.title}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="mt-8">
              <StatusPanel
                heading="Nothing new yet"
                body="When a lesson ships, it appears here with its date."
                links={[{ label: "Browse the tracks", to: "/tracks" }]}
              />
            </div>
          )}
        </div>
      </main>
      <ShellFooter />
    </>
  );
}
