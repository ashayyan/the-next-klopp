// @vitest-environment node
// `npm run feedback:import` (06-04, D-21): brings the confusion notes of a progress export into
// feedback/<YYYY-MM>.jsonl once. Temp folders only; the real feedback/ is never touched.
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { buildProfile } from "../src/progress/profiles/build.ts";
import type { FeedbackRow } from "../src/progress/schema.ts";
import { main } from "./feedback-import.ts";

const note = (id: number, createdAt: string, text: string): FeedbackRow => ({
  id,
  createdAt,
  route: "/learn/fx-pitch-tools",
  lessonId: "fx-pitch-tools",
  stepId: "see-the-pitch",
  focus: false,
  theme: "system",
  viewportWidth: 1280,
  appVersion: "0.0.0",
  note: text,
});

let work: string;
let out: string[];
let err: string[];

beforeEach(() => {
  work = mkdtempSync(join(tmpdir(), "tnk-feedback-import-"));
  out = [];
  err = [];
  vi.spyOn(console, "log").mockImplementation((line: string) => void out.push(String(line)));
  vi.spyOn(console, "error").mockImplementation((line: string) => void err.push(String(line)));
});
afterEach(() => {
  vi.restoreAllMocks();
  rmSync(work, { recursive: true, force: true });
});

async function writeExport(rows: FeedbackRow[]): Promise<string> {
  const path = join(work, "export.json");
  writeFileSync(path, JSON.stringify(await buildProfile({ feedback: rows })));
  return path;
}

const lines = (month: string) =>
  readFileSync(join(work, "feedback", `${month}.jsonl`), "utf8")
    .split("\n")
    .filter(Boolean);

describe("feedback:import", () => {
  it("adds the feedback rows to the right month files and says so", async () => {
    const file = await writeExport([
      note(1, "2026-11-30T10:00:00.000Z", "first"),
      note(2, "2026-12-02T10:00:00.000Z", "second"),
    ]);
    const code = main([file, "--dir", join(work, "feedback")]);
    expect(code).toBe(0);
    expect(out).toEqual([
      "feedback:import: added 1 note to feedback/2026-11.jsonl; 0 were already there.",
      "feedback:import: added 1 note to feedback/2026-12.jsonl; 0 were already there.",
    ]);
    expect(lines("2026-11").map((l) => JSON.parse(l).note)).toEqual(["first"]);
    expect(lines("2026-12").map((l) => JSON.parse(l).note)).toEqual(["second"]);
  });

  it("adds two notes of one month and reports a repeat as already there", async () => {
    const file = await writeExport([
      note(1, "2026-12-02T10:00:00.000Z", "a"),
      note(2, "2026-12-03T10:00:00.000Z", "b"),
    ]);
    const dir = join(work, "feedback");
    expect(main([file, "--dir", dir])).toBe(0);
    expect(out.at(-1)).toBe(
      "feedback:import: added 2 notes to feedback/2026-12.jsonl; 0 were already there.",
    );
    expect(main([file, "--dir", dir])).toBe(0);
    expect(out.at(-1)).toBe(
      "feedback:import: added 0 notes to feedback/2026-12.jsonl; 2 were already there.",
    );
    expect(lines("2026-12")).toHaveLength(2);
  });

  it("skips a note the endpoint already wrote and adds only the new one", async () => {
    const dir = join(work, "feedback");
    const first = note(1, "2026-12-02T10:00:00.000Z", "already");
    main([await writeExport([first]), "--dir", dir]);
    const file = await writeExport([first, note(2, "2026-12-04T10:00:00.000Z", "new")]);
    expect(main([file, "--dir", dir])).toBe(0);
    expect(out.at(-1)).toBe(
      "feedback:import: added 1 note to feedback/2026-12.jsonl; 1 was already there.",
    );
    expect(lines("2026-12").map((l) => JSON.parse(l).note)).toEqual(["already", "new"]);
  });

  it("keeps a note with a newline on one escaped line", async () => {
    const file = await writeExport([note(1, "2026-12-02T10:00:00.000Z", "one\ntwo")]);
    main([file, "--dir", join(work, "feedback")]);
    expect(lines("2026-12")).toHaveLength(1);
  });

  it("writes nothing for an export with no notes", async () => {
    const file = await writeExport([]);
    expect(main([file, "--dir", join(work, "feedback")])).toBe(0);
    expect(out).toEqual(["feedback:import: added 0 notes; 0 were already there."]);
    expect(readdirSync(work)).toEqual(["export.json"]);
  });

  it("exits 1 with the fixed line for a file that is not an export", () => {
    const file = join(work, "other.json");
    writeFileSync(file, JSON.stringify({ hello: "world" }));
    expect(main([file, "--dir", join(work, "feedback")])).toBe(1);
    expect(err).toEqual([
      `feedback:import: ${file} is not a The Next Klopp progress export. Export again from the Progress page, then run this again.`,
    ]);
    const text = join(work, "text.json");
    writeFileSync(text, "not json at all");
    expect(main([text, "--dir", join(work, "feedback")])).toBe(1);
  });

  it("exits 2 for no argument, an unknown flag, a missing --dir value or an unreadable file", () => {
    expect(main([])).toBe(2);
    expect(main(["--nope"])).toBe(2);
    expect(main(["a.json", "b.json"])).toBe(2);
    expect(main(["a.json", "--dir"])).toBe(2);
    expect(main([join(work, "missing.json")])).toBe(2);
    expect(readdirSync(work)).toEqual([]);
  });
});
