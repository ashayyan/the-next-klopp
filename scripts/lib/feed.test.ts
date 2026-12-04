// Feed helper tests (FEED-01, T-14-01): the route table and the internal-href check.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { hrefIsRoute, routePatterns } from "./feed.ts";

const SOURCE = `
    { path: "/", lazy: x },
    { path: "/learn/:lessonId", lazy: x },
    { path: "/tracks/:trackId/:partId/chapters/:chapterEndId/wrap", lazy: x },
    {
      path: "/whats-new",
    },
    routes.push({
      path: "/dev/pitch",
    });
    routes.push({
      path: "*",
    });
`;

describe("routePatterns", () => {
  it("lists literal study routes and drops dev routes and the catch-all", () => {
    expect(routePatterns(SOURCE)).toEqual([
      "/",
      "/learn/:lessonId",
      "/tracks/:trackId/:partId/chapters/:chapterEndId/wrap",
      "/whats-new",
    ]);
  });

  it("reads the real route table", () => {
    const real = routePatterns(readFileSync("src/routes.ts", "utf8"));
    expect(real).toContain("/whats-new");
    expect(real).toContain("/tracks/:trackId/:chapterId");
    expect(real.some((p) => p.startsWith("/dev"))).toBe(false);
  });

  it("finds only absolute paths, so no relative child route is read as a top-level one", () => {
    for (const pattern of routePatterns(readFileSync("src/routes.ts", "utf8")))
      expect(pattern.startsWith("/")).toBe(true);
  });
});

describe("hrefIsRoute", () => {
  const patterns = routePatterns(SOURCE);
  it("accepts a fixed route, a parameter route, a query and a fragment", () => {
    expect(hrefIsRoute("/", patterns)).toBe(true);
    expect(hrefIsRoute("/whats-new", patterns)).toBe(true);
    expect(hrefIsRoute("/learn/pitch-dimensions", patterns)).toBe(true);
    expect(hrefIsRoute("/learn/pitch-dimensions?step=2#top", patterns)).toBe(true);
  });

  it("rejects unknown paths, an empty parameter, extra segments and a trailing slash", () => {
    expect(hrefIsRoute("/nope", patterns)).toBe(false);
    expect(hrefIsRoute("/learn/", patterns)).toBe(false);
    expect(hrefIsRoute("/learn/a/b", patterns)).toBe(false);
    expect(hrefIsRoute("/whats-new/", patterns)).toBe(false);
  });

  it("rejects dev routes, external links and protocol tricks", () => {
    expect(hrefIsRoute("/dev/pitch", patterns)).toBe(false);
    expect(hrefIsRoute("https://example.com/whats-new", patterns)).toBe(false);
    expect(hrefIsRoute("//example.com/whats-new", patterns)).toBe(false);
    expect(hrefIsRoute("javascript:alert(1)", patterns)).toBe(false);
    expect(hrefIsRoute("/\\example.com", patterns)).toBe(false);
    expect(hrefIsRoute("whats-new", patterns)).toBe(false);
  });
});
