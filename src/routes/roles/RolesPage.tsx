// The Role Map `/roles` (07-UI-SPEC "Role Map", D-30..D-35, T0-04): a typical Premier League club
// structure. From 1024 px the org chart shows all 15 roles with the selected role's card beside or under
// it; below 1024 px, and through the "List view" switch, the same tree is a nested list whose rows open
// their card. The learner's target role (D-30) is marked and opens first; with none, the Sporting
// Director opens. `?role=<id>` deep-links a card: only ids with a card resolve (T-07-26), anything else
// shows the default card with a plain line. Selecting moves nothing on screen but the card; the choice
// is announced politely and focus stays where it was. No primary button; the chart is static.
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useSearchParams } from "react-router";
import { readGoals } from "../../progress/goals.ts";
import type { GoalsValue } from "../../progress/schema.ts";
import {
  cardOf,
  defaultRoleId,
  HAS_ROLE_CARDS,
  lessonsOf,
  ROLE_CARDS,
  titleOf,
} from "../../roles/content.ts";
import {
  ERROR_BODY,
  ERROR_HEADING,
  GROUP_TITLE,
  LIST_VIEW,
  LOADING,
  ROLES_INTRO,
  ROLES_TITLE,
  showing,
  unknownRole,
} from "../../roles/copy.ts";
import type { RoleCard as RoleCardData } from "../../schemas/roleCards.ts";
import { Switch } from "../../ui/Switch.tsx";
import { AppBar } from "../../ui/shell/AppBar.tsx";
import { ShellFooter } from "../../ui/shell/ShellFooter.tsx";
import { StatusPanel } from "../../ui/shell/StatusPanel.tsx";
import { usePageTitle } from "../../ui/shell/usePageTitle.ts";
import { SHELL_H1, SHELL_MAIN } from "../tracks/layout.tsx";
import { OrgChart } from "./OrgChart.tsx";
import { RoleCard } from "./RoleCard.tsx";
import { RoleList } from "./RoleList.tsx";

const WIDE = "(min-width: 1024px)";

function subscribeWide(notify: () => void): () => void {
  const query = window.matchMedia(WIDE);
  query.addEventListener("change", notify);
  return () => query.removeEventListener("change", notify);
}

/** True from 1024 px, where the org chart can draw. */
function useWide(): boolean {
  return useSyncExternalStore(
    subscribeWide,
    () => window.matchMedia(WIDE).matches,
    () => false,
  );
}

export default function RolesPage() {
  const h1 = useRef<HTMLHeadingElement>(null);
  const [params, setParams] = useSearchParams();
  const wide = useWide();
  const [goals, setGoals] = useState<GoalsValue | null>(null);
  const [listView, setListView] = useState(false);
  const [listOpen, setListOpen] = useState(true);
  const [announce, setAnnounce] = useState("");
  usePageTitle(ROLES_TITLE, { heading: h1 });

  useEffect(() => {
    let live = true;
    // readGoals never throws; if it ever does, the Role Map opens with no target set (WR-B-05).
    void readGoals()
      .catch((): GoalsValue => ({ version: 1 }))
      .then((read) => {
        if (live) setGoals(read);
      });
    return () => {
      live = false;
    };
  }, []);

  // The target is only a target when it has a card (T-07-27); the first card follows it (D-30).
  const targetId = cardOf(goals?.primaryRole)?.id;
  const defaultId = defaultRoleId(targetId);
  const asked = params.get("role");
  const askedCard = cardOf(asked);
  const unknown = asked !== null && askedCard === undefined;
  const selectedId = askedCard?.id ?? defaultId;
  const selected = cardOf(selectedId);

  const select = useCallback(
    (id: string) => {
      setParams({ role: id }, { replace: true, preventScrollReset: true });
      setListOpen(true);
      setAnnounce(showing(titleOf(id)));
    },
    [setParams],
  );

  const press = useCallback(
    (id: string) => {
      if (id === selectedId && listOpen) {
        setListOpen(false);
        return;
      }
      select(id);
    },
    [listOpen, select, selectedId],
  );

  const renderCard = useCallback(
    (card: RoleCardData) => (
      <RoleCard
        card={card}
        title={titleOf(card.id)}
        groupTitle={GROUP_TITLE[card.group]}
        cards={ROLE_CARDS}
        titleOf={titleOf}
        lessons={lessonsOf(card.id)}
        isTarget={card.id === targetId}
      />
    ),
    [targetId],
  );

  const chart = wide && !listView;
  const renderBody = () => {
    if (!HAS_ROLE_CARDS) {
      return (
        <div role="alert">
          <StatusPanel tone="danger" heading={ERROR_HEADING} body={ERROR_BODY} />
        </div>
      );
    }
    if (goals === null) {
      return (
        <p data-roles-loading="" className="text-ink-muted text-label">
          {LOADING}
        </p>
      );
    }
    if (chart) {
      return (
        <div className="xl:grid xl:grid-cols-[minmax(0,1fr)_360px] xl:gap-8">
          <div className="min-w-0">
            <OrgChart
              cards={ROLE_CARDS}
              selectedId={selectedId}
              targetId={targetId}
              onSelect={select}
            />
          </div>
          <div
            data-role-card-slot=""
            className="mt-8 max-w-180 xl:sticky xl:top-20 xl:mt-0 xl:max-w-none xl:self-start"
          >
            {selected ? renderCard(selected) : null}
          </div>
        </div>
      );
    }
    return (
      <RoleList
        cards={ROLE_CARDS}
        titleOf={titleOf}
        openId={listOpen ? selectedId : null}
        targetId={targetId}
        onPress={press}
        renderCard={renderCard}
      />
    );
  };

  return (
    <>
      <AppBar />
      <main id="content" tabIndex={-1} className={SHELL_MAIN}>
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
          <h1 ref={h1} tabIndex={-1} className={SHELL_H1}>
            {ROLES_TITLE}
          </h1>
          {wide && HAS_ROLE_CARDS ? (
            <Switch label={LIST_VIEW} checked={listView} onCheckedChange={setListView} />
          ) : null}
        </div>
        <p className="mt-2 max-w-[65ch] text-body">{ROLES_INTRO}</p>
        <div role="status" data-role-status="" className="text-ink-muted text-label">
          {unknown ? (
            <p className="mt-2">
              {unknownRole(cardOf(defaultId)?.shortTitle ?? titleOf(defaultId))}
            </p>
          ) : null}
        </div>
        <p role="status" aria-live="polite" data-role-announce="" className="sr-only">
          {announce}
        </p>
        <div className="mt-8">{renderBody()}</div>
      </main>
      <ShellFooter />
    </>
  );
}
