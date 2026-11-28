// @vitest-environment node
// Claim components, rendered statically with an injected claim scope (no DOM test environment in
// this repo, 05-05). Opening a chip, Escape and focus return run in a real browser in
// tests/walker/walker.spec.ts.
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";
import { findLesson, type LessonEntry, type SourceSummary } from "../lessons.ts";
import { LessonFrame } from "../runtime/LessonFrame.tsx";
import type { LessonModule } from "../runtime/load.ts";
import { SourceLine } from "../runtime/SourceLine.tsx";
import { Contested } from "./Contested.tsx";
import { type ClaimScope, ClaimScopeContext } from "./claimContext.ts";
import { formatIsoDate, formatStatValue, isRecheckDue, typeInWords } from "./claimFormat.ts";
import { Fact } from "./Fact.tsx";
import { Num } from "./Num.tsx";
import { Rule, RuleDateLine } from "./Rule.tsx";
import { SourcePopover } from "./SourcePopover.tsx";

const SOURCES: Record<string, SourceSummary> = {
  "src-ifab": {
    id: "src-ifab",
    title: "Laws of the Game 2026/27",
    publisher: "The IFAB",
    type: "regulation",
    licence: null,
    url: "https://example.org/laws",
    as_of: "2026-11-27",
    effective_date: "2026-07-01",
  },
  "src-pf": {
    id: "src-pf",
    title: "Are formations worth the whiteboard?",
    publisher: "Planet Football",
    type: "article",
    licence: "Publisher copyright",
    url: "https://example.org/pf",
    as_of: "2026-11-27",
  },
  // An alias resolves to its registry entry.
  "src-pf-old": {
    id: "src-pf",
    title: "Are formations worth the whiteboard?",
    publisher: "Planet Football",
    type: "article",
    licence: "Publisher copyright",
    url: "https://example.org/pf",
    as_of: "2026-11-27",
  },
};

function scope(over: Partial<ClaimScope> = {}): ClaimScope {
  return {
    citations: ["src-pf", "src-ifab"],
    source: (id) => (Object.hasOwn(SOURCES, id) ? SOURCES[id] : undefined),
    buildDate: "2026-11-28",
    dev: true,
    ...over,
  };
}

function render(node: ReactNode, value: ClaimScope = scope()): string {
  return renderToStaticMarkup(
    <ClaimScopeContext.Provider value={value}>{node}</ClaimScopeContext.Provider>,
  );
}

const text = (html: string) => html.replace(/<[^>]+>/g, "");
const chips = (html: string) =>
  [...html.matchAll(/<button[^>]*data-source-chip="(\d*)"[^>]*>([^<]*)<\/button>/g)].map(
    (m) => m[2],
  );

describe("SourceChip and Fact", () => {
  const step = (
    <p>
      <Fact source="src-pf">Formation is the base label</Fact> and{" "}
      <Fact source="src-pf-old">structure is the phase shape</Fact>, while{" "}
      <Fact source="src-ifab">a goal needs the whole ball over the line</Fact>.
    </p>
  );

  it("numbers chips by the screen's citations; one source cited twice keeps its number", () => {
    expect(chips(render(step))).toEqual(["1", "1", "2"]);
  });

  it("names the chip, marks it as a dialog trigger and claim chrome", () => {
    const html = render(step);
    expect(html).toContain('aria-label="Source 2: The IFAB, Laws of the Game 2026/27"');
    const button = html.match(/<button[^>]*data-source-chip="2"[^>]*>/)?.[0] ?? "";
    expect(button).toContain('aria-haspopup="dialog"');
    expect(button).toContain('aria-expanded="false"');
    expect(button).toContain("data-claim-meta");
    expect(button).toContain('type="button"');
    expect(button).toMatch(/min-h-6 min-w-6/);
    expect(button).toContain("inline-block");
    expect(button).not.toMatch(/accent/);
  });

  it("keeps the claim words as plain prose before the chip", () => {
    expect(text(render(step))).toMatch(/^Formation is the base label1 and structure/);
  });

  it("shows Source missing in the danger colour for an unknown id in dev only", () => {
    const missing = <Fact source="src-nope">a claim</Fact>;
    const dev = render(missing);
    expect(text(dev)).toBe("a claimSource missing");
    expect(dev).toMatch(/data-claim-meta[^>]*class="[^"]*text-danger/);
    expect(dev).not.toContain("<button");
    const prod = render(missing, scope({ dev: false }));
    expect(text(prod)).toBe("a claim");
  });
});

