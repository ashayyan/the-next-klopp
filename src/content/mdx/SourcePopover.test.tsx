// The source popover links only to an allowed http(s) URL (security audit 07, SourcePopover
// warning): a registry entry with any other scheme renders no link at all.
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";
import { type PopoverEntry, SourcePopover } from "./SourcePopover.tsx";

const base: PopoverEntry = {
  publisher: "IFAB",
  type: "regulation",
  licence: null,
  checked: "2026-11-30",
};

function render(entry: PopoverEntry): string {
  return renderToStaticMarkup(
    <MemoryRouter>
      <SourcePopover entry={entry} />
    </MemoryRouter>,
  );
}

describe("SourcePopover link", () => {
  it("links an https source", () => {
    expect(render({ ...base, url: "https://www.theifab.com/laws" })).toContain(
      'href="https://www.theifab.com/laws"',
    );
  });

  it("renders no link for a javascript: URL", () => {
    const html = render({ ...base, url: "javascript:alert(1)" });
    expect(html).not.toContain("href=");
    expect(html).not.toContain("Open the source");
  });
});
