// The nested list of the Role Map (07-UI-SPEC "Role Map" 3, D-35): the same tree as the chart as indented
// ul/li, used below 1024 px and through the "List view" switch. Each row is the trigger of a Collapsible;
// pressing it opens the role card directly under it, one open at a time (the page owns which). A role
// with no stated reporting line sits at the top of the list, as it sits in row 0 of the chart.
import { Collapsible } from "@base-ui/react/collapsible";
import type { ReactNode } from "react";
import { GROUP_TITLE, LIST_LABEL, YOUR_TARGET } from "../../roles/copy.ts";
import { roleTree, type TreeNode } from "../../roles/layout.ts";
import type { RoleCard } from "../../schemas/roleCards.ts";
import { Badge } from "../../ui/lesson/Badge.tsx";

export interface RoleListProps {
  cards: readonly RoleCard[];
  titleOf: (id: string) => string;
  /** The role whose card is open, or null when none is. */
  openId: string | null;
  targetId?: string | undefined;
  onPress: (id: string) => void;
  renderCard: (card: RoleCard) => ReactNode;
}

const PANEL =
  "h-(--collapsible-panel-height) overflow-hidden transition-[height,opacity] duration-(--duration-ui) ease-(--ease-ui) data-ending-style:h-0 data-ending-style:opacity-0 data-starting-style:h-0 data-starting-style:opacity-0";

export function RoleList({ cards, titleOf, openId, targetId, onPress, renderCard }: RoleListProps) {
  const byId = new Map(cards.map((card) => [card.id, card]));

  const branch = (node: TreeNode) => {
    const card = byId.get(node.id);
    if (!card) return null;
    return (
      <li key={node.id} data-role-row={node.id}>
        <Collapsible.Root open={openId === node.id} onOpenChange={() => onPress(node.id)}>
          <Collapsible.Trigger
            data-role-trigger={node.id}
            className="my-2.5 flex min-h-11 w-full cursor-pointer flex-col items-start justify-center rounded-sm px-3 py-2 text-left outline-offset-2 hov:bg-surface-panel fv:outline-2 fv:outline-focus-ring"
          >
            <span className="break-words font-semibold text-body text-ink">{titleOf(node.id)}</span>
            <span className="flex flex-wrap items-center gap-2 text-ink-muted text-label">
              {GROUP_TITLE[card.group]}
              {node.id === targetId ? <Badge kind="neutral">{YOUR_TARGET}</Badge> : null}
            </span>
          </Collapsible.Trigger>
          <Collapsible.Panel className={PANEL}>
            <div className="px-3 pt-2 pb-4">{renderCard(card)}</div>
          </Collapsible.Panel>
        </Collapsible.Root>
        {node.children.length > 0 ? (
          <ul className="m-0 ml-4 list-none border-control-border border-l p-0">
            {node.children.map(branch)}
          </ul>
        ) : null}
      </li>
    );
  };

  return (
    <ul data-role-list="" aria-label={LIST_LABEL} className="m-0 max-w-180 list-none p-0">
      {roleTree(cards).map(branch)}
    </ul>
  );
}
