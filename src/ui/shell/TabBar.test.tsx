// @vitest-environment node
// The phone tab bar (PH-02, DESIGN.md §5 "Shell", STYLE.md §6): four destinations of the app bar as
// links with visible names in a named navigation, 64 px tall, the current one marked, safe-area
// padding, hidden from 768 px.
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";
import { TABS, TabBarNav } from "./TabBar.tsx";

const render = (current?: string) =>
  renderToStaticMarkup(
    <MemoryRouter>
      <TabBarNav current={current} />
    </MemoryRouter>,
  );

describe("TabBar", () => {
  it("lists Home, Tracks, Watch Gym and Progress as links in nav Sections", () => {
    const html = render();
    expect(html).toMatch(/<nav[^>]*aria-label="Sections"/);
    expect(TABS.map((t) => t.label)).toEqual(["Home", "Tracks", "Watch Gym", "Progress"]);
    for (const tab of TABS) {
      expect(html).toMatch(
        new RegExp(`<a[^>]*href="${tab.href}"[^>]*>.*?<span>${tab.label}</span></a>`),
      );
    }
  });

  it("marks only the current tab and never uses the accent", () => {
    const html = render("tracks");
    expect(html.match(/aria-current="page"/g)).toHaveLength(1);
    expect(html).toMatch(/<a[^>]*aria-current="page"[^>]*data-tab="tracks"/);
    expect(html).not.toContain("accent");
  });

  it("is a 64 px target in the thumb zone, padded by the safe areas and hidden from 768 px", () => {
    const html = render("home");
    expect(html).toContain("min-h-16");
    expect(html).toContain("bottom-0");
    expect(html).toContain("pb-[env(safe-area-inset-bottom)]");
    expect(html).toContain("pl-[env(safe-area-inset-left)]");
    expect(html).toContain("md:hidden");
    // Every icon is decorative; the visible label names the link.
    expect(html.match(/<svg[^>]*aria-hidden="true"/g)).toHaveLength(TABS.length);
  });
});
