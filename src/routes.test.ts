import { describe, expect, it } from "vitest";
import { buildRoutes } from "./routes.ts";

describe("buildRoutes", () => {
  it("includes the /dev routes in the dev build", () => {
    const paths = buildRoutes({ includeDev: true }).map((route) => route.path);
    expect(paths).toEqual([
      "/",
      "/learn/:lessonId",
      "/tracks",
      "/tracks/:trackId",
      "/tracks/:trackId/:chapterId",
      "/tracks/:trackId/:partId/chapters/:chapterEndId/wrap",
      "/progress",
      "/review",
      "/session",
      "/start/placement",
      "/start/placement/map",
      "/start/placement/:partId",
      "/roles",
      "/goals",
      "/watch-gym",
      "/watch-gym/own-clip",
      "/watch-gym/:missionId",
      "/whats-new",
      "/dev",
      "/dev/pitch",
      "/dev/review-fixture",
      "/dev/directions",
      "/dev/directions/:id/:screen",
      "/dev/gallery",
      "/dev/gallery/:primitiveId",
      "*",
    ]);
  });

  it("leaves /dev out of the study build", () => {
    const paths = buildRoutes({ includeDev: false }).map((route) => route.path);
    expect(paths).toEqual([
      "/",
      "/learn/:lessonId",
      "/tracks",
      "/tracks/:trackId",
      "/tracks/:trackId/:chapterId",
      "/tracks/:trackId/:partId/chapters/:chapterEndId/wrap",
      "/progress",
      "/review",
      "/session",
      "/start/placement",
      "/start/placement/map",
      "/start/placement/:partId",
      "/roles",
      "/goals",
      "/watch-gym",
      "/watch-gym/own-clip",
      "/watch-gym/:missionId",
      "/whats-new",
      "*",
    ]);
  });

  it("gives /tracks/:trackId a loader, for Track 0's lesson progress and placement row (07-16)", async () => {
    const route = buildRoutes({ includeDev: false }).find((x) => x.path === "/tracks/:trackId");
    const lazy = route?.lazy as (() => Promise<{ loader?: unknown }>) | undefined;
    expect(lazy).toBeTypeOf("function");
    const resolved = await (lazy as () => Promise<{ loader?: unknown }>)();
    expect(resolved.loader).toBeTypeOf("function");
  });

  it("resolves every lazy route to a component function", async () => {
    for (const route of buildRoutes({ includeDev: true })) {
      expect(route.lazy, `route ${route.path} has lazy`).toBeTypeOf("function");
      const lazy = route.lazy as () => Promise<{ Component?: unknown }>;
      const resolved = await lazy();
      expect(resolved.Component, `route ${route.path} Component`).toBeTypeOf("function");
    }
  });

  it("gives the Watch Gym clip route a loader that sends an unknown id to the list (T-08-18)", async () => {
    const route = buildRoutes({ includeDev: false }).find(
      (r) => r.path === "/watch-gym/:missionId",
    );
    const lazy = route?.lazy as () => Promise<{
      loader?: (args: { params: Record<string, string> }) => Promise<unknown>;
    }>;
    const { loader } = await lazy();
    expect(loader).toBeTypeOf("function");
    const answer = await loader?.({ params: { missionId: "../no-such-clip" } });
    expect(answer).toBeInstanceOf(Response);
    expect((answer as Response).headers.get("Location")).toBe("/watch-gym?missing=1");
  });

  it("declares /watch-gym/own-clip before /watch-gym/:missionId and gives it a lazy page without a loader (08-18)", async () => {
    const paths = buildRoutes({ includeDev: false }).map((r) => r.path);
    expect(paths.indexOf("/watch-gym/own-clip")).toBeGreaterThan(-1);
    expect(paths.indexOf("/watch-gym/own-clip")).toBeLessThan(
      paths.indexOf("/watch-gym/:missionId"),
    );
    const route = buildRoutes({ includeDev: false }).find((r) => r.path === "/watch-gym/own-clip");
    const lazy = route?.lazy as () => Promise<{ Component?: unknown; loader?: unknown }>;
    const mod = await lazy();
    expect(mod.Component).toBeTypeOf("function");
    expect(mod.loader).toBeUndefined();
  });

  it("gives the chapter wrap-up route a lazy page and a loader (08-22)", async () => {
    const route = buildRoutes({ includeDev: false }).find(
      (r) => r.path === "/tracks/:trackId/:partId/chapters/:chapterEndId/wrap",
    );
    const lazy = route?.lazy as () => Promise<{ Component?: unknown; loader?: unknown }>;
    const mod = await lazy();
    expect(mod.Component).toBeTypeOf("function");
    expect(mod.loader).toBeTypeOf("function");
  });

  it("gives the home route a loader that reads the progress snapshot", async () => {
    const route = buildRoutes({ includeDev: false }).find((r) => r.path === "/");
    const lazy = route?.lazy as () => Promise<{ loader?: unknown }>;
    expect((await lazy()).loader).toBeTypeOf("function");
  });

  it("gives the session route a loader that picks the short session", async () => {
    const route = buildRoutes({ includeDev: false }).find((r) => r.path === "/session");
    const lazy = route?.lazy as () => Promise<{ loader?: unknown }>;
    expect((await lazy()).loader).toBeTypeOf("function");
  });

  it("gives the review route a loader that builds today's queue", async () => {
    const route = buildRoutes({ includeDev: false }).find((r) => r.path === "/review");
    const lazy = route?.lazy as () => Promise<{ loader?: unknown }>;
    expect((await lazy()).loader).toBeTypeOf("function");
  });

  it("gives the lesson route a loader that reads the saved screen, and revalidates per lesson only", async () => {
    const route = buildRoutes({ includeDev: false }).find((r) => r.path === "/learn/:lessonId");
    const lazy = route?.lazy as () => Promise<{
      loader?: unknown;
      shouldRevalidate?: (args: { currentParams: object; nextParams: object }) => boolean;
    }>;
    const resolved = await lazy();
    expect(resolved.loader).toBeTypeOf("function");
    expect(
      resolved.shouldRevalidate?.({
        currentParams: { lessonId: "a" },
        nextParams: { lessonId: "a" },
      }),
    ).toBe(false);
    expect(
      resolved.shouldRevalidate?.({
        currentParams: { lessonId: "a" },
        nextParams: { lessonId: "b" },
      }),
    ).toBe(true);
  });
});
