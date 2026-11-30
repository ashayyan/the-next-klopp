// @vitest-environment node
// The shell footer (07-16, D-14): the three links in order, the tour link only when that lesson is in
// the build, and a guard (on the pattern of src/progress/lazy-imports.test.ts: read the sources, strip
// the comments) that fails a shell page which renders the AppBar without the ShellFooter. The one
// exemption is named below with its reason; a stale exemption fails too, so the list cannot rot.
import { readdirSync, readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";

const TOUR = { id: "how-the-app-works", title: "How this app works" };
const state = vi.hoisted(() => ({ tour: null as { id: string; title: string } | null }));
vi.mock("../../content/lessons.ts", () => ({
  get appTour() {
    return state.tour;
  },
}));

import { FOOTER_EXEMPT, footerProblems, ROUTES, rendersFooter } from "./footerGuard.ts";
import { footerLinks, ShellFooter } from "./ShellFooter.tsx";

/** Every non-test source file under src/routes, keyed by repo-relative path. */
function routeSources(): Record<string, string> {
  const out: Record<string, string> = {};
  for (const p of readdirSync(ROUTES, { recursive: true, encoding: "utf8" })) {
    const rel = p.replaceAll("\\", "/");
    if (!/\.tsx?$/.test(rel) || /\.test\.tsx?$/.test(rel) || rel.endsWith(".d.ts")) continue;
    out[`${ROUTES}/${rel}`] = readFileSync(`${ROUTES}/${rel}`, "utf8");
  }
  return out;
}

const render = () =>
  renderToStaticMarkup(
    <MemoryRouter>
      <ShellFooter />
    </MemoryRouter>,
  );
const links = (html: string) =>
  [...html.matchAll(/<a[^>]*href="([^"]+)"[^>]*>([^<]*)<\/a>/g)].map((m) => [m[2], m[1]]);

describe("ShellFooter", () => {
  beforeEach(() => {
    state.tour = null;
  });

  it("shows the goals page and the Role Map when the tour lesson is not in the build", () => {
    expect(links(render())).toEqual([
      ["Your goals", "/goals"],
      ["Role Map", "/roles"],
    ]);
  });

  it("leaves out the one link a page already offers as its primary", () => {
    state.tour = TOUR;
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <ShellFooter omit="/learn/how-the-app-works" />
      </MemoryRouter>,
    );
    expect(links(html)).toEqual([
      ["Your goals", "/goals"],
      ["Role Map", "/roles"],
    ]);
  });

  it("shows three links in order when the tour lesson is in the build", () => {
    state.tour = TOUR;
    expect(links(render())).toEqual([
      ["How this app works", "/learn/how-the-app-works"],
      ["Your goals", "/goals"],
      ["Role Map", "/roles"],
    ]);
  });

  it("is a footer with a rule above, links 24 px apart and no copyright, social link or dot", () => {
    const html = render();
    expect(html).toMatch(/^<footer[^>]*data-shell-footer/);
    expect(html).toContain("border-t");
    expect(html).toContain("gap-x-6");
    expect(html).not.toMatch(/©|copyright|·|twitter|github/i);
    expect(html).not.toContain("<img");
    // Each link is a 44 px target, 8 px or more from the next when the row wraps.
    expect(html.match(/min-h-11/g)).toHaveLength(2);
    expect(html).toContain("gap-y-2");
  });

  it("builds the link list from the lesson ids alone", () => {
    expect(footerLinks(null).map((l) => l.label)).toEqual(["Your goals", "Role Map"]);
    expect(footerLinks(TOUR).map((l) => l.label)).toEqual([
      "How this app works",
      "Your goals",
      "Role Map",
    ]);
  });
});

describe("footer guard (D-14)", () => {
  const page = '<><AppBar current="tracks" /><main id="content"></main><ShellFooter /></>';

  it("finds the route sources, the exempt path among them", () => {
    const sources = routeSources();
    expect(Object.keys(sources).length).toBeGreaterThan(15);
    expect(Object.keys(sources)).toContain("src/routes/route-error.tsx");
  });

  it("every page under src/routes that renders AppBar also renders ShellFooter, except the named exemption", () => {
    const problems = footerProblems(routeSources());
    expect(problems, problems.join("\n")).toEqual([]);
  });

  it("exempts only the route error boundary, with a reason", () => {
    expect(Object.keys(FOOTER_EXEMPT)).toEqual(["src/routes/route-error.tsx"]);
    expect(FOOTER_EXEMPT["src/routes/route-error.tsx"]).toContain("error boundary of every route");
  });

  it("no lesson page renders the footer", () => {
    const lessonPages = Object.keys(routeSources()).filter((p) =>
      p.startsWith("src/routes/learn/"),
    );
    expect(lessonPages.length).toBeGreaterThan(0);
    expect(lessonPages.filter((p) => rendersFooter(routeSources()[p] ?? ""))).toEqual([]);
  });

  it("self-test: a planted page with the AppBar and no footer is reported", () => {
    const sources = { ...routeSources(), "src/routes/planted.tsx": "<><AppBar /><main></main></>" };
    expect(footerProblems(sources)).toEqual([
      "src/routes/planted.tsx: renders AppBar without ShellFooter",
    ]);
  });

  it("self-test: a page that renders both, and a page with neither, pass", () => {
    expect(
      footerProblems({ "src/routes/a.tsx": page, "src/routes/b.tsx": "<main />" }, {}),
    ).toEqual([]);
  });

  it("self-test: a footer or AppBar named only in a comment does not count", () => {
    const commented = "// <ShellFooter />\n/* <ShellFooter /> */\n<><AppBar /><main></main></>";
    expect(footerProblems({ "src/routes/c.tsx": commented }, {})).toEqual([
      "src/routes/c.tsx: renders AppBar without ShellFooter",
    ]);
    expect(footerProblems({ "src/routes/d.tsx": "// <AppBar />\n<main />" }, {})).toEqual([]);
  });

  it("self-test: an exempt path that no longer exists fails, naming the path", () => {
    expect(footerProblems({}, { "src/routes/gone.tsx": "reason" })).toEqual([
      "src/routes/gone.tsx: is exempt from the footer but does not exist; remove it from FOOTER_EXEMPT",
    ]);
  });

  it("self-test: an exempt path that no longer renders AppBar, or now has the footer, fails", () => {
    const exempt = { "src/routes/e.tsx": "reason" };
    expect(footerProblems({ "src/routes/e.tsx": "<main />" }, exempt)).toEqual([
      "src/routes/e.tsx: is exempt from the footer but no longer renders AppBar; remove it from FOOTER_EXEMPT",
    ]);
    expect(footerProblems({ "src/routes/e.tsx": page }, exempt)).toEqual([
      "src/routes/e.tsx: is exempt from the footer but renders ShellFooter; remove it from FOOTER_EXEMPT",
    ]);
  });

  it("self-test: a lesson page that renders the footer is reported", () => {
    expect(footerProblems({ "src/routes/learn/LessonPage.tsx": "<ShellFooter />" }, {})).toEqual([
      "src/routes/learn/LessonPage.tsx: a lesson page must not render ShellFooter",
    ]);
  });
});
