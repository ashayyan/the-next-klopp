// The only importer of the role slices of `virtual:tnk-start` (07-12): the role cards, the role titles,
// the shipped lessons that build each role and the registry entries the cards cite. Imported by the
// lazy /roles chunk only, so the shell chunk grows by none of it. A build that leaves the cards out (a
// draft file in the study or Vercel build) has no cards, and the page says they did not load.
import { roleCards, roleLessons, roles, type StartRole, sources } from "virtual:tnk-start";
import type { ClaimScope } from "../content/mdx/claimContext.ts";
import { DEFAULT_CLAIM_SCOPE } from "../content/mdx/claimContext.ts";
import type { RoleCard } from "../schemas/roleCards.ts";

export type { RoleCard };
export type RoleLessonRef = (typeof roleLessons)[string][number];

/** The roles of research/roles.json with full titles and tiers, in file order; empty when this build carries no cards. */
export const ROLES: readonly StartRole[] = roles;

/** The 15 cards in role-cards.json order; empty when this build carries none. */
export const ROLE_CARDS: readonly RoleCard[] = roleCards?.roles ?? [];

/** True when this build carries the role cards. */
export const HAS_ROLE_CARDS = ROLE_CARDS.length > 0;

/** The role that opens first when the learner has no target (D-30). */
export const DEFAULT_ROLE_ID = "sporting-director";

/** The card of an id, or undefined for an id that is not on the map (T-07-26: never trust the URL). */
export function cardOf(id: string | null | undefined): RoleCard | undefined {
  return id == null ? undefined : ROLE_CARDS.find((card) => card.id === id);
}

/** The full title of a role (research/roles.json), else its short title. */
export function titleOf(id: string): string {
  return roles.find((role) => role.id === id)?.title ?? cardOf(id)?.shortTitle ?? id;
}

/** The shipped lessons that build a role, in study order; none for a role no shipped lesson serves. */
export function lessonsOf(id: string): readonly RoleLessonRef[] {
  return Object.hasOwn(roleLessons, id) ? (roleLessons[id] ?? []) : [];
}

/** The card that opens first: the learner's target when it is on the map, else the sporting director. */
export function defaultRoleId(target: string | undefined): string {
  return cardOf(target)?.id ?? cardOf(DEFAULT_ROLE_ID)?.id ?? ROLE_CARDS[0]?.id ?? DEFAULT_ROLE_ID;
}

/**
 * The claim scope of a role card: its chips number `citations` in order and look their sources up in
 * this module's slice, so a chip works outside a lesson without growing the shell (Pitfall 8).
 */
export function roleScope(citations: readonly string[]): ClaimScope {
  return {
    ...DEFAULT_CLAIM_SCOPE,
    citations,
    source: (id) => (Object.hasOwn(sources, id) ? sources[id] : undefined),
  };
}
