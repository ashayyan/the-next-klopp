// @vitest-environment node
// The Role Map components as static markup (07-12): the chart draws 15 nodes with the right card
// descriptions and both legend swatches, the cards show the right sections with chips or "Not stated in
// public job ads", and the list holds the same 15 roles. The real cards are the data.
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";
import { cardOf, HAS_ROLE_CARDS, lessonsOf, ROLE_CARDS, titleOf } from "../../roles/content.ts";
import { GROUP_TITLE } from "../../roles/copy.ts";
import { OrgChart } from "./OrgChart.tsx";
import { RoleCard } from "./RoleCard.tsx";
import { RoleList } from "./RoleList.tsx";

const count = (html: string, needle: string) => html.split(needle).length - 1;
const wrap = (node: React.ReactNode) => renderToStaticMarkup(<MemoryRouter>{node}</MemoryRouter>);

const card = (
  id: string,
  over: { lessons?: ReturnType<typeof lessonsOf>; isTarget?: boolean } = {},
) => {
  const data = cardOf(id);
  if (!data) throw new Error(`no card ${id}`);
  return wrap(
    <RoleCard
      card={data}
      title={titleOf(id)}
      groupTitle={GROUP_TITLE[data.group]}
      cards={ROLE_CARDS}
      titleOf={titleOf}
      lessons={over.lessons ?? lessonsOf(id)}
      isTarget={over.isTarget ?? false}
    />,
  );
};

describe("the role cards of this build", () => {
  it("carry all 15 roles", () => {
    expect(HAS_ROLE_CARDS).toBe(true);
    expect(ROLE_CARDS).toHaveLength(15);
  });
});

describe("OrgChart", () => {
  const html = wrap(
    <OrgChart
      cards={ROLE_CARDS}
      selectedId="sporting-director"
      targetId="head-of-recruitment"
      onSelect={() => {}}
    />,
  );

  it("draws 15 node buttons, 8 full and 7 short, with the right descriptions", () => {
    expect(count(html, "data-role-node=")).toBe(15);
    expect(count(html, 'data-tier="senior"')).toBe(8);
    expect(count(html, 'data-tier="supporting"')).toBe(7);
    expect(count(html, 'aria-describedby="role-map-desc-full"')).toBe(8);
    expect(count(html, 'aria-describedby="role-map-desc-short"')).toBe(7);
    expect(html).toContain("Full card");
    expect(html).toContain("Short card");
  });

  it("marks the selected node and the target, and names the bar and the seven columns", () => {
    expect(count(html, 'aria-pressed="true"')).toBe(1);
    expect(count(html, "Your target")).toBe(1);
    expect(html).toContain("Owners and board");
    expect(count(html, "data-column-head=")).toBe(7);
    for (const title of Object.values(GROUP_TITLE)) expect(html).toContain(title);
  });

  it("draws one Inkworks ink trace, round the selected node only (ADR 0021)", () => {
    expect(count(html, "data-ink-trace=")).toBe(1);
    expect(html).toContain('data-ink-trace="sporting-director"');
  });

  it("draws solid lines only for stated reporting lines and a legend with both swatches", () => {
    expect(count(html, 'data-line="stated"')).toBe(2);
    expect(count(html, 'data-line="typical"')).toBe(5);
    expect(html).toContain("Stated in a source");
    expect(html).toContain("Typical, varies by club");
  });

  it("lists the nodes in focus order: tier by tier, column by column", () => {
    const ids = [...html.matchAll(/data-role-node="([a-z-]+)"/g)].map((m) => m[1]);
    expect(ids.slice(0, 3)).toEqual(["club-ceo", "sporting-director", "set-piece-coach"]);
    expect(ids.indexOf("head-coach")).toBeGreaterThan(ids.indexOf("loan-manager"));
    expect(ids.indexOf("assistant-coach")).toBeGreaterThan(ids.indexOf("head-of-recruitment"));
  });
});

describe("RoleCard", () => {
  it("shows the five senior sections as h3 under an h2 title, each line with a source chip", () => {
    const html = card("sporting-director");
    expect(html).toContain("<h2");
    expect(html).toContain("Sporting Director / Director of Football");
    for (const section of [
      "Purpose",
      "Responsibilities",
      "Reports to",
      "Who reports to them",
      "Decisions they own",
      "Lessons that build this role",
    ]) {
      expect(html).toContain(`>${section}</h3>`);
    }
    expect(count(html, "data-source-chip=")).toBeGreaterThan(5);
    expect(html).toContain("Head Coach");
  });

  it("shows only Purpose and Reports to on a short card, and never invents a line", () => {
    const html = card("loan-manager");
    expect(html).toContain(">Purpose</h3>");
    expect(html).toContain(">Reports to</h3>");
    expect(html).not.toContain(">Responsibilities</h3>");
    expect(html).not.toContain(">Decisions they own</h3>");
    expect(html).toContain("Not stated in public job ads");
    expect(html).toContain("Lessons for this role are coming.");
  });

  it("says a field no source states is not stated, with no chip, and marks a typical line", () => {
    const html = card("head-of-data-science");
    expect(count(html, "data-not-stated=")).toBeGreaterThan(0);
    expect(html).toContain("Typical structure, varies by club.");
    const notStated = card("data-engineer");
    expect(notStated).toContain("Not stated in public job ads");
  });

  it("lists shipped lessons as links, and marks the target", () => {
    const html = card("head-coach", {
      lessons: [{ id: "x", title: "A shipped lesson", route: "/learn/x" }],
      isTarget: true,
    });
    expect(html).toContain('href="/learn/x"');
    expect(html).toContain("A shipped lesson");
    expect(html).not.toContain("Lessons for this role are coming.");
    expect(html).toContain("Your target");
  });

  it("shows at most 5 responsibilities and decisions", () => {
    for (const data of ROLE_CARDS) {
      expect(data.responsibilities?.length ?? 0).toBeLessThanOrEqual(5);
      expect(data.decisions?.length ?? 0).toBeLessThanOrEqual(5);
    }
  });
});

describe("RoleList", () => {
  const html = wrap(
    <RoleList
      cards={ROLE_CARDS}
      titleOf={titleOf}
      openId="head-coach"
      targetId="head-of-recruitment"
      onPress={() => {}}
      renderCard={(c) => <span data-card-body={c.id} />}
    />,
  );

  it("holds the same 15 roles as the chart, nested by reporting line", () => {
    expect(count(html, "data-role-row=")).toBe(15);
    expect(count(html, "<ul")).toBeGreaterThan(1);
    expect(count(html, "Your target")).toBe(1);
  });

  it("opens only one card, under its row, with aria-expanded on the rows", () => {
    expect(count(html, "data-card-body=")).toBe(1);
    expect(html).toContain('data-card-body="head-coach"');
    expect(count(html, 'aria-expanded="true"')).toBe(1);
    expect(count(html, 'aria-expanded="false"')).toBe(14);
  });
});
