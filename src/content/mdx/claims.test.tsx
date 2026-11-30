// @vitest-environment node
// Claim components, rendered statically with an injected claim scope (no DOM test environment in
// this repo, 05-05). Opening a chip, Escape and focus return run in a real browser in
// tests/walker/walker.spec.ts.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";
import { parseScene } from "../../scene/validate.ts";
import { loadLessonMeta } from "../lessonMeta.ts";
import type { DatasetSummary } from "../lessons.ts";
import { type LessonEntry, loadLesson, type SourceSummary } from "../lessons.ts";
import { LessonFrame } from "../runtime/LessonFrame.tsx";
import type { LessonModule } from "../runtime/load.ts";
import { SourceLine } from "../runtime/SourceLine.tsx";
import { Contested } from "./Contested.tsx";
import { type ClaimScope, ClaimScopeContext } from "./claimContext.ts";
import { formatIsoDate, formatStatValue, isRecheckDue, typeInWords } from "./claimFormat.ts";
import { Fact } from "./Fact.tsx";
import { Num } from "./Num.tsx";
import { Rule, RuleDateLine } from "./Rule.tsx";
import { SceneStill, stillTime } from "./SceneStill.tsx";
import { SourceChip } from "./SourceChip.tsx";
import { SourcePopover } from "./SourcePopover.tsx";
import { Stat, StatView, statProblem } from "./Stat.tsx";
import { ILLUSTRATION_LABEL, IllustrationLabel } from "./Visual.tsx";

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
  "src-pl": {
    id: "src-pl",
    title: "What's new in the 2026/27 Laws of the Game (Premier League)",
    publisher: "Premier League",
    type: "news",
    licence: "Publisher copyright",
    url: "https://example.org/pl",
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

const DATASETS: Record<string, DatasetSummary> = {
  "wyscout/v1-abc": {
    dataset: "wyscout",
    version: "v1-abc",
    licence: "CC BY 4.0",
    licenceUrl: "https://creativecommons.org/licenses/by/4.0/",
    attribution: "Pappalardo, L. et al. A public data set. doi:10.1038/s41597-019-0247-7",
    generatedAt: "2026-11-28T01:48:01Z",
    url: "https://doi.org/10.1038/s41597-019-0247-7",
  },
};

function scope(over: Partial<ClaimScope> = {}): ClaimScope {
  return {
    citations: ["src-pf", "src-ifab"],
    source: (id) => (Object.hasOwn(SOURCES, id) ? SOURCES[id] : undefined),
    dataset: (key) => (Object.hasOwn(DATASETS, key) ? DATASETS[key] : undefined),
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

  describe("a Premier League rule (08-17)", () => {
    const league = (
      <Rule source="src-ifab" law="Law 3" premierLeague="src-pl">
        <p>If a player is late, the substitute waits.</p>
      </Rule>
    );
    const html = render(league, scope({ citations: ["src-ifab", "src-pl"] }));

    it("puts the neutral Badge and its own chip before the text, the Law date line after it", () => {
      const words = text(html);
      expect(words.startsWith("Premier League rule2If a player is late")).toBe(true);
      expect(words).toContain("Effective from 1 July 2026 · As of 27 November 2026");
      expect(chips(html)).toEqual(["2", "1"]);
      expect(html).toMatch(/data-badge="neutral"[^>]*>Premier League rule</);
      expect(html.indexOf("data-pl-rule")).toBeLessThan(html.indexOf("If a player is late"));
    });

    it("is claim chrome, with no crest, no accent and no new colour", () => {
      const line = html.match(/<p[^>]*data-pl-rule[^>]*>/)?.[0] ?? "";
      expect(line).toContain("data-claim-meta");
      const badge = html.match(/<span[^>]*data-badge="neutral"[^>]*>/)?.[0] ?? "";
      expect(badge).toContain("border-control-border bg-surface-panel text-ink");
      expect(badge).not.toMatch(/accent|#[0-9a-fA-F]{3,6}|rgb/);
      expect(badge).not.toContain("[");
      expect(html).not.toContain("<img");
    });

    it("shows nothing extra for a rule with no League source", () => {
      const plain = render(rule);
      expect(plain).not.toContain("data-pl-rule");
      expect(text(plain)).not.toContain("Premier League rule");
    });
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

// The full spec, and its meta in the cache, as the lesson route loader leaves them (08-01).
const fixture = (await loadLesson("fx-a-goal-in-ten-actions")) as LessonEntry;
await loadLessonMeta("fx-a-goal-in-ten-actions");

describe("regulation template title", () => {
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

describe("Stat", () => {
  const dataScope = scope({ citations: ["data:wyscout/v1-abc", "src-pf"] });

  it("shows an inline value and unit in mono tabular-nums weight 600, then the prose and chip", () => {
    const html = render(
      <StatView status="ready" value="18.4" unit="s" cite="data:wyscout/v1-abc" field="/events/9/t">
        from the first pass to the shot
      </StatView>,
      dataScope,
    );
    const value = html.match(/<span data-stat-value[^>]*>[^<]*<\/span>/)?.[0] ?? "";
    expect(value).toMatch(/font-mono/);
    expect(value).toMatch(/tabular-nums/);
    expect(value).toMatch(/font-semibold/);
    expect(text(value)).toBe("18.4 s");
    expect(text(html)).toBe("18.4 s from the first pass to the shot1");
    expect(html).toContain(
      'aria-label="Source 1: wyscout v1-abc, Pappalardo, L. et al. A public data set. doi:10.1038/s41597-019-0247-7"',
    );
  });

  it("shows … while loading and — when the data is missing or invalid", () => {
    const loading = render(
      <StatView status="loading" unit="s" cite="data:wyscout/v1-abc" />,
      dataScope,
    );
    expect(loading).toMatch(/<span data-stat-value[^>]*aria-busy="true"[^>]*>…/);
    for (const status of ["missing", "invalid", "error"] as const) {
      const html = render(
        <StatView status={status} unit="s" cite="data:wyscout/v1-abc" />,
        dataScope,
      );
      expect(html, status).toMatch(/<span data-stat-value[^>]*>—/);
      expect(statProblem(status)).toBe(
        "Value unavailable: the data file didn’t load. Run npm run data, then reload this page.",
      );
    }
    expect(statProblem("ready")).toBeUndefined();
    expect(statProblem("loading")).toBeUndefined();
  });

  it("starts a data-bound Stat in the loading state with its data chip", () => {
    const html = render(
      <Stat data="wyscout/v1-abc/scene.json#/events/9/t" unit="s" digits="1">
        long
      </Stat>,
      dataScope,
    );
    expect(text(html)).toBe("… long1");
  });

  it("uses the minus sign for a negative registry-sourced value", () => {
    const html = render(<Stat source="src-pf" value="-2.5" unit="m" />, dataScope);
    expect(text(html)).toBe("−2.5 m2");
  });

  it("renders the figure variant through StatCard with the chip after the caption", () => {
    const html = render(
      <Stat variant="figure" source="src-pf" value="18.4" unit="s">
        first pass to shot
      </Stat>,
      dataScope,
    );
    expect(html).toContain("data-stat-card");
    expect(html).toMatch(/<dt[^>]*>first pass to shot<button[^>]*data-source-chip="2"/);
    expect(html).toMatch(/data-stat-figure[^>]*>18.4<span/);
  });
});

describe("SourceLine data items", () => {
  it("credits a data key as Data: {dataset} {version}. Licence: {licence name}.", () => {
    const html = render(<SourceLine citations={["data:wyscout/v1-abc", "src-pf"]} />);
    expect(text(html)).toContain("1Data: wyscout v1-abc. Licence: CC BY 4.0.");
    expect(text(html)).toContain("2Planet Football");
    expect(html).toContain('data-cite="data:wyscout/v1-abc"');
  });

  it("numbers a data chip like its source-line item", () => {
    const html = render(
      <SourceChip cite="data:wyscout/v1-abc" />,
      scope({ citations: ["src-pf", "data:wyscout/v1-abc"] }),
    );
    expect(chips(html)).toEqual(["2"]);
    expect(html).toContain('data-cite="data:wyscout/v1-abc"');
  });
});

describe("Visual scene still", () => {
  const raw = JSON.parse(
    readFileSync(
      join(
        import.meta.dirname,
        "..",
        "..",
        "..",
        "public",
        "data",
        "wyscout",
        "v1-809b8aff1fda",
        "scene-wyscout-2499754-sane-goal.json",
      ),
      "utf8",
    ),
  );
  const parsed = parseScene(raw);
  if (!parsed.ok) throw new Error("fixture scene does not parse");
  const scene = parsed.scene;

  it("picks the last or first frame time", () => {
    expect(stillTime(scene, "end")).toBe(18.97);
    expect(stillTime(scene, "start")).toBe(scene.frames[0]?.t);
  });

  it("renders the pitch at the last frame with the scene's source line and the Notation legend", () => {
    const html = render(<SceneStill scene={scene} at="end" />);
    expect(html).toContain("data-scene-still");
    expect(html).toContain('data-t="18.97"');
    expect(html).toContain("<svg");
    expect(text(html)).toContain("Licence: CC-BY-4.0");
    expect(text(html)).toContain("Notation");
  });
});

describe("Visual authored scene (08-17, D-06)", () => {
  const raw = JSON.parse(
    readFileSync(
      join(import.meta.dirname, "..", "..", "..", "content", "scenes", "kick-off-positions.json"),
      "utf8",
    ),
  );
  const parsed = parseScene(raw);
  if (!parsed.ok) throw new Error("authored scene does not parse");
  const scene = parsed.scene;

  it("shows the Label line instead of a data credit, directly above the legend", () => {
    const html = render(<SceneStill scene={scene} at="end" illustration={<IllustrationLabel />} />);
    const words = text(html);
    expect(ILLUSTRATION_LABEL).toBe("Illustration, not match data.");
    expect(words).toContain("Illustration, not match data.");
    expect(words).not.toContain("Licence:");
    expect(words).not.toContain("Source:");
    expect(html).toContain("data-illustration-label");
    // The Label is the last thing before the legend: nothing sits between them.
    const label = html.indexOf("data-illustration-label");
    expect(label).toBeGreaterThan(html.indexOf("</svg>"));
    expect(label).toBeLessThan(html.indexOf("Notation"));
  });

  it("places the Label with the legend, inside the frame's legend region", () => {
    const html = render(
      <SceneStill
        scene={scene}
        at="end"
        illustration={<IllustrationLabel />}
        placeLegend={(legend) => <aside data-legend-region>{legend}</aside>}
      />,
    );
    expect(html).toContain('<aside data-legend-region="true"><p data-illustration-label="true"');
  });

  it("a catalog scene still shows its data credit and no Label", () => {
    const catalog = JSON.parse(
      readFileSync(
        join(
          import.meta.dirname,
          "..",
          "..",
          "..",
          "public",
          "data",
          "wyscout",
          "v1-809b8aff1fda",
          "scene-wyscout-2499754-sane-goal.json",
        ),
        "utf8",
      ),
    );
    const open = parseScene(catalog);
    if (!open.ok) throw new Error("catalog scene does not parse");
    const html = render(<SceneStill scene={open.scene} at="end" />);
    expect(text(html)).toContain("Licence: CC-BY-4.0");
    expect(text(html)).not.toContain("Illustration, not match data.");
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
