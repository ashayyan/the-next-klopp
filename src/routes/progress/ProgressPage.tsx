// `/progress` (06-UI-SPEC "Progress /progress"): a page to look at, with no primary button. This
// plan ships the page frame and the "Your data" section (export and import); "Days learned",
// "Tracks" and "Settings" arrive on the same page in 06-14. One left-aligned column at most
// 720 px, like home.
import { useCallback, useRef } from "react";
import { useLoaderData, useRevalidator } from "react-router";
import { type BackupInfo, backupInfo } from "../../progress/backup.ts";
import { AppBar } from "../../ui/shell/AppBar.tsx";
import { usePageTitle } from "../../ui/shell/usePageTitle.ts";
import { SHELL_H1, SHELL_MAIN } from "../tracks/layout.tsx";
import { BackupSection } from "./BackupSection.tsx";

const H2 = "font-display text-heading [font-stretch:var(--font-display-stretch)]";

/** Reads what the "Your data" section shows before the page renders. Never throws. */
export function loader(): Promise<BackupInfo> {
  return backupInfo();
}

export default function ProgressPage() {
  const info = useLoaderData() as BackupInfo;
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
        <div className="max-w-180">
          <h1 ref={heading} tabIndex={-1} className={SHELL_H1}>
            Your progress
          </h1>
          <section aria-labelledby="your-data" className="mt-8 flex flex-col gap-4">
            <h2 id="your-data" className={H2}>
              Your data
            </h2>
            <BackupSection info={info} onChanged={reload} headingElement={() => heading.current} />
          </section>
        </div>
      </main>
    </>
  );
}
