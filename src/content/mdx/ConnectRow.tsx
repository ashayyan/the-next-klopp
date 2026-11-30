// `<ConnectRow concept="id">` with the title as its text, in a lesson's connect screen (07-07,
// UI-SPEC "connect"): one row naming the next idea. The title is the child text, so it counts in the screen words
// and the lesson holds no other copy. The badge is chrome (`data-claim-meta`), not prose, so the walker's
// word count and the validator's agree. A row is a link only when an included, shipped lesson lists the
// concept; until then it is a plain muted row with the neutral badge "Coming next", so no learner
// is sent to a lesson that does not exist (threat T-07-16). The concept id is checked against the
// concept map by the validator (`unknown-ids`); the component trusts nothing else: an id that no
// lesson lists simply shows "Coming next".
import { isValidElement, type ReactNode } from "react";
import { Badge } from "../../ui/lesson/Badge.tsx";
import { ListRow, RowList } from "../../ui/shell/ListRow.tsx";
import { type LessonEntry, lessons } from "../lessons.ts";

export interface ConnectRowProps {
  /** A concept id from research/concept-map.json. */
  concept: string;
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
export function ConnectRowView({ to, title }: { to: string | null; title: string }) {
  return (
    <RowList>
      {to ? (
        <ListRow to={to} title={title} />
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

export function ConnectRow({ concept, children }: ConnectRowProps) {
  return <ConnectRowView to={connectTarget(concept, lessons)} title={textOf(children)} />;
}
