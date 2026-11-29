// DESIGN.md section 8 "Performance budget" and tests/walker/perf-budget.json hold the same numbers
// (threat T-05-44: budget drift). The JSON is what the walker enforces; the table is what reviewers
// read. A limit changed in only one of them fails here.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const root = join(import.meta.dirname, "..", "..");
const read = (rel: string): string =>
  readFileSync(join(root, rel), "utf8").replaceAll("\r\n", "\n");

interface Budget {
  shellEntryKbGzip: number;
  lessonRouteKbGzip: number;
  mdxChunkKbGzip: number;
  interactionChunkKbGzip: number;
  lcpMs: number;
  longTaskTotalMs: number;
  clsBelow: number;
  interactionLatencyMs: number;
  interactionLatency: "warn" | "fail";
}

const budget = JSON.parse(read("tests/walker/perf-budget.json")) as Budget;

/** Section 8 of DESIGN.md, from its `##` heading to the next. */
function sectionEight(): string {
  const text = read("docs/DESIGN.md");
  const start = text.indexOf("## 8. Quality bar");
  expect(start, "DESIGN.md has section 8").toBeGreaterThan(-1);
  const rest = text.slice(start + 1);
  const next = rest.search(/\n## /);
  return next === -1 ? rest : rest.slice(0, next);
}

/** The "Performance budget" table rows, by their first cell. */
function budgetRows(): Map<string, string> {
  const section = sectionEight();
  const at = section.indexOf("### Performance budget");
  expect(at, "section 8 has a Performance budget table").toBeGreaterThan(-1);
  const body = section.slice(at + 1);
  const end = body.search(/\n### /);
  const table = end === -1 ? body : body.slice(0, end);
  const rows = new Map<string, string>();
  for (const line of table.split("\n")) {
    if (!line.startsWith("| ") || line.startsWith("| Budget") || line.startsWith("|--")) continue;
    const cells = line.split("|").map((c) => c.trim());
    const name = cells[1];
    if (name) rows.set(name, line);
  }
  return rows;
}

const thousands = (n: number): string => n.toLocaleString("en-US");

describe("performance budget parity", () => {
  it("keeps the strings the section 8 lock test requires", () => {
    const s8 = sectionEight();
    for (const text of ["200 KB", "220 KB gzip", "CLS below 0.1", "60 fps"]) {
      expect(s8).toContain(text);
    }
  });

  it("states every perf-budget.json limit in its DESIGN.md row", () => {
    const rows = budgetRows();
    const expected: [string, string][] = [
      ["Initial route JavaScript", `${budget.shellEntryKbGzip} KB gzip`],
      ["Lesson route JavaScript", `${budget.lessonRouteKbGzip} KB gzip`],
      ["Lesson MDX chunk", `${budget.mdxChunkKbGzip} KB gzip`],
      ["Interaction chunk", `${budget.interactionChunkKbGzip} KB gzip`],
      ["Largest contentful paint", `${thousands(budget.lcpMs)} ms`],
      ["Long-task total", `${budget.longTaskTotalMs} ms`],
      ["Layout shift", `CLS below ${budget.clsBelow}`],
      ["Interaction latency", `${budget.interactionLatencyMs} ms`],
    ];
    for (const [name, limit] of expected) {
      const row = rows.get(name);
      expect(row, `DESIGN.md section 8 has a "${name}" row`).toBeDefined();
      expect(row, `the "${name}" row states ${limit}`).toContain(limit);
    }
  });

  it("names the walker as the checker of every lesson budget", () => {
    const rows = budgetRows();
    for (const name of [
      "Lesson route JavaScript",
      "Lesson MDX chunk",
      "Interaction chunk",
      "Largest contentful paint",
      "Long-task total",
      "Interaction latency",
    ]) {
      expect(rows.get(name), name).toContain("the walker");
    }
  });

  it("says the interaction-latency row is warn only while the JSON says warn", () => {
    const row = budgetRows().get("Interaction latency") ?? "";
    expect(row.includes("warn")).toBe(budget.interactionLatency === "warn");
  });

  it("keeps the budget file a flat object of finite positive numbers (plus the latency mode)", () => {
    for (const [key, value] of Object.entries(budget)) {
      if (key === "interactionLatency") continue;
      expect(Number.isFinite(value) && (value as number) > 0, key).toBe(true);
    }
    expect(["warn", "fail"]).toContain(budget.interactionLatency);
  });
});
