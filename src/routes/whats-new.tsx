// What’s new `/whats-new` (05-UI-SPEC "What’s new"): the changelog from content/whats-new.json,
// newest first. Each entry is an `<article>` with its date, an `h2` title, the summary and links to
// the lessons it names. A lesson id that is not in this build is left out of the links and the entry
// stays. The text is schema-validated at build and rendered as React text, and links are built
// only from ids found in the build (threat T-05-47).
import { useRef } from "react";
import { useNavigate } from "react-router";
import { formatLongDate, newestFirst } from "../content/browse.ts";
import { lessons, whatsNew } from "../content/lessons.ts";
import { Link } from "../ui/Link.tsx";
import { AppBar } from "../ui/shell/AppBar.tsx";
import { inAppClick } from "../ui/shell/Breadcrumb.tsx";
import { ShellFooter } from "../ui/shell/ShellFooter.tsx";
import { StatusPanel } from "../ui/shell/StatusPanel.tsx";
import { usePageTitle } from "../ui/shell/usePageTitle.ts";
import { SHELL_H1, SHELL_MAIN } from "./tracks/layout.tsx";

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
          {entries.length > 0 ? (
            <div className="mt-8 flex flex-col gap-8">
              {entries.map((entry, index) => {
                const linked = entry.lessonIds.flatMap((id) => {
                  const lesson = byId.get(id);
                  return lesson ? [lesson] : [];
                });
                return (
                  <article
                    key={`${entry.date}-${entry.title}`}
                    className={index > 0 ? "border-control-border border-t pt-8" : undefined}
                  >
                    <time dateTime={entry.date} className="text-ink-muted text-label">
                      {formatLongDate(entry.date)}
                    </time>
                    <h2 className="mt-1 font-display text-heading [font-stretch:var(--font-display-stretch)]">
                      {entry.title}
                    </h2>
                    <p className="mt-2 text-body">{entry.summary}</p>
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
