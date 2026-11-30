// @vitest-environment node
// ListRow (05-UI-SPEC "Tracks"): a link row is one focusable link; a plain row is neither a link
// nor focusable; rows sit in an ordered list with a 1 px control-border rule between them.
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";
import { Badge } from "../lesson/Badge.tsx";
import { ListRow, RowList } from "./ListRow.tsx";

const render = (node: React.ReactNode) => renderToStaticMarkup(<MemoryRouter>{node}</MemoryRouter>);

describe("ListRow", () => {
  it("makes the whole row one link with the title and the meta line inside", () => {
    const html = render(
      <RowList>
        <ListRow to="/tracks/t00-start-here" title="Start here" meta="Track 0. 2 lessons ready." />
      </RowList>,
    );
    expect(html.split("<a ")).toHaveLength(2);
    expect(html).toMatch(
      /<a[^>]*href="\/tracks\/t00-start-here"[^>]*>.*Start here.*Track 0\. 2 lessons ready\..*<\/a>/,
    );
    expect(html).toContain("min-h-11");
    expect(html).toContain("py-2");
    expect(html).toContain("hov:bg-surface-panel");
    expect(html).toContain("fv:outline-focus-ring");
  });

  it("describes a link row with words only a screen reader hears (08-13)", () => {
    const html = render(
      <RowList>
        <ListRow to="/watch-gym/a" title="A clip" description="Not played yet" />
      </RowList>,
    );
    const id = /aria-describedby="([^"]+)"/.exec(html)?.[1];
    expect(id).toBeTruthy();
    expect(html).toMatch(new RegExp(`<span id="${id}" class="sr-only">Not played yet</span>`));
    const bare = render(
      <RowList>
        <ListRow to="/watch-gym/a" title="A clip" />
      </RowList>,
    );
    expect(bare).not.toContain("aria-describedby");
  });

  it("renders a plain row with no link, no tabindex and no button", () => {
    const html = render(
      <RowList>
        <ListRow title="The game" meta="Track 1" muted />
      </RowList>,
    );
    expect(html).not.toContain("<a");
    expect(html).not.toContain("tabindex");
    expect(html).not.toContain("<button");
    expect(html).toContain("text-ink-muted");
    expect(html).toContain("The game");
    expect(html).toContain('data-list-row="plain"');
  });

  it("shows badges after the meta text", () => {
    const html = render(
      <RowList>
        <ListRow
          to="/learn/a"
          title="A lesson"
          meta="About 7 min"
          badges={<Badge kind="new">New</Badge>}
        />
      </RowList>,
    );
    expect(html.indexOf("About 7 min")).toBeLessThan(html.indexOf("New</span>"));
    expect(html).toContain('data-badge="new"');
  });

  it("puts the rows in an ordered list with a 1 px control-border rule between them", () => {
    const html = render(
      <RowList>
        <ListRow title="One" />
        <ListRow title="Two" />
      </RowList>,
    );
    expect(html).toMatch(/^<ol[^>]*divide-y[^>]*divide-control-border/);
    expect(html.split("<li")).toHaveLength(3);
  });

  it("is never a card and never uses the accent", () => {
    const html = render(
      <RowList>
        <ListRow to="/x" title="X" meta="m" />
      </RowList>,
    );
    expect(html).not.toContain("accent");
    expect(html).not.toContain("shadow");
    expect(html).not.toContain("rounded");
  });
});
