// `/progress` (06-UI-SPEC "Progress /progress"): a page to look at, with no primary button. One
// left-aligned column at most 720 px, like home. Sections in order: Days learned (06-14), Your data
// (06-03). Tracks and Settings join them in the same plan. Sections are 32 px apart with a 1 px rule.
import { useCallback, useRef } from "react";
import { useLoaderData, useRevalidator } from "react-router";
import { type ProgressView, readProgressView } from "../../progress/progressView.ts";
import { countStudyDays } from "../../progress/studyDays.ts";
import { AppBar } from "../../ui/shell/AppBar.tsx";
import { usePageTitle } from "../../ui/shell/usePageTitle.ts";
import { SHELL_H1, SHELL_MAIN } from "../tracks/layout.tsx";
import { BackupSection } from "./BackupSection.tsx";
import { DaysPanel } from "./DaysPanel.tsx";

const H2 = "font-display text-heading [font-stretch:var(--font-display-stretch)]";
const RULE = "border-control-border border-t pt-8";

/** Reads what the page shows before it renders. Never throws. */
export function loader(): Promise<ProgressView> {
  return readProgressView();
}

export default function ProgressPage() {
  const view = useLoaderData() as ProgressView;
  const revalidator = useRevalidator();
  const heading = useRef<HTMLHeadingElement>(null);
  usePageTitle("Your progress", { heading });
  const reload = useCallback(() => {
    void revalidator.revalidate();
  }, [revalidator]);

  return (
    <>
      <AppBar current="progress" />
      <main id="content" tabIndex={-1} className={SHELL_MAIN}>
        <div className="flex max-w-180 flex-col gap-8">
          <h1 ref={heading} tabIndex={-1} className={SHELL_H1}>
            Your progress
          </h1>
          <DaysPanel counts={countStudyDays(view.studyDays, view.today)} />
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
        </div>
      </main>
    </>
  );
}
