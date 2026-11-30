// @vitest-environment node
// The goals page parts as static markup and as plain rules (07-14, UI-SPEC E9): the plan preview, the
// character counter, the role lists (order, the second list without the target, the empty choices), what
// is stored (empty is absent, a plan holds either field) and what a forged stored row reads as.
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { GOALS_SOURCE_IDS } from "../../placement/sourceIds.ts";
import { goalsValueSchema } from "../../progress/schema.ts";
import { ROLES } from "../../roles/content.ts";
import { StartScope } from "../start/StartScope.tsx";
import { PLAN_ACTION_LABEL, planPreview } from "./copy.ts";
import { IF_THEN_SOURCES, IfThenPlan } from "./IfThenPlan.tsx";
import {
  actionOf,
  EMPTY_FORM,
  flatOptions,
  formOf,
  goalsOf,
  NONE,
  planReady,
  roleGroups,
  whyLeft,
  withPrimary,
  withSecond,
} from "./model.ts";
import { WhyField } from "./WhyField.tsx";

const noop = () => {};

const plan = (when: string, action: "" | "open-short-session" | "do-reviews") =>
  renderToStaticMarkup(
    <StartScope citations={IF_THEN_SOURCES}>
      <IfThenPlan
        when={when}
        action={action}
        disabled={false}
        onWhenChange={noop}
        onWhenBlur={noop}
        onActionChange={noop}
      />
    </StartScope>,
  );

const why = (value: string, disabled = false) =>
  renderToStaticMarkup(
    <WhyField value={value} disabled={disabled} onChange={noop} onBlur={noop} />,
  );

describe("the study plan", () => {
  it("previews the sentence once both fields are set", () => {
    const html = plan("After dinner", "open-short-session");
    expect(html).toContain("When After dinner, I will open a short session.");
    expect(html).toContain("data-plan-preview");
  });

  it("shows no preview with only one field set", () => {
    expect(plan("After dinner", "")).not.toContain("data-plan-preview");
    expect(plan("", "do-reviews")).not.toContain("data-plan-preview");
    expect(plan("   ", "do-reviews")).not.toContain("data-plan-preview");
    expect(plan("", "")).not.toContain("data-plan-preview");
  });

  it("is a sentence of When or where (60 characters, no hint text) and I will, with the honest line and two chips", () => {
    const html = plan("", "");
    expect(html).toContain("A study plan (optional)");
    expect(html).toContain("When or where");
    expect(html).toContain('maxLength="60"');
    expect(html).not.toContain(" placeholder=");
    expect(html).toContain("I will");
    expect(html).toContain(
      "Plans in this form help many people follow through. Studies with ADHD are few.",
    );
    expect(html.split("data-source-chip").length - 1).toBe(2);
  });

  it("writes the preview words of each action", () => {
    expect(planPreview("at 7", "do-reviews")).toBe("When at 7, I will do today’s reviews.");
    expect(planPreview("at 7", "start-next-lesson")).toBe(
      "When at 7, I will start the next lesson.",
    );
    expect(Object.keys(PLAN_ACTION_LABEL)).toHaveLength(3);
  });

  it("cites the same two sources the build puts in its slice", () => {
    expect([...IF_THEN_SOURCES]).toEqual([...GOALS_SOURCE_IDS]);
  });

  it("keeps the preview text as plain text, never as markup", () => {
    const html = plan("<b>evening</b>", "do-reviews");
    expect(html).toContain("&lt;b&gt;evening&lt;/b&gt;");
    expect(html).not.toContain("<b>evening</b>");
  });
});

describe("why this matters to me", () => {
  it("stops at 280 characters with 4 rows and a label tied to the field", () => {
    const html = why("");
    expect(html).toContain('maxLength="280"');
    expect(html).toContain('rows="4"');
    expect(html).toContain("Why this matters to me");
  });

  it("shows 30 characters left at 250 characters and no counter at 239", () => {
    expect(why("x".repeat(250))).toContain("30 characters left");
    expect(why("x".repeat(239))).not.toContain("characters left");
    expect(why("x".repeat(240))).toContain("40 characters left");
    expect(why("x".repeat(280))).toContain("0 characters left");
  });

  it("keeps the counter in a polite region", () => {
    expect(why("x".repeat(250))).toMatch(/aria-live="polite"[^>]*>30 characters left</);
  });

  it("computes the counter from the 240th character", () => {
    expect(whyLeft("x".repeat(239), 240)).toBeNull();
    expect(whyLeft("x".repeat(240), 240)).toBe(40);
    expect(whyLeft("x".repeat(279), 240)).toBe(1);
  });
});

describe("the role lists", () => {
  it("carries all 15 roles with 8 senior and 7 supporting", () => {
    expect(ROLES).toHaveLength(15);
    expect(ROLES.filter((role) => role.tier === "senior")).toHaveLength(8);
    expect(ROLES.filter((role) => role.tier === "supporting")).toHaveLength(7);
  });

  it("puts the empty choice first, then senior roles, then supporting roles, each in roles.json order", () => {
    const groups = roleGroups(ROLES, "Not chosen yet");
    expect(groups.map((group) => group.label)).toEqual(["", "Senior roles", "Supporting roles"]);
    expect(groups[0]?.options).toEqual([{ value: NONE, label: "Not chosen yet" }]);
    expect(groups[1]?.options.map((o) => o.value)).toEqual(
      ROLES.filter((role) => role.tier === "senior").map((role) => role.id),
    );
    expect(groups[2]?.options.map((o) => o.value)).toEqual(
      ROLES.filter((role) => role.tier === "supporting").map((role) => role.id),
    );
    expect(groups[1]?.options[0]?.label).toBe("Sporting Director / Director of Football");
  });

  it("offers None as the empty choice of the second role and never the target", () => {
    const groups = roleGroups(ROLES, "None", "head-of-recruitment");
    expect(groups[0]?.options[0]?.label).toBe("None");
    const ids = flatOptions(groups).map((o) => o.value);
    expect(ids).not.toContain("head-of-recruitment");
    expect(ids).toHaveLength(15);
  });

  it("clears a second role that equals the new target", () => {
    const form = { ...EMPTY_FORM, primary: "club-ceo", second: "head-coach" };
    expect(withPrimary(form, "head-coach")).toMatchObject({ primary: "head-coach", second: "" });
    expect(withPrimary(form, "chief-scout")).toMatchObject({
      primary: "chief-scout",
      second: "head-coach",
    });
  });
});

