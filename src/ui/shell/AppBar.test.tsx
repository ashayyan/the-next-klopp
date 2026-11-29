// @vitest-environment node
// AppBar (05-UI-SPEC "App bar"): skip link first, wordmark, nav "Main" with the current page marked,
// the Theme menu, the narrow Menu and the dev-only "Drafts visible" badge.
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AppBar } from "./AppBar.tsx";

const render = (node: React.ReactNode) => renderToStaticMarkup(<MemoryRouter>{node}</MemoryRouter>);

afterEach(() => vi.unstubAllEnvs());

describe("AppBar", () => {
  it("puts the skip link first, aimed at the main region", () => {
    const html = render(<AppBar />);
    const firstFocusable = /<(a|button)\b[^>]*>/.exec(html);
    expect(firstFocusable?.[0]).toContain('href="#content"');
    expect(html).toMatch(/<a[^>]*href="#content"[^>]*>Skip to content<\/a>/);
  });

  it("has the header and nav Main landmarks and a wordmark link to /", () => {
    const html = render(<AppBar />);
    expect(html).toContain("<header");
    expect(html).toMatch(/<nav[^>]*aria-label="Main"/);
    expect(html).toMatch(/<a[^>]*href="\/"[^>]*>The Next Klopp<\/a>/);
  });

  it("lists Tracks, Progress and What\u2019s new links, in that order", () => {
    const html = render(<AppBar />);
    expect(html).toMatch(/<a[^>]*href="\/tracks"[^>]*>Tracks<\/a>/);
    expect(html).toMatch(/<a[^>]*href="\/progress"[^>]*>Progress<\/a>/);
    expect(html.indexOf('href="/tracks"')).toBeLessThan(html.indexOf('href="/progress"'));
    expect(html.indexOf('href="/progress"')).toBeLessThan(html.indexOf('href="/whats-new"'));
    expect(html).toMatch(/<a[^>]*href="\/whats-new"[^>]*>What\u2019s new<\/a>/);
  });

  it("marks only the current page with aria-current=page, never in the accent colour", () => {
    const html = render(<AppBar current="tracks" />);
    expect(html.split('aria-current="page"')).toHaveLength(2);
    const current = /<a[^>]*aria-current="page"[^>]*>/.exec(html)?.[0] ?? "";
    expect(current).toContain('href="/tracks"');
    expect(current).toContain("font-semibold");
    expect(current).not.toContain("accent");
    expect(render(<AppBar />)).not.toContain('aria-current="page"');
  });

  it("offers the Theme menu from 768 px and one Menu button below", () => {
    const html = render(<AppBar />);
    expect(html).toMatch(/<button[^>]*aria-label="Theme"/);
    expect(html).toMatch(/<button[^>]*aria-label="Menu"/);
  });

  it("shows the Drafts visible badge in the dev build only", () => {
    vi.stubEnv("DEV", true);
    expect(render(<AppBar />)).toContain("Drafts visible");
    vi.stubEnv("DEV", false);
    expect(render(<AppBar />)).not.toContain("Drafts visible");
  });
});
