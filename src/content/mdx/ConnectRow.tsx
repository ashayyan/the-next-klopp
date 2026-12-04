// `<ConnectRow concept="id">` with the title as its text, in a lesson's connect screen (07-07,
// UI-SPEC "connect"): one row naming the next idea. The title is the child text, so it counts in the screen words
// and the lesson holds no other copy. The badge is chrome (`data-claim-meta`), not prose, so the walker's
// word count and the validator's agree. A row is a link only when an included, shipped lesson lists the
// concept; until then it is a plain muted row with the neutral badge "Coming next", so no learner
// is sent to a lesson that does not exist (threat T-07-16). The concept id is checked against the
// concept map by the validator (`unknown-ids`); the component trusts nothing else: an id that no
// lesson lists simply shows "Coming next".
// 08-20 adds an additive `to` form for an app route (`<ConnectRow to="/watch-gym">`): a link row to a
// page of the app that is not a lesson. Only a root-relative path stays (`isAppPath`: starts with one
// `/`, no scheme, no `//`, no control characters); anything else renders the plain row with no link
// (threat T-08-48). The validator's `link-scheme` rule reads the `to` attribute too.
import { isValidElement, type ReactNode } from "react";
import { Badge } from "../../ui/lesson/Badge.tsx";
import { ListRow, RowList } from "../../ui/shell/ListRow.tsx";
import { type LessonEntry, lessons } from "../lessons.ts";
import { isAppPath } from "../url.ts";

export interface ConnectRowProps {
  /** A concept id from research/concept-map.json. Give this or `to`. */
  concept?: string;
  /** An app route such as `/watch-gym` (root-relative only). Used when `concept` is absent. */
  to?: string;
  children?: ReactNode;
}

/** The in-app path of the first shipped lesson that lists the concept, or null while none does. */
export function connectTarget(
  concept: string,
  pool: readonly Pick<LessonEntry, "id" | "status" | "concepts">[],
): string | null {
  const lesson = pool.find((l) => l.status === "shipped" && l.concepts.includes(concept));
  return lesson ? `/learn/${lesson.id}` : null;
}

/** The row itself, from a title and a target; split out so it renders without the lesson list. */
export function ConnectRowView({
  to,
  title,
  plain = false,
}: {
  to: string | null;
  title: string;
  /** A route row (`to` form): with no safe link it is a plain row, not "Coming next". */
  plain?: boolean;
}) {
  return (
    <RowList>
      {to ? (
        <ListRow to={to} title={title} />
      ) : plain ? (
        <ListRow title={title} />
      ) : (
        <ListRow
          title={title}
          muted
          badges={
            <span data-claim-meta>
              <Badge kind="neutral">Coming next</Badge>
            </span>
          }
        />
      )}
    </RowList>
  );
}

function textOf(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join("");
  // In the block form the title is a paragraph element, so read through it.
  if (isValidElement<{ children?: ReactNode }>(node)) return textOf(node.props.children);
  return "";
}

/** The link of a row given as an app route: the path when it is safe, else null (a plain row). */
export function routeTarget(to: string | undefined): string | null {
  return typeof to === "string" && isAppPath(to) ? to.trim() : null;
}

export function ConnectRow({ concept, to, children }: ConnectRowProps) {
  if (concept === undefined && to !== undefined) {
    return <ConnectRowView to={routeTarget(to)} title={textOf(children)} plain />;
  }
  return <ConnectRowView to={connectTarget(concept ?? "", lessons)} title={textOf(children)} />;
}
