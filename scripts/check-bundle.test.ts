// Behaviour tests for the dist bundle gate (PIPE-03, ADR 0008 "Deploy deny-manifest").
// Pure checkBundle cases build DistFile lists in memory; the CLI cases use real temp folders.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { missionLeaksFrom } from "./check-bundle.ts";
import {
  type BundleViolation,
  checkBundle,
  DEV_ONLY_MARKERS,
  type DistFile,
  FIXTURES_ONLY_MARKERS,
} from "./lib/bundle.ts";
import { loadDenyManifest, matches } from "./lib/globs.ts";

const MANIFEST = loadDenyManifest("deploy/deny-manifest.json");

function sha(text: string): string {
  return createHash("sha256").update(text).digest("hex");
}

function file(path: string, text: string | null = "{}", bytes?: number): DistFile {
  const body = text ?? "";
  return { path, bytes: bytes ?? Buffer.byteLength(body), sha256: sha(body), text };
}

const SCENE_PATH = "data/wyscout/v1-abc/scene-x.json";
const SCENE_BODY = '{"scene":1}';

function catalogFor(scene: DistFile) {
  return {
    schemaVersion: 1,
    datasets: [
      {
        dataset: "wyscout",
        version: "v1-abc",
        license: "CC-BY-4.0",
        files: [
          {
            path: scene.path.replace(/^data\//, ""),
            sha256: scene.sha256,
            bytes: scene.bytes,
          },
        ],
      },
    ],
  };
}

function cleanDist(): { files: DistFile[]; catalog: unknown } {
  const scene = file(SCENE_PATH, SCENE_BODY);
  const catalog = catalogFor(scene);
  const catalogFile = file("data/catalog.json", JSON.stringify(catalog));
  return {
    files: [
      file("index.html", "<html></html>"),
      file("assets/index-abc123.js", "console.log(1)"),
      file("assets/index-abc123.css", "body{}"),
      catalogFile,
      scene,
    ],
    catalog,
  };
}

function rules(violations: BundleViolation[]): string[] {
  return violations.map((v) => v.rule);
}

describe("globs", () => {
  it("matches case-insensitively with posix separators", () => {
    expect(matches("Data\\StatsBomb\\a.json", "data/statsbomb/**")).toBe(true);
    expect(matches("x/Statsbomb.json", "**/*statsbomb*")).toBe(true);
    expect(matches("data/wyscout/a.json", "**/*statsbomb*")).toBe(false);
  });
});

describe("checkBundle", () => {
  it("passes a clean dist", () => {
    const { files, catalog } = cleanDist();
    expect(checkBundle(files, MANIFEST, catalog)).toEqual([]);
  });

  it.each([
    "data/statsbomb/x.json",
    "data/Last-Row/clip.json",
    "foo/StatsBomb-export.json",
    "data/metrica/a.json",
    "data/SkillCorner/a.json",
    "metrica/sample.csv",
    "assets/SkillCorner-tracking.json",
    ".cache/statsbomb.json",
    "data/statsbomb/.hidden.json",
  ])("denies %s", (path) => {
    const { files, catalog } = cleanDist();
    const out = checkBundle([...files, file(path)], MANIFEST, catalog);
    expect(rules(out)).toContain("denied");
    expect(out.find((v) => v.rule === "denied")?.path).toBe(path);
  });

  it("flags data outside the ship directories as unlisted-data", () => {
    const { files, catalog } = cleanDist();
    const out = checkBundle([...files, file("data/other-extra/a.json")], MANIFEST, catalog);
    expect(rules(out)).toContain("unlisted-data");
  });

  it.each(["assets/events.csv", "foo/x.parquet", "misc/archive.zip", "feed.xml"])(
    "flags the data-like file %s outside data/ as unlisted-data",
    (path) => {
      const { files, catalog } = cleanDist();
      const out = checkBundle([...files, file(path)], MANIFEST, catalog);
      expect(out.some((v) => v.rule === "unlisted-data" && v.path === path)).toBe(true);
    },
  );

  it("flags a data file one byte over the limit", () => {
    const { files, catalog } = cleanDist();
    const big = file("data/wyscout/v1-abc/big.json", "{}", MANIFEST.limits.dataFileBytes + 1);
    expect(rules(checkBundle([...files, big], MANIFEST, catalog))).toContain("oversize");
  });

  it("flags data total over the limit even when every file is under the file limit", () => {
    const { files, catalog } = cleanDist();
    const many = Array.from({ length: 6 }, (_, i) =>
      file(`data/wyscout/v1-abc/part-${i}.json`, "{}", MANIFEST.limits.dataFileBytes),
    );
    const out = checkBundle([...files, ...many], MANIFEST, catalog);
    expect(out.some((v) => v.rule === "oversize" && v.path === "data/")).toBe(true);
  });

  it("flags any dist file over the asset limit", () => {
    const { files, catalog } = cleanDist();
    const big = file("assets/huge.wasm", null, MANIFEST.limits.assetFileBytes + 1);
    expect(rules(checkBundle([...files, big], MANIFEST, catalog))).toContain("oversize");
  });

  it("flags a data file missing from the catalog", () => {
    const { files, catalog } = cleanDist();
    const extra = file("data/wyscout/v1-abc/other.json", '{"o":1}');
    const out = checkBundle([...files, extra], MANIFEST, catalog);
    expect(out.some((v) => v.rule === "catalog" && v.path === extra.path)).toBe(true);
  });

  it("flags a data file whose sha256 differs from the catalog", () => {
    const { files, catalog } = cleanDist();
    const tampered = files.map((f) =>
      f.path === SCENE_PATH ? { ...f, sha256: sha("changed") } : f,
    );
    const out = checkBundle(tampered, MANIFEST, catalog);
    expect(out.some((v) => v.rule === "catalog" && v.path === SCENE_PATH)).toBe(true);
  });

  it("flags data files when there is no catalog", () => {
    const { files } = cleanDist();
    const withoutCatalog = files.filter((f) => f.path !== "data/catalog.json");
    expect(rules(checkBundle(withoutCatalog, MANIFEST, null))).toContain("catalog");
  });

  it("flags a dataset licence outside the open set", () => {
    const { files, catalog } = cleanDist();
    const bad = JSON.parse(JSON.stringify(catalog));
    bad.datasets[0].license = "statsbomb-public-data-user-agreement";
    expect(rules(checkBundle(files, MANIFEST, bad))).toContain("catalog");
  });

  it("flags a content marker inside a hashed asset", () => {
    const { files, catalog } = cleanDist();
    const leaky = file("assets/index-abc123.js", 'fetch("/data/StatsBomb/x.json")');
    const swapped = files.map((f) => (f.path === leaky.path ? leaky : f));
    const out = checkBundle(swapped, MANIFEST, catalog);
    expect(rules(out)).toContain("marker");
  });

  it("flags every dev-only marker inside a code chunk as dev-leak (WR-06)", () => {
    const { files, catalog } = cleanDist();
    for (const { marker, source } of DEV_ONLY_MARKERS) {
      const leaky = file("assets/dev-abc123.js", `const s = ${JSON.stringify(marker)};`);
      const out = checkBundle([...files, leaky], MANIFEST, catalog);
      expect(out).toContainEqual({
        rule: "dev-leak",
        path: "assets/dev-abc123.js",
        detail: `contains dev-only text from ${source}`,
      });
    }
  });

  it("keeps each dev-only marker present in its source file, so the check stays armed", () => {
    for (const { marker, source } of DEV_ONLY_MARKERS) {
      expect(readFileSync(source, "utf8"), source).toContain(marker);
    }
  });

  it("flags the fixtures-only walker hook marker as fixture-leak unless fixtures are allowed (T-06-12)", () => {
    const { files, catalog } = cleanDist();
    for (const { marker, source } of FIXTURES_ONLY_MARKERS) {
      const leaky = file("assets/main-abc123.js", `warn(${JSON.stringify(marker)});`);
      const strict = checkBundle([...files, leaky], MANIFEST, catalog);
      expect(strict).toContainEqual({
        rule: "fixture-leak",
        path: "assets/main-abc123.js",
        detail: `contains fixtures-build-only text from ${source}`,
      });
      const allowed = checkBundle([...files, leaky], MANIFEST, catalog, {
        leakTitles: [],
        allowFixtures: true,
      });
      expect(rules(allowed)).not.toContain("fixture-leak");
    }
  });

  it("flags a walker-hooks chunk by its name even when the marker text is gone (WR-C02)", () => {
    const { files, catalog } = cleanDist();
    const renamed = file("assets/walker-hooks-abc123.js", "export const x = 1;");
    const strict = checkBundle([...files, renamed], MANIFEST, catalog);
    expect(strict).toContainEqual({
      rule: "fixture-leak",
      path: "assets/walker-hooks-abc123.js",
      detail: "is the chunk of src/progress/walker-hooks.ts",
    });
    const allowed = checkBundle([...files, renamed], MANIFEST, catalog, {
      leakTitles: [],
      allowFixtures: true,
    });
    expect(rules(allowed)).not.toContain("fixture-leak");
  });

  it("a dev-only marker still fails when fixtures are allowed", () => {
    const { files, catalog } = cleanDist();
    const leaky = file("assets/dev-abc123.js", 'x="Drafts visible"');
    const out = checkBundle([...files, leaky], MANIFEST, catalog, {
      leakTitles: [],
      allowFixtures: true,
    });
    expect(rules(out)).toContain("dev-leak");
  });

  it("keeps each fixtures-only marker present in its source file, so the check stays armed", () => {
    expect(FIXTURES_ONLY_MARKERS.length).toBeGreaterThan(0);
    for (const { marker, source } of FIXTURES_ONLY_MARKERS) {
      expect(readFileSync(source, "utf8"), source).toContain(marker);
    }
  });

  it("flags the title of a non-shipped lesson inside a code chunk as content-leak", () => {
    const { files, catalog } = cleanDist();
    const leaky = file("assets/lesson-abc123.js", 'const t = "A goal in ten actions";');
    const out = checkBundle([...files, leaky], MANIFEST, catalog, {
      leakTitles: ["A goal in ten actions"],
    });
    expect(out.map((v) => v.rule)).toEqual(["content-leak"]);
    expect(out[0]?.path).toBe("assets/lesson-abc123.js");
  });

  it("flags the text of a content file that is not shipped, in any escaped form (ADR 0020)", () => {
    const { files, catalog } = cleanDist();
    for (const body of [
      'x("Analysis and Recruitment In Women\'s Football")',
      'x("Level 2 Data Analysis")',
    ]) {
      const out = checkBundle([...files, file("assets/start-1.js", body)], MANIFEST, catalog, {
        leakTitles: [],
        leakTexts: ["Analysis and Recruitment In Women's Football", "Level 2 Data Analysis"],
      });
      expect(
        out.map((v) => v.rule),
        body,
      ).toEqual(["content-leak"]);
      expect(out[0]?.detail).toContain("content file that is not shipped");
    }
    // Outside a code chunk it is not checked, and without leak texts nothing is flagged.
    expect(
      checkBundle(
        [...files, file("assets/start-1.js", 'x("Level 2 Data Analysis")')],
        MANIFEST,
        catalog,
        {
          leakTitles: [],
        },
      ),
    ).toEqual([]);
  });

  it("flags an escaped title and a quoted id or lesson route of a non-shipped lesson (WR-08)", () => {
    const { files, catalog } = cleanDist();
    const title = 'Klopp’s "press" à la carte';
    for (const body of [
      'const t = "Klopp’s \\"press\\" à la carte";',
      'const t = "Klopp\\u2019s \\"press\\" \\u00e0 la carte";',
      'const t = "Klopp\\u2019s \\"press\\" \\u00E0 la carte";',
    ]) {
      const out = checkBundle([...files, file("assets/a-1.js", body)], MANIFEST, catalog, {
        leakTitles: [title],
      });
      expect(
        out.map((v) => v.rule),
        body,
      ).toEqual(["content-leak"]);
    }
    for (const body of [
      'route("fx-pitch-tools")',
      "route('fx-pitch-tools')",
      "route(`fx-pitch-tools`)",
      'href:"/learn/fx-pitch-tools"',
    ]) {
      const out = checkBundle([...files, file("assets/a-1.js", body)], MANIFEST, catalog, {
        leakTitles: [],
        leakIds: ["fx-pitch-tools"],
      });
      expect(
        out.map((v) => v.rule),
        body,
      ).toEqual(["content-leak"]);
      expect(out[0]?.detail).toContain("id of a lesson");
    }
    // An id that is only part of a longer word or path is not a match.
    expect(
      checkBundle([...files, file("assets/a-1.js", 'x("fx-pitch-tools-2")')], MANIFEST, catalog, {
        leakTitles: [],
        leakIds: ["fx-pitch-tools"],
      }),
    ).toEqual([]);
  });

  it("lets a shipped lesson's connect row name the concept of a lesson that is not shipped yet (08-26)", () => {
    const { files, catalog } = cleanDist();
    const options = { leakTitles: [], leakIds: ["ball-in-and-out-of-play"] };
    for (const body of [
      "jsx(i,{concept:`ball-in-and-out-of-play`,children:x})",
      'jsx(i,{concept:"ball-in-and-out-of-play",children:x})',
      "jsx(i,{concept: 'ball-in-and-out-of-play'})",
    ]) {
      expect(
        checkBundle([...files, file("assets/lesson-a.js", body)], MANIFEST, catalog, options),
        body,
      ).toEqual([]);
    }
    // Any other way the id appears is still a leak, also next to a concept prop.
    for (const body of [
      "route(`ball-in-and-out-of-play`)",
      'href:"/learn/ball-in-and-out-of-play"',
      "{id:`ball-in-and-out-of-play`,concept:`ball-in-and-out-of-play`}",
      "{concepts:[`ball-in-and-out-of-play`]}",
    ]) {
      const out = checkBundle(
        [...files, file("assets/lesson-a.js", body)],
        MANIFEST,
        catalog,
        options,
      );
      expect(
        out.map((v) => v.rule),
        body,
      ).toEqual(["content-leak"]);
    }
  });

  it("ignores lesson titles outside code chunks and when no titles are given", () => {
    const { files, catalog } = cleanDist();
    const page = file("notes.txt", "A goal in ten actions");
    expect(
      checkBundle([...files, page], MANIFEST, catalog, { leakTitles: ["A goal in ten actions"] }),
    ).toEqual([]);
    const leaky = file("assets/lesson-abc123.js", "A goal in ten actions");
    expect(checkBundle([...files, leaky], MANIFEST, catalog)).toEqual([]);
  });

  it("does not deny a hashed asset by file name alone", () => {
    const { files, catalog } = cleanDist();
    const named = file("assets/statsbomb-xyz.js", "console.log(2)");
    expect(checkBundle([...files, named], MANIFEST, catalog)).toEqual([]);
  });
});

describe("build:vercel", () => {
  it("writes the build position, validates the content, then builds, then runs the bundle gate, so a stale record or a denied file fails the deploy build", () => {
    const pkg = JSON.parse(readFileSync("package.json", "utf8")) as {
      scripts: Record<string, string>;
    };
    expect(pkg.scripts["build:vercel"]).toBe(
      "node scripts/feed/position.ts --write && node scripts/validate-content.ts && vite build && node scripts/check-bundle.ts",
    );
  });
});

describe("check-bundle CLI", () => {
  const dirs: string[] = [];
  afterEach(() => {
    for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
  });

  function makeDist(entries: Record<string, string>): string {
    const root = mkdtempSync(join(tmpdir(), "klopp-dist-"));
    dirs.push(root);
    for (const [rel, body] of Object.entries(entries)) {
      const full = join(root, rel);
      mkdirSync(dirname(full), { recursive: true });
      writeFileSync(full, body);
    }
    return root;
  }

  function run(dist: string) {
    return spawnSync(process.execPath, ["scripts/check-bundle.ts", "--dist", dist], {
      encoding: "utf8",
    });
  }

  function cleanEntries(): Record<string, string> {
    const scene = file(SCENE_PATH, SCENE_BODY);
    return {
      "index.html": "<html></html>",
      "assets/index-abc123.js": "console.log(1)",
      "data/catalog.json": JSON.stringify(catalogFor(scene)),
      [SCENE_PATH]: SCENE_BODY,
    };
  }

  it("exits 0 on a clean dist", () => {
    const r = run(makeDist(cleanEntries()));
    expect(r.status).toBe(0);
    expect(r.stdout).toContain("bundle ok: 4 files");
  });

  it("exits 1 and names a planted file", () => {
    const r = run(makeDist({ ...cleanEntries(), "data/statsbomb/planted.json": "{}" }));
    expect(r.status).toBe(1);
    expect(`${r.stdout}${r.stderr}`).toContain("data/statsbomb/planted.json");
  });

  it("exits 1 on a content marker inside a source map", () => {
    const r = run(
      makeDist({ ...cleanEntries(), "assets/index-abc123.js.map": "data/statsbomb/x" }),
    );
    expect(r.status).toBe(1);
    expect(`${r.stdout}${r.stderr}`).toContain("marker");
  });

  it("exits 1 on a symbolic link", () => {
    const dist = makeDist(cleanEntries());
    try {
      symlinkSync(join(dist, "index.html"), join(dist, "linked.html"));
    } catch {
      return; // creating a symlink needs privileges on some Windows set-ups
    }
    const r = run(dist);
    expect(r.status).toBe(1);
    expect(`${r.stdout}${r.stderr}`).toContain("symlink");
  });

  it("exits 1 on a fixture lesson title in a chunk, and 0 with --allow-fixtures", () => {
    const title = "A goal in ten actions";
    const dist = makeDist({
      ...cleanEntries(),
      "assets/index-abc123.js": `log(${JSON.stringify(title)})`,
    });
    const strict = run(dist);
    expect(strict.status).toBe(1);
    expect(`${strict.stdout}${strict.stderr}`).toContain("content-leak");
    const allowed = spawnSync(
      process.execPath,
      ["scripts/check-bundle.ts", "--dist", dist, "--allow-fixtures"],
      { encoding: "utf8" },
    );
    expect(allowed.status).toBe(0);
  });

  it("follows the PFSA list's own status: a draft list's course names fail, except with --allow-fixtures (ADR 0020)", () => {
    const pfsa = JSON.parse(readFileSync("content/pfsa/pfsa.json", "utf8")) as {
      status: string;
      courses: { name: string }[];
    };
    const name = pfsa.courses[0]?.name ?? "";
    const dist = makeDist({
      ...cleanEntries(),
      "assets/index-abc123.js": `log(${JSON.stringify(name)})`,
    });
    const strict = run(dist);
    if (pfsa.status === "shipped") {
      expect(strict.status).toBe(0);
    } else {
      expect(strict.status).toBe(1);
      expect(`${strict.stdout}${strict.stderr}`).toContain("content file that is not shipped");
    }
    const allowed = spawnSync(
      process.execPath,
      ["scripts/check-bundle.ts", "--dist", dist, "--allow-fixtures"],
      { encoding: "utf8" },
    );
    expect(allowed.status).toBe(0);
  });

  it("exits 1 on a fixture mission title in a chunk (mission leak), and 0 with --allow-fixtures", () => {
    const dist = makeDist({
      ...cleanEntries(),
      "assets/index-abc123.js": `log(${JSON.stringify("Where does Sané shoot from?")})`,
    });
    const strict = run(dist);
    expect(strict.status).toBe(1);
    expect(`${strict.stdout}${strict.stderr}`).toContain("content-leak");
    const allowed = spawnSync(
      process.execPath,
      ["scripts/check-bundle.ts", "--dist", dist, "--allow-fixtures"],
      { encoding: "utf8" },
    );
    expect(allowed.status).toBe(0);
  });

  it("exits 1 on the walker hook marker in a chunk, and 0 with --allow-fixtures", () => {
    const dist = makeDist({
      ...cleanEntries(),
      "assets/index-abc123.js": 'warn("tnk walker hooks: fixtures build only")',
    });
    const strict = run(dist);
    expect(strict.status).toBe(1);
    expect(`${strict.stdout}${strict.stderr}`).toContain("fixture-leak");
    const allowed = spawnSync(
      process.execPath,
      ["scripts/check-bundle.ts", "--dist", dist, "--allow-fixtures"],
      { encoding: "utf8" },
    );
    expect(allowed.status).toBe(0);
  });

  it("exits 1 on a dev-only lesson string in a chunk, even with --allow-fixtures", () => {
    const dist = makeDist({ ...cleanEntries(), "assets/index-abc123.js": 'x="Drafts visible"' });
    const r = spawnSync(
      process.execPath,
      ["scripts/check-bundle.ts", "--dist", dist, "--allow-fixtures"],
      { encoding: "utf8" },
    );
    expect(r.status).toBe(1);
    expect(`${r.stdout}${r.stderr}`).toContain("dev-leak");
  });

  it("exits 2 on a missing dist", () => {
    const r = run(join(tmpdir(), "klopp-no-such-dist-dir"));
    expect(r.status).toBe(2);
  });

  it("exits 2 on a bad argument", () => {
    const r = spawnSync(process.execPath, ["scripts/check-bundle.ts", "--nope"], {
      encoding: "utf8",
    });
    expect(r.status).toBe(2);
  });
});

describe("mission leak texts (08-08, T-08-17)", () => {
  const dirs: string[] = [];
  afterEach(() => {
    for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
  });

  function tree(missions: Record<string, { status: string; title: string; prompt: string }>) {
    const root = mkdtempSync(join(tmpdir(), "klopp missions "));
    dirs.push(root);
    for (const [rel, m] of Object.entries(missions)) {
      const dir = join(root, ...rel.split("/"));
      mkdirSync(dir, { recursive: true });
      writeFileSync(
        join(dir, "mission.json"),
        JSON.stringify({ status: m.status, title: m.title, questions: [{ prompt: m.prompt }] }),
      );
    }
    return root;
  }

  it("lists the title and question of every mission that is not shipped and of every fixture", () => {
    const root = tree({
      "content/watch-gym/level-1/shipped-one": {
        status: "shipped",
        title: "Shipped title",
        prompt: "Shipped question?",
      },
      "content/watch-gym/level-1/draft-one": {
        status: "shippable",
        title: "Draft title",
        prompt: "Draft question?",
      },
      "content/_fixtures/watch-gym/level-1/fx-one": {
        status: "shipped",
        title: "Fixture title",
        prompt: "Fixture question?",
      },
    });
    expect(missionLeaksFrom(root, false)?.sort()).toEqual([
      "Draft question?",
      "Draft title",
      "Fixture question?",
      "Fixture title",
    ]);
    expect(missionLeaksFrom(root, true)).toEqual([]);
  });

  it("is empty for a tree with no missions, and null for an unreadable mission file", () => {
    const empty = mkdtempSync(join(tmpdir(), "klopp missions "));
    dirs.push(empty);
    expect(missionLeaksFrom(empty, false)).toEqual([]);
    const broken = join(empty, "content", "watch-gym", "level-1", "bad");
    mkdirSync(broken, { recursive: true });
    writeFileSync(join(broken, "mission.json"), "{ not json");
    expect(missionLeaksFrom(empty, false)).toBeNull();
  });

  it("flags a fixture mission's question in a chunk as content-leak", () => {
    const question = "Where is Sané when he takes the shot?";
    const violations = checkBundle(
      [file("assets/WatchGym-abc123.js", `q(${JSON.stringify(question)})`)],
      MANIFEST,
      { schemaVersion: 1, datasets: [] },
      { leakTitles: [], leakTexts: missionLeaksFrom(".", false) ?? [] },
    );
    expect(rules(violations)).toContain("content-leak");
  });
});
