// Watch Gym mission rule (WG-04, D-24, ADR 0008). The missions are content, not code: each file
// content/watch-gym/level-<n>/<id>/mission.json (or a fixture under content/_fixtures/) is checked
// once per validation (`runOnce`), whatever the lessons. The Level 1 limits live here and not in the
// schema, so Levels 2-5 reuse the one schema with no change: one question asked before play, a
// 10-30 s window inside the scene (read from public/data/catalog.json and the scene file), format
// clip, a pitch answer kind, word and length limits, wyscout or dfl data only. Every level also
// needs a reconstruction fallback, a scene in the catalog, a league that never says Premier League
// for other data, an id other than `own-clip`, unique ids and registry sources. Messages are the
// 08-UI-SPEC terminal copy. The fields are read from the raw JSON, not from the parsed data, so a
// missing fallback is reported by name ("has no reconstruction fallback") instead of as a schema
// failure. A file that breaks its schema in any other way is reported once, here. Source
// suitability (ADR 0019) is the `source-suitable` rule, which also reads the missions.
// Erasable TypeScript only.
import { missionSchema, OWN_CLIP_ID } from "../../../../src/schemas/watchGym.ts";
import { resolveSource } from "./claims.ts";
import { lineIn } from "./ids.ts";
import type { Issue, MissionInput, RuleContext, RuleEntry } from "./index.ts";

const RULE_ID = "watch-gym";

/** Datasets whose artifacts may ship (ADR 0008 deny-manifest). */
export const SHIPPABLE_DATASETS = ["wyscout", "dfl"] as const;
/** Level 1 limits (08-UI-SPEC "Terminal copy", D-24). */
export const LEVEL_1 = {
  minWindowS: 10,
  maxWindowS: 30,
  maxPromptWords: 20,
  maxItemWords: 10,
  maxItems: 3,
  maxRevealWords: 40,
  maxTitleChars: 60,
  minTapToleranceM: 3,
  kinds: ["tap-point", "pick-zone", "pick-player"],
} as const;

type Raw = Record<string, unknown>;
const isObj = (v: unknown): v is Raw => v !== null && typeof v === "object" && !Array.isArray(v);
const str = (v: unknown): string | undefined => (typeof v === "string" ? v : undefined);
const num = (v: unknown): number | undefined =>
  typeof v === "number" && Number.isFinite(v) ? v : undefined;
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const words = (s: string): number => s.trim().split(/\s+/).filter(Boolean).length;
/** A number as it reads in a message: at most two decimals. */
const fmt = (n: number): string => String(Number(n.toFixed(2)));

/** The first problem of a file that does not parse as a mission, in plain words. */
export function schemaProblem(text: string): string {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return "it is not valid JSON";
  }
  const parsed = missionSchema.safeParse(raw);
  if (parsed.success) return "it breaks the schema";
  const first = parsed.error.issues[0];
  const where = first?.path.join(".") ?? "";
  return `${where === "" ? "(root)" : where}: ${first?.message ?? "invalid"}`;
}

interface Recon {
  dataset: string;
  version: string;
  scene: string;
  window: [number, number] | null;
}

/** A reconstruction object as far as it is readable; `null` when it is not an object with a scene. */
function readRecon(v: unknown): Recon | null {
  if (!isObj(v)) return null;
  const dataset = str(v.dataset);
  const version = str(v.version);
  const scene = str(v.scene);
  if (dataset === undefined || version === undefined || scene === undefined) return null;
  const w = list(v.window);
  const from = num(w[0]);
  const to = num(w[1]);
  return {
    dataset,
    version,
    scene,
    window: w.length === 2 && from !== undefined && to !== undefined ? [from, to] : null,
  };
}

/** `<dataset>/<version>/<scene id>` of every scene the catalog lists. */
function catalogKeys(catalog: unknown): Set<string> {
  const keys = new Set<string>();
  const datasets = isObj(catalog) ? list(catalog.datasets) : [];
  for (const d of datasets) {
    if (!isObj(d)) continue;
    for (const s of list(d.scenes)) {
      if (isObj(s) && str(d.dataset) && str(d.version) && str(s.id)) {
        keys.add(`${str(d.dataset)}/${str(d.version)}/${str(s.id)}`);
      }
    }
  }
  return keys;
}

