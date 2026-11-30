// The real `virtual:tnk-start` load hook, driven against the repository's own content: the PFSA list
// follows its own status, not the placement file's (ADR 0020). start.test.ts proves buildStartData
// takes two flags; this proves the plugin passes each file's own status through (07 validation audit).
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { lessonsPlugin, START_VIRTUAL_ID } from "./vite-plugin.ts";

const ROOT = resolve(import.meta.dirname, "..", "..", "..");
const readJson = (rel: string) =>
  JSON.parse(readFileSync(join(ROOT, ...rel.split("/")), "utf8")) as Record<string, unknown>;

const placement = readJson("content/placement/placement.json") as {
  status: string;
  parts: { items: { id: string }[] }[];
};
const pfsa = readJson("content/pfsa/pfsa.json") as {
  status: string;
  courses: { name: string }[];
};

const saved = process.env.VITE_INCLUDE_FIXTURES;
afterEach(() => {
  if (saved === undefined) delete process.env.VITE_INCLUDE_FIXTURES;
  else process.env.VITE_INCLUDE_FIXTURES = saved;
});

function startModule(command: "build" | "serve", fixtures: boolean): string {
  if (fixtures) process.env.VITE_INCLUDE_FIXTURES = "1";
  else delete process.env.VITE_INCLUDE_FIXTURES;
  const plugin = lessonsPlugin();
  // biome-ignore lint/suspicious/noExplicitAny: a Vite hook called with only the fields it reads
  const call = (hook: unknown, ...args: unknown[]) => (hook as any).call({}, ...args);
  call(plugin.configResolved, { root: ROOT, command, mode: "production" });
  const id = call(plugin.resolveId, START_VIRTUAL_ID) as string;
  return call(plugin.load, id) as string;
}

describe("the Start Here module of a study build", () => {
  it("carries placement items only while placement is shipped", () => {
    const text = startModule("build", false);
    const firstItem = placement.parts[0]?.items[0]?.id as string;
    expect(text.includes(firstItem)).toBe(placement.status === "shipped");
  });

  it("carries PFSA course names only while the PFSA list itself is shipped", () => {
    const text = startModule("build", false);
    for (const course of pfsa.courses) {
      expect(text.includes(course.name), course.name).toBe(pfsa.status === "shipped");
    }
  });

  it("includes both drafts in a fixtures build", () => {
    const text = startModule("build", true);
    expect(text).toContain(placement.parts[0]?.items[0]?.id);
    for (const course of pfsa.courses) expect(text).toContain(course.name);
  });
});
