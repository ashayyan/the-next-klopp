// The PFSA course checkbox group (D-26, 07-UI-SPEC E8): one 44 px row per course of the build, a
// 1 px rule, then "None" and "Not sure". Shared by the card on the map and the editor on /goals
// (07-14), so both draw the same rows and follow the same exclusivity rule (`toggle`). It is a
// fieldset with a legend, and every row is a label. It stores nothing; the caller owns the selection.
import type { ReactNode } from "react";
import { PFSA_NONE, PFSA_NOT_SURE } from "../../placement/copy.ts";
import {
  NONE_ID,
  NOT_SURE_ID,
  type PfsaCourseLike,
  type PfsaSelection,
  selectedNames,
  toggle,
} from "../../placement/pfsa.ts";
import { Checkbox, CheckboxGroup } from "../../ui/Checkbox.tsx";

export interface PfsaCoursesProps {
  /** The question, a `legend` styled as a Heading. */
  legend: string;
  /**
   * `heading` (default) sets the question at heading size, for a card whose question is its title.
   * `body` sets it at body size, semibold, for a page where an h2 already names the section (07-21).
   */
  legendSize?: "heading" | "body";
  /** Anything between the legend and the rows (the helper line and its source chip). */
  helper?: ReactNode;
  /** The courses of the build, in the file's order. */
  courses: readonly PfsaCourseLike[];
  selection: PfsaSelection;
  onChange: (next: PfsaSelection) => void;
}

const LEGEND = {
  heading: "break-words font-display text-heading [font-stretch:var(--font-display-stretch)]",
  body: "break-words text-body font-semibold",
} as const;

export function PfsaCourses({
  legend,
  legendSize = "heading",
  helper,
  courses,
  selection,
  onChange,
}: PfsaCoursesProps) {
  return (
    <div data-pfsa-courses="">
      <CheckboxGroup
        legend={legend}
        legendClassName={LEGEND[legendSize]}
        value={selectedNames(selection)}
        onToggle={(name) => onChange(toggle(selection, name))}
      >
        {helper ? <div className="mb-2">{helper}</div> : null}
        {courses.map((course) => (
          <Checkbox key={course.id} value={course.id} label={course.name} />
        ))}
        <hr className="my-2 border-0 border-control-border border-t" />
        <Checkbox value={NONE_ID} label={PFSA_NONE} />
        <Checkbox value={NOT_SURE_ID} label={PFSA_NOT_SURE} />
      </CheckboxGroup>
    </div>
  );
}