describe("Rule", () => {
  const rule = (
    <Rule source="src-ifab" law="Law 10">
      <p>Under Law 10, the whole ball must cross the goal line.</p>
    </Rule>
  );

  it("renders the rule card: paraphrase, the date line, the chip and the official text", () => {
    const html = render(rule);
    const words = text(html);
    expect(words).toContain("Under Law 10, the whole ball must cross the goal line.");
    expect(words).toContain("Effective from 1 July 2026 · As of 27 November 2026");
    expect(words).not.toContain("Recheck due");
    expect(chips(html)).toEqual(["2"]);
    expect(html).toMatch(/<a [^>]*>Read the official text<\/a>/);
    const link = html.match(/<a [^>]*>Read the official text/)?.[0] ?? "";
    expect(link).toContain('href="https://example.org/laws"');
    expect(link).toContain('target="_blank"');
    expect(link).toContain('rel="noopener noreferrer"');
    expect(link).toContain("data-claim-meta");
    expect(html).toMatch(/<p[^>]*data-claim-meta[^>]*data-rule-dates/);
    expect(html).toContain('data-surface="panel"');
    expect(html).toMatch(/rounded-lg p-4 md:p-6/);
  });

  it("adds Recheck due when as_of is more than 12 months before the build", () => {
    const html = render(rule, scope({ buildDate: "2027-12-01" }));
    expect(text(html)).toContain("Recheck due");
    expect(html).toMatch(/data-badge="neutral"[^>]*>Recheck due/);
  });

  it("gives the title date line for the regulation template", () => {
    const html = render(<RuleDateLine cite="src-ifab" />);
    expect(html).toMatch(/^<p[^>]*data-claim-meta/);
    expect(text(html)).toBe("Effective from 1 July 2026 · As of 27 November 2026");
    expect(render(<RuleDateLine cite="src-nope" />)).toBe("");
  });
});

describe("regulation template title", () => {
  const fixture = findLesson("fx-a-goal-in-ten-actions") as LessonEntry;
  const frame = (lesson: LessonEntry) =>
    renderToStaticMarkup(
      <MemoryRouter initialEntries={[`/learn/${lesson.id}`]}>
        <LessonFrame
          lesson={lesson}
          load={new Promise<LessonModule>(() => {})}
          context="The game, part A"
          breadcrumb={[{ label: "Home", href: "/" }]}
          trackTitle="The game"
          letter="A"
          chapterHref="/tracks/t01-the-game/part-a"
          next={null}
        />
      </MemoryRouter>,
    );

  it("puts the lesson's first rule date line under the title in the regulation template", () => {
    const html = frame({ ...fixture, template: "regulation" });
    const title = html.slice(
      html.indexOf('data-region="title"'),
      html.indexOf('data-region="visual"'),
    );
    expect(text(title)).toContain("Effective from 1 July 2026 · As of 27 November 2026");
  });

  it("leaves it out in the other templates", () => {
    expect(text(frame(fixture))).not.toContain("Effective from");
  });
});

describe("Contested", () => {
  it("shows the Contested badge, the topic and every side with its own chip", () => {
    const html = render(
      <Contested
        sides={[
          { claim: "Formations are only telephone numbers.", source: "src-pf" },
          { claim: "The defensive shape still shows.", source: "src-ifab" },
        ]}
      >
        <p>Are formations real?</p>
      </Contested>,
    );
    expect(html).toMatch(/data-claim-meta[^>]*><span data-badge="neutral"[^>]*>Contested</);
    expect(text(html).startsWith("ContestedAre formations real?")).toBe(true);
    expect(html.match(/<li/g)).toHaveLength(2);
    expect(text(html)).toContain("Formations are only telephone numbers.1");
    expect(text(html)).toContain("The defensive shape still shows.2");
    expect(chips(html)).toEqual(["1", "2"]);
    expect(html).toMatch(/<li class="[^"]*border-t border-control-border pt-4/);
  });
});

