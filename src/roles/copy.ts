// The words of the Role Map (07-UI-SPEC "Role Map" and "Copywriting contract"). One place, so the page,
// the chart, the list and the tests read the same strings.
import type { ROLE_GROUP_IDS } from "../schemas/roleCards.ts";

export const ROLES_TITLE = "Role Map";
export const ROLES_INTRO =
  "A typical Premier League club structure. Real clubs vary, and most reporting lines here come from public job ads.";
export const LIST_VIEW = "List view";
export const OWNERS_AND_BOARD = "Owners and board";
export const LEGEND_STATED = "Stated in a source";
export const LEGEND_TYPICAL = "Typical, varies by club";
export const YOUR_TARGET = "Your target";
export const FULL_CARD = "Full card";
export const SHORT_CARD = "Short card";
export const NOT_STATED = "Not stated in public job ads";
export const LOADING = "Loading…";
export const LESSONS_HEADING = "Lessons that build this role";
export const LESSONS_NONE = "Lessons for this role are coming.";
export const LIST_LABEL = "Club structure, as a list";
export const ERROR_HEADING = "The role cards didn’t load";
export const ERROR_BODY = "Run npm run validate to see which line is wrong, then reload this page.";

export const SECTION = {
  purpose: "Purpose",
  responsibilities: "Responsibilities",
  reportsTo: "Reports to",
  reports: "Who reports to them",
  decisions: "Decisions they own",
} as const;

/** The announcement after a role is selected. */
export function showing(title: string): string {
  return `Showing ${title}.`;
}

/** The status line of an unknown `?role=` id: it names the role that opens instead. */
export function unknownRole(defaultTitle: string): string {
  return `This role isn’t on the map. Showing the ${defaultTitle} instead.`;
}

/** The column heads of the 7 role groups, in column order (D-31). */
export const GROUP_TITLE: Record<(typeof ROLE_GROUP_IDS)[number], string> = {
  "club-leadership-roles": "Club leadership",
  "coaching-roles": "Coaching",
  "analysis-roles": "Analysis",
  "data-roles": "Data",
  "recruitment-roles": "Recruitment",
  "academy-roles": "Academy",
  "performance-roles": "Performance",
};

/** Shown beside a line that a source does not state exactly: the source shows the pattern. */
export const TYPICAL_NOTE = "Typical structure, varies by club.";
