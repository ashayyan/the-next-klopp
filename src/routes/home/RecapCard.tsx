// The recap on home (06-UI-SPEC "Recap card", D-38, PROG-05): the first visit on a new learner day
// after the last study day. `h1` ("Welcome back" from a week, else "Picking up from last time"), 16 px
// under it a panel with the one memory cue line (radius 6 px, padding 16 px, 24 px from 768 px), then
// 24 px under that the one easy first step. Plain text: no icon, no count of days, nothing animates.
// It replaces the plain home case until the learner completes one unit that day.
import type { ReactNode, Ref } from "react";
import type { Recap } from "../../progress/recap.ts";
import { Surface } from "../../ui/Surface.tsx";

export interface RecapCardProps {
  recap: Recap;
  /** Ref for the heading, which takes focus on a route change (`usePageTitle`). */
  headingRef: Ref<HTMLHeadingElement>;
  /** The action row: the one primary (and, from 06-16, the quiet short-session button). */
  children: ReactNode;
  headingClassName: string;
  /**
   * `p` renders the words as a plain line, for the practice copy in the app tour, where the lesson
   * page already has its own h1. Home leaves it out.
   */
  headingAs?: "h1" | "p";
}

export function RecapCard({
  recap,
  headingRef,
  children,
  headingClassName,
  headingAs = "h1",
}: RecapCardProps) {
  return (
    <div data-recap>
      {headingAs === "p" ? (
        <p className={headingClassName}>{recap.heading}</p>
      ) : (
        <h1 ref={headingRef} tabIndex={-1} className={headingClassName}>
          {recap.heading}
        </h1>
      )}
      <Surface level="panel" className="mt-4 rounded-md p-4 md:p-6">
        <p data-recap-cue className="break-words text-body">
          {recap.cue}
        </p>
      </Surface>
      {children}
    </div>
  );
}