describe("Num", () => {
  it("marks an allowed number with its kind and no visual change", () => {
    expect(render(<Num kind="count-on-screen">10</Num>)).toBe(
      '<span data-num="count-on-screen">10</span>',
    );
  });
});

describe("SourcePopover", () => {
  it("lists type, licence, checked and effective dates, and opens the source in a new tab", () => {
    const html = render(
      <SourcePopover
        entry={{
          publisher: "The IFAB",
          type: "regulation",
          licence: null,
          checked: "2026-11-27",
          effectiveDate: "2026-07-01",
          url: "https://example.org/laws",
        }}
      />,
    );
    const words = text(html);
    expect(words).toContain("The IFAB");
    expect(words).toContain("TypeRegulation");
    expect(words).toContain("LicenceNot stated");
    expect(words).toContain("Checked27 November 2026");
    expect(words).toContain("Effective from1 July 2026");
    expect(html).toMatch(/<a [^>]*href="https:\/\/example.org\/laws"[^>]*>Open the source<\/a>/);
    const link = html.match(/<a [^>]*>/)?.[0] ?? "";
    expect(link).toContain('target="_blank"');
    expect(link).toContain('rel="noopener noreferrer"');
    expect(link).toContain('aria-label="Open the source (opens in a new tab)"');
  });

  it("leaves out Effective from for a non-regulation and adds the problem and Data rows", () => {
    const html = render(
      <SourcePopover
        entry={{ publisher: "P", type: "article", licence: "CC BY 4.0", checked: "2026-11-27" }}
        problem="Value unavailable: the data file didn’t load. Run npm run data, then reload this page."
        data="wyscout v1-abc, field /events/9/t"
      />,
    );
    const words = text(html);
    expect(words).not.toContain("Effective from");
    expect(words).toContain("LicenceCC BY 4.0");
    expect(words).toContain("Datawyscout v1-abc, field /events/9/t");
    expect(words.startsWith("Value unavailable")).toBe(true);
    expect(html).not.toContain("<a ");
  });
});

describe("SourceLine", () => {
  it("lists each cited source once, numbered like the chips, with the title as a new-tab link", () => {
    const html = render(<SourceLine citations={["src-pf", "src-ifab"]} />);
    expect(html).toMatch(/^<ol data-source-line/);
    expect([...html.matchAll(/data-source-item="(\d+)"/g)].map((m) => m[1])).toEqual(["1", "2"]);
    expect(text(html)).toContain("1Planet Football, “Are formations worth the whiteboard?”");
    expect(text(html)).toContain("2The IFAB, “Laws of the Game 2026/27”");
    expect(html).toContain('aria-label="Laws of the Game 2026/27 (opens in a new tab)"');
    expect(html).toContain('rel="noopener noreferrer"');
  });

  it("renders nothing for a screen with no citation", () => {
    expect(render(<SourceLine citations={[]} />)).toBe("");
  });
});

describe("claim formatting", () => {
  it("writes registry dates in words", () => {
    expect(formatIsoDate("2026-11-27")).toBe("27 November 2026");
    expect(formatIsoDate("2026-07-01")).toBe("1 July 2026");
    expect(formatIsoDate("2026-11-28T01:48:01Z")).toBe("28 November 2026");
  });

  it("writes the registry type in words", () => {
    expect(typeInWords("regulation")).toBe("Regulation");
    expect(typeInWords("open-data")).toBe("Open data");
  });

  it("flags a rule checked more than 12 months before the build", () => {
    expect(isRecheckDue("2026-11-27", "2027-11-27")).toBe(false);
    expect(isRecheckDue("2026-11-27", "2027-11-28")).toBe(true);
    expect(isRecheckDue("2026-11-27", "2026-11-28")).toBe(false);
  });

  it("formats stat values with fixed digits and the minus sign", () => {
    expect(formatStatValue(18.37, "1")).toBe("18.4");
    expect(formatStatValue(-2.5, "1")).toBe("−2.5");
    expect(formatStatValue("-3")).toBe("−3");
    expect(formatStatValue("abc")).toBe("abc");
    expect(formatStatValue(Number.NaN)).toBeNull();
    expect(formatStatValue({})).toBeNull();
  });
});
