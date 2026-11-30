// @vitest-environment node
// AppBar (05-UI-SPEC "App bar"): skip link first, wordmark, nav "Main" with the current page marked,
// the Theme menu, the narrow Menu and the dev-only "Drafts visible" badge.
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AppBar } from "./AppBar.tsx";

const render = (node: React.ReactNode) => renderToStaticMarkup(<MemoryRouter>{node}</MemoryRouter>);

// The static markup escapes the apostrophe.
const CONFUSION_LABEL = 'aria-label="I&#x27;m confused here"';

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

  it("puts I'm confused here after the links and before the Theme menu (06-04)", () => {
    const html = render(<AppBar />);
    const at = (needle: string) => html.indexOf(needle);
    const confusion = at(CONFUSION_LABEL);
    expect(at('href="/whats-new"')).toBeGreaterThan(-1);
    expect(at('href="/whats-new"')).toBeLessThan(confusion);
    expect(confusion).toBeLessThan(at('aria-label="Theme"'));
  });

  it("shows the confusion button once as a 44 px target with the words only in the name below 1024 px (08-23)", () => {
    const html = render(<AppBar />);
    const trigger = /<button[^>]*aria-label="I&#x27;m confused here"[^>]*>[\s\S]*?<\/button>/.exec(
      html,
    );
    expect(html.split(CONFUSION_LABEL)).toHaveLength(2);
    expect(trigger?.[0]).toContain("min-h-11");
    expect(trigger?.[0]).toContain("min-w-11");
    // 08-23: at 768 px the four links and the wordmark fill the bar, so the words join the icon from 1024 px.
    expect(trigger?.[0]).toMatch(/<span class="max-lg:sr-only">I&#x27;m confused here<\/span>/);
    expect(trigger?.[0]).toContain("lg:px-3");
  });

  it("puts the confusion button before Menu below 768 px", () => {
    const html = render(<AppBar />);
    expect(html.indexOf(CONFUSION_LABEL)).toBeLessThan(html.indexOf('aria-label="Menu"'));
  });

  it("shows the Drafts visible badge in the dev build only", () => {
    vi.stubEnv("DEV", true);
    expect(render(<AppBar />)).toContain("Drafts visible");
    vi.stubEnv("DEV", false);
    expect(render(<AppBar />)).not.toContain("Drafts visible");
  });
});
