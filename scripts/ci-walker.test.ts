// QA-05: the lesson walker runs in four shards in the pinned Playwright image, behind the required
// `build` CI job (docs/decisions/0025-walker-ci-shards.md, amending ADR 0007's "walker inside build").
// docs/decisions/0007-branch-protection.md keeps six required checks by job key, so the keys must not
// change; `build` stays and gates on the walker matrix.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const ci = readFileSync(".github/workflows/ci.yml", "utf8").replace(/\r\n/g, "\n");
const playwrightVersion = (
  JSON.parse(readFileSync("package.json", "utf8")) as { devDependencies: Record<string, string> }
).devDependencies["@playwright/test"];
// Built from two parts so this file holds no template placeholder text.
const EXPRESSION_OPEN = "$" + "{{";
const IMAGE = `mcr.microsoft.com/playwright:v${playwrightVersion}-noble`;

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

const j = jobs(ci);
const build = j.build ?? "";
const walker = j.walker ?? "";

describe("required checks keep their job keys", () => {
  it("has lint, typecheck, test, build, guards and windows-smoke", () => {
    for (const key of ["lint", "typecheck", "test", "build", "guards", "windows-smoke"]) {
      expect(Object.keys(j), `job ${key}`).toContain(key);
    }
  });

  it("has exactly one build job key and one walker job key", () => {
    expect(ci.match(/^ {2}build:$/gm)).toHaveLength(1);
    expect(ci.match(/^ {2}walker:$/gm)).toHaveLength(1);
  });
});

describe("the walker job runs four shards", () => {
  it("runs in the Playwright image whose tag equals the @playwright/test pin", () => {
    expect(playwrightVersion).toMatch(/^\d+\.\d+\.\d+$/);
    expect(walker).toContain("container:");
    expect(walker).toContain(`image: ${IMAGE}`);
  });

  it("is a matrix of four shards that does not stop the others on a failure", () => {
    expect(walker).toContain("fail-fast: false");
    expect(walker).toMatch(/shard: \[1, 2, 3, 4\]/);
    expect(walker).toContain('--shard="$SHARD/4"');
    expect(walker).toContain(`SHARD: ${EXPRESSION_OPEN} matrix.shard }}`);
  });

  it("keeps every job inside 20 minutes", () => {
    for (const [name, body] of Object.entries(j)) {
      const m = /timeout-minutes: (\d+)/.exec(body);
      expect(m, `job ${name} has a timeout`).not.toBeNull();
      expect(Number(m?.[1]), `job ${name}`).toBeLessThanOrEqual(20);
    }
  });

  it("runs npm ci, the fixtures build, then the walker, in order", () => {
    const order = [
      "run: npm ci",
      "run: node scripts/content/build-fixtures.ts",
      "run: npx playwright test -c playwright.walker.config.ts",
    ].map((step) => walker.indexOf(step));
    expect(
      order.every((i) => i > -1),
      `all steps present: ${order.join(",")}`,
    ).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
  });

  it("sets HOME through env on the walker step", () => {
    const step = walker.slice(
      walker.indexOf("run: npx playwright test -c playwright.walker.config.ts"),
    );
    expect(step.split("- ")[0]).toMatch(/env:\n\s+HOME: \/root/);
  });

  it("uploads one report per shard when the job was not cancelled", () => {
    expect(walker).toContain(`if: ${EXPRESSION_OPEN} !cancelled() }}`);
    expect(walker).toContain(`name: walker-report-${EXPRESSION_OPEN} matrix.shard }}`);
    expect(walker).toContain("test-results/walker/");
    expect(walker).toContain("blob-report/");
  });
});

describe("the build job gates on the walker", () => {
  it("needs the walker matrix and runs even when a shard failed", () => {
    expect(build).toMatch(/^ {4}needs: \[walker\]$/m);
    expect(build).toMatch(/^ {4}if: always\(\)$/m);
  });

  it("fails unless every walker shard succeeded", () => {
    expect(build).toContain(`WALKER_RESULT: ${EXPRESSION_OPEN} needs.walker.result }}`);
    expect(build).toContain('test "$WALKER_RESULT" = "success"');
    // The check runs even when an earlier step failed, so its verdict is always logged.
    const gate = build.slice(build.indexOf("- name: Every walker shard passed"));
    expect(gate).toMatch(/if: always\(\)/);
  });

  it("runs npm ci, vite build, then the bundle gate, in order", () => {
    const order = ["run: npm ci", "run: npx vite build", "run: node scripts/check-bundle.ts"].map(
      (step) => build.indexOf(step),
    );
    expect(
      order.every((i) => i > -1),
      `all steps present: ${order.join(",")}`,
    ).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
  });

  it("does not run browsers itself", () => {
    expect(build).not.toContain("playwright test");
    expect(build).not.toContain("container:");
  });
});

describe("ports and the image", () => {
  it("never mentions the learner's dev port 5173 in a job except the visual one", () => {
    for (const [name, body] of Object.entries(j)) {
      if (name === "visual") continue;
      expect(body, `job ${name}`).not.toContain("5173");
    }
  });

  it("uses the Playwright image in exactly the visual, walker and walker-touch jobs", () => {
    expect(ci.split(IMAGE).length - 1).toBe(3);
    expect(j.visual).toContain(`image: ${IMAGE}`);
    expect(j.walker).toContain(`image: ${IMAGE}`);
    expect(j["walker-touch"]).toContain(`image: ${IMAGE}`);
  });
});

// PH-01 (plan 13-01): the touch walk runs as its own job, one per phone project, in the same pinned
// image; the walker shards run the desktop project only. It is not required and `build` does not
// gate on it, so the four shards keep their time.
describe("walker-touch job", () => {
  const touch = j["walker-touch"] ?? "";

  it("runs each touch project in the pinned image, the project through env", () => {
    expect(touch).toContain(`image: ${IMAGE}`);
    expect(touch).toContain("fail-fast: false");
    expect(touch).toMatch(/project: \[touch-320, touch-375, touch-430, touch-landscape\]/);
    expect(touch).toContain('--project="$PROJECT"');
    expect(touch).toContain(`PROJECT: ${EXPRESSION_OPEN} matrix.project }}`);
    expect(touch).toMatch(/timeout-minutes: (\d+)/);
  });

  it("builds the fixtures before the walk, and the shards run only the desktop project", () => {
    expect(touch.indexOf("build-fixtures.ts")).toBeLessThan(touch.indexOf("playwright test"));
    expect(walker).toContain("--project=desktop");
  });

  it("is not a need of the required build job", () => {
    expect(build).not.toContain("walker-touch");
  });
});