function checkMission(
  input: MissionInput,
  ctx: RuleContext,
  keys: ReadonlySet<string>,
  firstFile: ReadonlyMap<string, string>,
): Issue[] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(input.text);
  } catch {
    return [];
  }
  if (!isObj(parsed)) return [];
  const raw = parsed;
  const id = str(raw.id) ?? "(no id)";
  const issues: Issue[] = [];
  const seen = new Set<string>();
  const add = (needle: string, message: string) => {
    if (seen.has(message)) return;
    seen.add(message);
    issues.push({
      file: input.file,
      line: lineIn(input.text, needle),
      ruleId: RULE_ID,
      message,
    });
  };

  const levelOne = raw.level === 1;
  const levelOneProblem = (needle: string, problem: string) =>
    add(
      needle,
      `Mission “${id}” is Level 1 but ${problem}. Level 1 needs one question asked before play, a 10–30 s window, format clip and a pitch answer kind.`,
    );

  // Identity: the reserved id and ids that two files share.
  if (id === OWN_CLIP_ID) {
    add(
      id,
      `Mission id “${OWN_CLIP_ID}” is reserved for the Practise with your own clip page. Pick another id.`,
    );
  }
  const other = firstFile.get(id);
  if (other !== undefined && other !== input.file) {
    add(id, `Mission “${id}” is also defined in ${other}. Mission ids are unique.`);
  }

  // The reconstruction fallback (ADR 0008): required, and every scene must be in the catalog.
  const fallback = readRecon(raw.fallback);
  if (!isObj(raw.fallback)) {
    add(
      "fallback",
      `Mission “${id}” has no reconstruction fallback. Every mission needs one (ADR 0008).`,
    );
  }
  const media = isObj(raw.media) ? raw.media : {};
  const recons = [readRecon(media.reconstruction), fallback].filter((r): r is Recon => r !== null);
  for (const r of recons) {
    const key = `${r.dataset}/${r.version}/${r.scene}`;
    if (!keys.has(key)) {
      add(
        r.scene,
        `Mission “${id}” points at scene “${r.scene}”, which is not in public/data/catalog.json. Run npm run data or fix the id.`,
      );
      continue;
    }
    const info = ctx.catalogScenes[key];
    if (r.window === null || info === undefined) continue;
    const to = r.window[1];
    if (to > info.duration + 1e-9) {
      const problem = `its window ends at ${fmt(to)} s, past the end of the ${fmt(info.duration)} s scene`;
      if (levelOne) levelOneProblem("window", problem);
      else
        add(
          "window",
          `Mission “${id}” has a window that ends at ${fmt(to)} s, past the end of the ${fmt(info.duration)} s scene “${r.scene}”.`,
        );
    }
  }
  for (const r of recons) {
    if (r.window === null) continue;
    const [from, to] = r.window;
    if (from >= to) {
      if (levelOne)
        levelOneProblem("window", `its window starts at ${fmt(from)} s and ends at ${fmt(to)} s`);
      else add("window", `Mission “${id}” has a window that ends before it starts.`);
    } else if (levelOne && (to - from < LEVEL_1.minWindowS || to - from > LEVEL_1.maxWindowS)) {
      levelOneProblem("window", `its window is ${fmt(to - from)} s long`);
    }
  }

  // League wording (ADR 0008): a clip built from non-PL data never says Premier League.
  const dataset = str(raw.dataset);
  const league = str(raw.league);
  if (
    dataset !== undefined &&
    league !== undefined &&
    dataset !== "wyscout" &&
    /premier\s+league/i.test(league)
  ) {
    add(
      "league",
      `Mission “${id}” says “${league}” but its data is ${dataset}. A clip built from non-PL data never uses PL wording (ADR 0008).`,
    );
  }

  // Questions: unique ids, sources in the registry, and the answer checks that hold at every level.
  const questions = list(raw.questions).filter(isObj);
  const questionIds = new Set<string>();
  for (const q of questions) {
    const qid = str(q.id) ?? "(no id)";
    if (questionIds.has(qid)) {
      add(qid, `Mission “${id}” has two questions with the id “${qid}”. Question ids are unique.`);
    }
    questionIds.add(qid);
    for (const s of list(q.sources)) {
      if (typeof s === "string" && resolveSource(s, ctx) === undefined) {
        add(
          s,
          `Mission “${id}” cites source “${s}”, which is not in research/SOURCE_REGISTRY.json. Fix the id.`,
        );
      }
    }
    const answer = isObj(q.answer) ? q.answer : {};
    if (answer.kind === "pick-player") {
      const entity = str(answer.entity);
      const at = num(answer.at);
      for (const r of recons) {
        const info = ctx.catalogScenes[`${r.dataset}/${r.version}/${r.scene}`];
        if (info !== undefined && entity !== undefined && !info.players.includes(entity)) {
          add(
            entity,
            `Mission “${id}” question “${qid}” picks player “${entity}”, who is not in scene “${r.scene}”. Fix the id.`,
          );
        }
        if (r.window !== null && at !== undefined && (at < r.window[0] || at > r.window[1])) {
          add(
            qid,
            `Mission “${id}” question “${qid}” freezes the frame at ${fmt(at)} s, outside its ${fmt(r.window[0])}–${fmt(r.window[1])} s window. Move it inside the window.`,
          );
        }
      }
    }
  }

  // Level 1 limits (D-24, UI-SPEC E12): validator rules, so Levels 2-5 reuse the schema.
  if (levelOne) {
    const format = str(raw.format);
    if (format !== undefined && format !== "clip") {
      levelOneProblem("format", `its format is “${format}”`);
    }
    if (dataset !== undefined && !(SHIPPABLE_DATASETS as readonly string[]).includes(dataset)) {
      levelOneProblem(
        "dataset",
        `it names the dataset “${dataset}”, and only wyscout and dfl may ship`,
      );
    }
    const title = str(raw.title);
    if (title !== undefined && [...title].length > LEVEL_1.maxTitleChars) {
      levelOneProblem(
        "title",
        `its title is ${[...title].length} characters, the limit is ${LEVEL_1.maxTitleChars}`,
      );
    }
    const items = list(raw.mission);
    if (items.length > LEVEL_1.maxItems) {
      levelOneProblem(
        "mission",
        `it has ${items.length} watch items, the limit is ${LEVEL_1.maxItems}`,
      );
    }
    for (const item of items) {
      if (typeof item === "string" && words(item) > LEVEL_1.maxItemWords) {
        levelOneProblem(
          item,
          `watch item “${item}” has ${words(item)} words, the limit is ${LEVEL_1.maxItemWords}`,
        );
      }
    }
    if (questions.length !== 1) {
      levelOneProblem(
        "questions",
        questions.length === 0 ? "it has no questions" : `it has ${questions.length} questions`,
      );
    }
    for (const q of questions) {
      const qid = str(q.id) ?? "(no id)";
      const answer = isObj(q.answer) ? q.answer : {};
      if (q.askAt !== "before") {
        const when = num(q.askAt);
        levelOneProblem(
          "askAt",
          when === undefined
            ? `question “${qid}” is not asked before play`
            : `question “${qid}” is asked at ${fmt(when)} s, not before play`,
        );
      }
      const kind = str(answer.kind);
      if (kind !== undefined && !(LEVEL_1.kinds as readonly string[]).includes(kind)) {
        levelOneProblem("kind", `question “${qid}” uses the answer kind “${kind}”`);
      }
      const prompt = str(q.prompt);
      if (prompt !== undefined && words(prompt) > LEVEL_1.maxPromptWords) {
        levelOneProblem(
          "prompt",
          `question “${qid}” has ${words(prompt)} words, the limit is ${LEVEL_1.maxPromptWords}`,
        );
      }
      const reveal = str(q.revealText);
      if (reveal !== undefined && words(reveal) > LEVEL_1.maxRevealWords) {
        levelOneProblem(
          "revealText",
          `the reveal of question “${qid}” has ${words(reveal)} words, the limit is ${LEVEL_1.maxRevealWords}`,
        );
      }
      const tolerance = num(answer.tolerance);
      if (kind === "tap-point" && tolerance !== undefined && tolerance < LEVEL_1.minTapToleranceM) {
        levelOneProblem(
          "tolerance",
          `question “${qid}” allows only ${fmt(tolerance)} m on its tap point, and needs at least ${LEVEL_1.minTapToleranceM} m`,
        );
      }
    }
  }
  return issues;
}

function watchGym(ctx: RuleContext): Issue[] {
  const keys = catalogKeys(ctx.catalog);
  const firstFile = new Map<string, string>();
  const issues: Issue[] = [];
  for (const input of ctx.missions) {
    const found = checkMission(input, ctx, keys, firstFile);
    issues.push(...found);
    if (found.length === 0 && input.data === null) {
      issues.push({
        file: input.file,
        line: 1,
        ruleId: RULE_ID,
        message: `${input.file} does not match schemas/watch-gym.schema.json: ${schemaProblem(input.text)}. Fix the file, then validate again.`,
      });
    }
    let id: string | undefined;
    try {
      id = str((JSON.parse(input.text) as Raw | null)?.id);
    } catch {
      id = undefined;
    }
    if (id !== undefined && !firstFile.has(id)) firstFile.set(id, input.file);
  }
  return issues;
}

const none = (): Issue[] => [];

export const watchGymRules: readonly RuleEntry[] = [{ id: RULE_ID, run: none, runOnce: watchGym }];
