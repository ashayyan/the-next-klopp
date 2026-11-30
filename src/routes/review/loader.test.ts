// @vitest-environment node
// The review loader when a lesson spec chunk fails to load (WR-B-03): the failure reaches the route
// error boundary, which offers "Reload page". It is never read as "No reviews today".
import "fake-indexeddb/auto";
import { describe, expect, it, vi } from "vitest";

vi.mock("../../content/lessons.ts", async (original) => ({
  ...(await original<typeof import("../../content/lessons.ts")>()),
  loadLessons: vi.fn(async () => {
    throw new Error("Failed to fetch dynamically imported module");
  }),
}));

import { loader } from "./ReviewPage.tsx";

describe("review loader", () => {
  it("lets a failed spec chunk reject instead of returning an empty queue", async () => {
    const args = { request: new Request("http://localhost/review"), params: {} };
    await expect(loader(args as Parameters<typeof loader>[0])).rejects.toThrow("Failed to fetch");
  });
});
