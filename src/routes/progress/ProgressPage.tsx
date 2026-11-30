// `/progress` (06-UI-SPEC "Progress /progress"): a page to look at, with no primary button. One
// left-aligned column at most 720 px, like home. Sections in order: Days learned, Tracks, Your data
// (06-03), Settings (06-14), 32 px apart with a 1 px rule.
import { useCallback, useEffect, useMemo, useRef } from "react";
import { useLoaderData, useRevalidator } from "react-router";
import { curriculum, lessons, order } from "../../content/lessons.ts";
import { persistBadges } from "../../progress/mastery.ts";
import { type ProgressView, readProgressView } from "../../progress/progressView.ts";
import { countStudyDays } from "../../progress/studyDays.ts";
import { AppBar } from "../../ui/shell/AppBar.tsx";
import { ShellFooter } from "../../ui/shell/ShellFooter.tsx";
import { usePageTitle } from "../../ui/shell/usePageTitle.ts";
import { BlockedPanel, UnavailableLine, useStoreStatus } from "../storageStatus.tsx";
import { SHELL_H1, SHELL_MAIN } from "../tracks/layout.tsx";
import { BackupSection } from "./BackupSection.tsx";
import { blocksOf, withEarnedBadges } from "./blocks.ts";
import { DaysPanel } from "./DaysPanel.tsx";
import { SettingsSection } from "./SettingsSection.tsx";
import { TrackProgressRow } from "./TrackProgressRow.tsx";
import { useProgressView } from "./useProgressView.ts";

const H2 = "font-display text-heading [font-stretch:var(--font-display-stretch)]";
const RULE = "border-control-border border-t pt-8";

const CONTENT = { lessons, curriculum, order } as const;

/** Reads what the page shows before it renders and stores the badges earned just now. Never throws. */
export async function loader(): Promise<ProgressView> {
  return withEarnedBadges(await readProgressView(), CONTENT);
}

export default function ProgressPage() {
  const loaded = useLoaderData() as ProgressView;
  const view = useProgressView(loaded);
  const status = useStoreStatus(loaded.status);
  const revalidator = useRevalidator();
  const heading = useRef<HTMLHeadingElement>(null);
  usePageTitle("Your progress", { heading });
  const reload = useCallback(() => {
    void revalidator.revalidate();
  }, [revalidator]);

  // The loader stores the badges earned before the first render; a change seen later (another tab, an
  // import) stores its own the same way. A stored badge is never replaced, so this is safe to repeat.
  const { blocks, updates } = useMemo(() => blocksOf(view, CONTENT), [view]);
  useEffect(() => {
    if (updates.length > 0) void persistBadges(updates);
  }, [updates]);

  return (
    <>
      <AppBar current="progress" />
      <main id="content" tabIndex={-1} className={SHELL_MAIN}>
        <div className="flex max-w-180 flex-col gap-8">
          <h1 ref={heading} tabIndex={-1} className={SHELL_H1}>
            Your progress
          </h1>
          {status === "unavailable" ? (
            <UnavailableLine className="-mt-4 break-words text-ink-muted text-label" />
          ) : null}
          {status === "blocked" ? <BlockedPanel headingLevel={2} /> : null}
          <DaysPanel counts={countStudyDays(view.studyDays, view.today)} />
          <section aria-labelledby="tracks" className={`flex flex-col gap-4 ${RULE}`}>
            <h2 id="tracks" className={H2}>
              Tracks
            </h2>
            {blocks.length === 0 ? (
              <p data-tracks-empty className="text-body">
                No track has a lesson in this build yet. Track 0, Start here, ships first.
              </p>
            ) : (
              <ul className="flex flex-col divide-y divide-control-border">
                {blocks.map((block) => (
                  <TrackProgressRow key={block.id} block={block} />
                ))}
              </ul>
            )}
          </section>
          <section aria-labelledby="your-data" className={`flex flex-col gap-4 ${RULE}`}>
            <h2 id="your-data" className={H2}>
              Your data
            </h2>
            <BackupSection
              info={view.backup}
              onChanged={reload}
              headingElement={() => heading.current}
            />
          </section>
          <SettingsSection settings={view.settings} />
        </div>
      </main>
      <ShellFooter />
    </>
  );
}
