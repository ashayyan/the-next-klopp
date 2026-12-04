// Phase 3 Nyquist gaps: PIPE-02 (one npm script runs the pipeline on Windows, no make) and the CI
// half of PIPE-03 (the size/licence gates actually run in CI, after a real build).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const pkg = JSON.parse(readFileSync("package.json", "utf8")) as { scripts: Record<string, string> };
const pyproject = readFileSync("pipeline/pyproject.toml", "utf8");
const cli = readFileSync("pipeline/src/klopp_pipeline/cli.py", "utf8");
const ci = readFileSync(".github/workflows/ci.yml", "utf8").replace(/\r\n/g, "\n");

// Split the `jobs:` map into { jobName: body } on two-space job keys.
function jobs(yml: string): Record<string, string> {
  const body = yml.slice(yml.indexOf("\njobs:\n") + 7);
  const out: Record<string, string> = {};
  let name = "";
  for (const line of body.split("\n")) {
    const m = /^ {2}([A-Za-z0-9_-]+):\s*$/.exec(line);
    if (m) {
      name = m[1] ?? "";
      out[name] = "";
    } else if (name) out[name] += `${line}\n`;
  }
  return out;
}

describe("PIPE-02: one npm script runs the whole pipeline", () => {
  it("npm run data calls the locked uv project's run-all, with no make and no shell chain", () => {
    const data = pkg.scripts.data;
    expect(data).toBe("uv run --locked --project pipeline klopp-pipeline run-all");
    for (const s of ["data", "data:fetch", "pipeline:test"]) {
      expect(pkg.scripts[s]).not.toMatch(/\bmake\b|&&|\|\||;/);
      expect(pkg.scripts[s]).toMatch(/^uv run --locked --project pipeline /);
    }
  });

  it("the klopp-pipeline entry point exists and registers a run-all command", () => {
    expect(pyproject).toMatch(/^klopp-pipeline = "klopp_pipeline\.cli:app"$/m);
    expect(cli).toMatch(/@app\.command\("run-all"\)\s*\ndef run_all\(/);
  });

  it("pins Python 3.12 within <3.13 so socceraction resolves on Windows", () => {
    expect(pyproject).toMatch(/requires-python = ">=3\.11,<3\.13"/);
    expect(readFileSync("pipeline/.python-version", "utf8").trim()).toBe("3.12");
  });
});

describe("PIPE-03: CI enforces the bundle and repo gates", () => {
  const j = jobs(ci);

  it("the build job runs the bundle gate after building dist", () => {
    const b = j.build ?? "";
    const build = b.indexOf("vite build");
    const gate = b.indexOf("node scripts/check-bundle.ts");
    expect(build).toBeGreaterThan(-1);
    expect(gate).toBeGreaterThan(build);
  });

  it("the guards job checks every tracked file and the add-only version rule", () => {
    const g = j.guards ?? "";
    expect(g).toContain("node scripts/guard-files.ts --tracked");
    expect(g).toContain("node scripts/check-immutable.ts --base");
  });

  it("the Windows smoke job builds, gates the bundle and runs the pipeline tests", () => {
    const w = j["windows-smoke"] ?? "";
    expect(w).toContain("runs-on: windows-latest");
    const order = ["npm run build", "node scripts/check-bundle.ts", "npm run pipeline:test"].map(
      (s) => w.indexOf(s),
    );
    expect(order.every((i) => i > -1)).toBe(true);
    expect(order).toEqual([...order].sort((a, b) => a - b));
  });
});

// Phase 8 (08-03): the wyscout-moments recipe is wired and its committed moments list is sound.
// Node only: agents never run python, so pytest for the recipe runs in the CI `pipeline` job.
describe("WG-01: the wyscout-moments recipe and its moments.json", () => {
  const KINDS = [
    "goal",
    "shot",
    "corner",
    "throw-in",
    "free-kick",
    "goal-kick",
    "kick-off",
    "cross",
  ];
  const KEBAB = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

  interface Moment {
    id: string;
    home: string;
    away: string;
    date: string;
    period: number;
    minute: number;
    kind: string;
    team: string | null;
    before_s: number;
    after_s: number;
    label: string;
    purpose: string;
    matchId?: number;
    spanMin?: number;
    occurrence?: number;
    box?: string;
  }
  const file = JSON.parse(readFileSync("pipeline/clips/moments.json", "utf8")) as {
    schemaVersion: number;
    moments: Moment[];
  };
  const moments = file.moments;

  it("moments.json is schema version 1 and lists enough watch-gym and lesson moments", () => {
    expect(file.schemaVersion).toBe(1);
    expect(moments.filter((m) => m.purpose === "watch-gym").length).toBeGreaterThanOrEqual(12);
    expect(moments.filter((m) => m.purpose === "lesson").length).toBeGreaterThanOrEqual(4);
  });

  it("every moment has the checkable facts with valid enums", () => {
    for (const m of moments) {
      expect(typeof m.home, m.id).toBe("string");
      expect(typeof m.away, m.id).toBe("string");
      expect(m.date, m.id).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect([1, 2], m.id).toContain(m.period);
      expect(Number.isInteger(m.minute) && m.minute >= 0 && m.minute <= 130, m.id).toBe(true);
      expect(KINDS, m.id).toContain(m.kind);
      expect(m.team === null || typeof m.team === "string", m.id).toBe(true);
      expect(typeof m.label, m.id).toBe("string");
      expect(["watch-gym", "lesson"], m.id).toContain(m.purpose);
      expect(Number.isFinite(m.before_s) && Number.isFinite(m.after_s), m.id).toBe(true);
      if (m.box !== undefined) expect(["goal", "shot"], m.id).toContain(m.kind);
    }
  });

  it("ids are unique kebab-case", () => {
    const ids = moments.map((m) => m.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id).toMatch(KEBAB);
  });

  it("a watch-gym window is 10 to 30 seconds long", () => {
    for (const m of moments.filter((x) => x.purpose === "watch-gym")) {
      const length = m.before_s + m.after_s;
      expect(length, m.id).toBeGreaterThanOrEqual(10);
      expect(length, m.id).toBeLessThanOrEqual(30);
    }
  });

  it("the recipe registry names wyscout-moments for the wyscout source and dataset", () => {
    const registry = readFileSync("pipeline/src/klopp_pipeline/recipes/__init__.py", "utf8");
    const recipe = readFileSync("pipeline/src/klopp_pipeline/recipes/wyscout_moments.py", "utf8");
    expect(recipe).toMatch(/^RECIPE_NAME = "wyscout-moments"$/m);
    expect(registry).toMatch(/wyscout_moments\.RECIPE_NAME: Recipe\(/);
    expect(registry).toMatch(
      /name=wyscout_moments\.RECIPE_NAME,\s*source_id="wyscout",\s*dataset="wyscout",/,
    );
    expect(registry).toContain("build_many=wyscout_moments.build_many");
  });

  it("the CI pipeline job still runs pytest over pipeline/tests, so the moments tests run there", () => {
    const p = jobs(ci).pipeline ?? "";
    expect(p).toContain("pytest pipeline/tests -q");
  });
});
