// Shared page chrome of the browse routes (05-17): the main region classes, the `h1` class and the
// not-found layout of an unknown track or part. The id in the heading is rendered as React text, so
// it is escaped and never becomes markup or a path (threat T-05-46).
import { useRef } from "react";
import { AppBar } from "../../ui/shell/AppBar.tsx";
import { ShellFooter } from "../../ui/shell/ShellFooter.tsx";
import { StatusPanel } from "../../ui/shell/StatusPanel.tsx";
import { usePageTitle } from "../../ui/shell/usePageTitle.ts";

export const SHELL_MAIN =
  "mx-auto w-full max-w-360 px-4 pt-8 pb-12 outline-none md:px-6 lg:pt-12 lg:pb-16 xl:px-8";
export const SHELL_H1 =
  "break-words text-display font-display [font-stretch:var(--font-display-stretch)] focus:outline-none";

export interface NotFoundLayoutProps {
  /** The document title: "{pageTitle} – The Next Klopp". */
  pageTitle: string;
  heading: string;
  body: string;
  primary: { label: string; to: string };
}

/** The not-found layout of a browse route: app bar, `h1` heading, one line, one primary action. */
export function NotFoundLayout({ pageTitle, heading, body, primary }: NotFoundLayoutProps) {
  const ref = useRef<HTMLHeadingElement>(null);
  usePageTitle(pageTitle, { heading: ref });
  return (
    <>
      <AppBar current="tracks" />
      <main id="content" tabIndex={-1} className={SHELL_MAIN}>
        <StatusPanel
          className="max-w-[65ch]"
          headingLevel={1}
          headingRef={ref}
          heading={heading}
          body={body}
          primary={primary}
        />
      </main>
      <ShellFooter />
    </>
  );
}
