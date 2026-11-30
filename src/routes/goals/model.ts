// The goals form as plain data (07-14): the strings a learner sees in the fields, how they become the
// stored `goals` value and back, and the role lists of the two Selects. Pure: no React, Dexie or build
// module, so the rules are unit-tested alone. The stored value holds no date, deadline or number that can
// be missed (D-29), and an empty field is stored as absent, never as an empty string.
import { GOAL_PLAN_ACTIONS, type GoalsValue } from "../../progress/schema.ts";
import {
  type NO_SECOND,
  type NOT_CHOSEN,
  PLAN_WHEN_MAX,
  type PlanAction,
  SENIOR_ROLES,
  SUPPORTING_ROLES,
  WHY_MAX,
} from "./copy.ts";

/** The value of an empty choice in a Select. It is not a kebab id, so no role can equal it. */
export const NONE = "__none";

/** A role of the build: its id, full title and tier. */
export interface RoleLike {
  id: string;
  title: string;
  tier: "senior" | "supporting";
}

/** What the fields hold. Empty strings mean empty fields. */
export interface GoalsForm {
  primary: string;
  second: string;
  why: string;
  when: string;
  action: "" | PlanAction;
  /**
   * A stored role id this build does not know (no role cards in the build, or a role added by a newer
   * build). The Select cannot show it, but a save writes it back unchanged until the learner picks
   * that Select again (WR-B-01).
   */
  keptPrimary?: string;
  keptSecond?: string;
}

export const EMPTY_FORM: Readonly<GoalsForm> = {
  primary: "",
  second: "",
  why: "",
  when: "",
  action: "",
};

const isAction = (value: string): value is PlanAction =>
  (GOAL_PLAN_ACTIONS as readonly string[]).includes(value);

/**
 * The fields of a stored value. A role id the build does not know is never drawn, and a second role equal
 * to the first reads as empty. An unknown id is kept aside (`keptPrimary`, `keptSecond`) so the next
 * save does not erase it.
 */
export function formOf(goals: GoalsValue, roles: readonly RoleLike[]): GoalsForm {
  const known = new Set(roles.map((role) => role.id));
  const primary =
    goals.primaryRole !== undefined && known.has(goals.primaryRole) ? goals.primaryRole : "";
  const second =
    goals.secondRole !== undefined && known.has(goals.secondRole) && goals.secondRole !== primary
      ? goals.secondRole
      : "";
  const keptPrimary =
    goals.primaryRole !== undefined && !known.has(goals.primaryRole)
      ? goals.primaryRole
      : undefined;
  const keptSecond =
    goals.secondRole !== undefined && !known.has(goals.secondRole) ? goals.secondRole : undefined;
  return {
    primary,
    second,
    why: goals.why ?? "",
    when: goals.plan?.when ?? "",
    action: goals.plan?.action ?? "",
    ...(keptPrimary === undefined ? {} : { keptPrimary }),
    ...(keptSecond === undefined ? {} : { keptSecond }),
  };
}

/**
 * The value to store. Text is trimmed and an empty field is absent. The plan is stored as soon as
 * either field is set, so "When or where" typed before an action is chosen is never lost (CR-A-01);
 * the preview still waits for both fields.
 */
export function goalsOf(form: GoalsForm): GoalsValue {
  const why = form.why.trim().slice(0, WHY_MAX);
  const primary = form.primary !== "" ? form.primary : (form.keptPrimary ?? "");
  const pickedSecond = form.second !== "" ? form.second : (form.keptSecond ?? "");
  const second = pickedSecond !== "" && pickedSecond !== primary ? pickedSecond : "";
  const when = form.when.trim().slice(0, PLAN_WHEN_MAX);
  return {
    version: 1,
    ...(primary !== "" ? { primaryRole: primary } : {}),
    ...(second !== "" ? { secondRole: second } : {}),
    ...(why !== "" ? { why } : {}),
    ...(when !== "" || form.action !== ""
      ? { plan: { when, ...(form.action !== "" ? { action: form.action } : {}) } }
      : {}),
  };
}

/** The action a Select value names, or "" for the empty value and anything unknown. */
export function actionOf(value: string): "" | PlanAction {
  return isAction(value) ? value : "";
}

/** The form after the target role changes: a second role equal to the new target is cleared. */
export function withPrimary(form: GoalsForm, primary: string): GoalsForm {
  const { keptPrimary: _kept, ...rest } = form;
  return { ...rest, primary, second: form.second === primary ? "" : form.second };
}

/** The form after the learner picks the second role: a kept unknown id is replaced by the pick. */
export function withSecond(form: GoalsForm, second: string): GoalsForm {
  const { keptSecond: _kept, ...rest } = form;
  return { ...rest, second };
}

export interface RoleOption {
  value: string;
  label: string;
}

export interface RoleGroup {
  label: string;
  options: RoleOption[];
}

/**
 * The groups of a role Select: the empty choice first with no title, then "Senior roles" and
 * "Supporting roles", each in research/roles.json order. `omit` leaves out one role (the second list
 * never offers the target).
 */
export function roleGroups(
  roles: readonly RoleLike[],
  emptyLabel: typeof NOT_CHOSEN | typeof NO_SECOND,
  omit?: string,
): RoleGroup[] {
  const options = (tier: RoleLike["tier"]): RoleOption[] =>
    roles
      .filter((role) => role.tier === tier && role.id !== omit)
      .map((role) => ({ value: role.id, label: role.title }));
  return [
    { label: "", options: [{ value: NONE, label: emptyLabel }] },
    { label: SENIOR_ROLES, options: options("senior") },
    { label: SUPPORTING_ROLES, options: options("supporting") },
  ];
}

/** The flat option list of the groups, for the Select's `items`. */
export function flatOptions(groups: readonly RoleGroup[]): RoleOption[] {
  return groups.flatMap((group) => group.options);
}

/** How many characters are left in the why field, or null before the counter shows. */
export function whyLeft(why: string, from: number): number | null {
  return why.length >= from ? WHY_MAX - why.length : null;
}

/** True when both fields of the plan are set, so the preview shows. */
export function planReady(form: GoalsForm): form is GoalsForm & { action: PlanAction } {
  return form.action !== "" && form.when.trim() !== "";
}