describe("what is stored", () => {
  it("stores an empty page as the empty value", () => {
    expect(goalsOf(EMPTY_FORM)).toEqual({ version: 1 });
  });

  it("stores an empty field as absent, never as an empty string", () => {
    const value = goalsOf({ ...EMPTY_FORM, why: "   ", primary: "club-ceo" });
    expect(value).toEqual({ version: 1, primaryRole: "club-ceo" });
    expect("why" in value).toBe(false);
  });

  it("trims the text and stores a plan once its action is chosen", () => {
    expect(
      goalsOf({
        ...EMPTY_FORM,
        why: "  to lead a club  ",
        when: " after dinner ",
        action: "do-reviews",
      }),
    ).toEqual({
      version: 1,
      why: "to lead a club",
      plan: { when: "after dinner", action: "do-reviews" },
    });
  });

  it("stores the when text even before an action is chosen (CR-A-01)", () => {
    const value = goalsOf({ ...EMPTY_FORM, when: " after dinner " });
    expect(value).toEqual({ version: 1, plan: { when: "after dinner" } });
    expect(goalsValueSchema.safeParse(value).success).toBe(true);
    expect(formOf(value, []).when).toBe("after dinner");
  });

  it("keeps the when text when the action goes back to not chosen (CR-A-01)", () => {
    const stored = goalsOf({ ...EMPTY_FORM, when: "after dinner", action: "do-reviews" });
    const cleared = goalsOf({ ...formOf(stored, []), action: "" });
    expect(cleared).toEqual({ version: 1, plan: { when: "after dinner" } });
  });

  it("drops a second role equal to the target and always passes the stored schema", () => {
    const value = goalsOf({ ...EMPTY_FORM, primary: "club-ceo", second: "club-ceo" });
    expect(value).toEqual({ version: 1, primaryRole: "club-ceo" });
    expect(goalsValueSchema.safeParse(value).success).toBe(true);
  });

  it("holds no date, deadline, count or target that could be missed", () => {
    const value = goalsOf({
      primary: "club-ceo",
      second: "head-coach",
      why: "why",
      when: "when",
      action: "open-short-session",
    });
    expect(Object.keys(value).sort()).toEqual([
      "plan",
      "primaryRole",
      "secondRole",
      "version",
      "why",
    ]);
  });

  it("reads a stored value back into the fields", () => {
    const form = formOf(
      {
        version: 1,
        primaryRole: "head-of-recruitment",
        secondRole: "chief-scout",
        why: "to build a squad",
        plan: { when: "Sunday morning", action: "start-next-lesson" },
      },
      ROLES,
    );
    expect(form).toEqual({
      primary: "head-of-recruitment",
      second: "chief-scout",
      why: "to build a squad",
      when: "Sunday morning",
      action: "start-next-lesson",
    });
  });

  it("never draws a role id the build does not know", () => {
    const form = formOf(
      { version: 1, primaryRole: "not-a-role", secondRole: "chief-scout" },
      ROLES,
    );
    expect(form.primary).toBe("");
    expect(form.second).toBe("chief-scout");
  });

  it("keeps an unknown stored role id through the next save (WR-B-01)", () => {
    const stored = {
      version: 1 as const,
      primaryRole: "a-newer-role",
      secondRole: "another-new-role",
    };
    const form = formOf(stored, ROLES);
    expect(form.primary).toBe("");
    expect(goalsOf({ ...form, why: "typed later" })).toEqual({ ...stored, why: "typed later" });
    // Picking the Select again replaces the kept id; choosing "Not chosen" clears it.
    expect(goalsOf(withPrimary(form, "club-ceo")).primaryRole).toBe("club-ceo");
    expect(goalsOf(withPrimary(form, "")).primaryRole).toBeUndefined();
    expect(goalsOf(withSecond(form, "")).secondRole).toBeUndefined();
    expect(goalsValueSchema.safeParse(goalsOf(form)).success).toBe(true);
  });

  it("refuses a stored row with equal roles, so it reads as empty", () => {
    expect(
      goalsValueSchema.safeParse({ version: 1, primaryRole: "club-ceo", secondRole: "club-ceo" })
        .success,
    ).toBe(false);
  });

  it("knows its three actions and nothing else", () => {
    expect(actionOf("do-reviews")).toBe("do-reviews");
    expect(actionOf("everyday")).toBe("");
    expect(actionOf(NONE)).toBe("");
  });

  it("is ready for the preview only with both fields set", () => {
    expect(planReady({ ...EMPTY_FORM, when: "a", action: "do-reviews" })).toBe(true);
    expect(planReady({ ...EMPTY_FORM, when: "a" })).toBe(false);
    expect(planReady({ ...EMPTY_FORM, action: "do-reviews" })).toBe(false);
  });
});
