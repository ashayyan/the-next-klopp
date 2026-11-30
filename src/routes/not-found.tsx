// The catch-all route (05-UI-SPEC "Not-found and app error"): any unknown path lands here with a way
// home. The path is rendered as React text, so it is escaped and never becomes markup or a link
// target (threat T-05-34).
import { useRef } from "react";
import { useLocation } from "react-router";
import { AppBar } from "../ui/shell/AppBar.tsx";
import { ShellFooter } from "../ui/shell/ShellFooter.tsx";
import { StatusPanel } from "../ui/shell/StatusPanel.tsx";
import { usePageTitle } from "../ui/shell/usePageTitle.ts";

export default function NotFoundPage() {
  const { pathname } = useLocation();
  const heading = useRef<HTMLHeadingElement>(null);
  usePageTitle("Page not found", { heading });
  return (
    <>
      <AppBar />
      <main
        id="content"
        tabIndex={-1}
        className="mx-auto w-full max-w-360 px-4 pt-8 pb-12 outline-none md:px-6 lg:pt-12 lg:pb-16 xl:px-8"
      >
        <StatusPanel
          className="max-w-[65ch]"
          headingLevel={1}
          headingRef={heading}
          heading="Page not found"
          body={`There’s no page at ${pathname}. The link may have a typo, or the page has moved.`}
          primary={{ label: "Back to home", to: "/" }}
          links={[{ label: "Browse the tracks", to: "/tracks" }]}
        />
      </main>
      <ShellFooter />
    </>
  );
}
