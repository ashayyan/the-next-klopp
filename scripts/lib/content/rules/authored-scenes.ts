// Authored scenes rule (08-17, D-06, ADR 0024). A Law illustration is content, not code: each file
// content/scenes/<id>.json is checked once per validation (`runOnce`), whatever the lessons. The file
// must parse with the Scene schema and its integrity rules, be kind `authored` with an authored
// source, be shippable, carry the id of its file name and cite only registry excerpts of the Laws
// (`src-…#excerpt-id`). A lesson that names `authored:<id>` in an interaction prop or a
// `<Visual scene>` must name a scene that exists, and a Watch Gym mission never plays one (an
// authored scene is a picture of a Law, never a clip). One message form, the 08-UI-SPEC terminal
// copy: "Authored scene “{id}” {problem}. Use kind authored, cite Law excerpts and reference it as
// authored:{id}." Erasable TypeScript only.
import { parseScene } from "../../../../src/scene/validate.ts";
import { asNode, isJsxElement, lineOf, stringAttribute, walk } from "../parse.ts";
import { lineIn } from "./ids.ts";
import type { Issue, LessonInput, MissionInput, RuleContext, RuleEntry } from "./index.ts";
import { registryExcerptSha } from "./shippable.ts";

const RULE_ID = "authored-scenes";
const AUTHORED = /^authored:([a-z0-9]+(?:-[a-z0-9]+)*)$/;

/** One content/scenes/<id>.json (08-17): `scene` is the parsed JSON, `null` when it is not valid JSON. */
export interface AuthoredSceneInput {
  /** Repo-relative path, forward slashes. */
  file: string;
  text: string;
  /** The JSON of the file, or `null` when it is not valid JSON. */
  json: unknown;
}

const isObj = (v: unknown): v is Record<string, unknown> =>
  v !== null && typeof v === "object" && !Array.isArray(v);

/** The id a scene file is meant to have: its file name without `.json`. */
export function sceneFileId(file: string): string {
  return (file.split("/").pop() ?? file).replace(/\.json$/, "");
}

const message = (id: string, problem: string): string =>
  `Authored scene “${id}” ${problem}. Use kind authored, cite Law excerpts and reference it as authored:${id}.`;

/** Every problem of one scene file, in plain words, in a fixed order. */
export function sceneProblems(input: AuthoredSceneInput, ctx: RuleContext): string[] {
  if (input.json === null) return ["is not valid JSON"];
  const problems: string[] = [];
  const parsed = parseScene(input.json);
  if (!parsed.ok) {
    const first = parsed.issues[0];
    problems.push(
      `does not parse as a scene (${first ? `${first.path || "/"}: ${first.message}` : "invalid"})`,
    );
  }
  const raw = isObj(input.json) ? input.json : {};
  const source = isObj(raw.source) ? raw.source : {};
  const id = sceneFileId(input.file);
  if (typeof raw.id === "string" && raw.id !== id) {
    problems.push(`has id “${raw.id}”, which differs from its file name “${id}.json”`);
  }
  if (raw.kind !== "authored") {
    problems.push(`has kind “${String(raw.kind)}”, not authored`);
  }
  if (source.type !== "authored") {
    problems.push(`has source type “${String(source.type)}”, not authored`);
  }
  if (source.shippable !== true) problems.push("is not shippable");
  const sourceIds = Array.isArray(source.sourceIds) ? source.sourceIds : [];
  if (sourceIds.length === 0) problems.push("cites no Law excerpt");
  for (const cited of sourceIds) {
    const [sourceId = "", excerptId] = String(cited).split("#");
    if (excerptId === undefined || registryExcerptSha(sourceId, excerptId, ctx) === undefined) {
      problems.push(`cites “${String(cited)}”, which is not an excerpt of the source registry`);
    }
  }
  return problems;
}

/** The scene ids a Watch Gym mission points at as media: an `authored:` ref, or a scene the folder holds. */
function authoredMedia(mission: MissionInput, authoredIds: ReadonlySet<string>): string[] {
  const found: string[] = [];
  const visit = (value: unknown, key: string | null): void => {
    if (typeof value === "string") {
      const ref = AUTHORED.exec(value)?.[1];
      if (ref !== undefined) found.push(ref);
      else if (key === "scene" && authoredIds.has(value)) found.push(value);
      return;
    }
    if (Array.isArray(value)) for (const item of value) visit(item, key);
    else if (isObj(value)) for (const [k, v] of Object.entries(value)) visit(v, k);
  };
  let raw: unknown = null;
  try {
    raw = JSON.parse(mission.text);
  } catch {
    return [];
  }
  const media = isObj(raw) ? { media: raw.media, fallback: raw.fallback } : null;
  visit(media, null);
  return [...new Set(found)];
}

function scenes(ctx: RuleContext): Issue[] {
  const issues: Issue[] = [];
  const inputs = ctx.authoredScenes ?? [];
  for (const input of inputs) {
    const id = sceneFileId(input.file);
    for (const problem of sceneProblems(input, ctx)) {
      issues.push({
        file: input.file,
        line: lineIn(input.text, problem.includes("kind") ? "kind" : "source"),
        ruleId: RULE_ID,
        message: message(id, problem),
      });
    }
  }
  // An authored scene is never a Watch Gym clip (D-06).
  const ids = new Set(inputs.map((i) => sceneFileId(i.file)));
  for (const mission of ctx.missions) {
    const missionId = String(safeObj(mission.text).id ?? "");
    for (const id of authoredMedia(mission, ids)) {
      issues.push({
        file: mission.file,
        line: lineIn(mission.text, id),
        ruleId: RULE_ID,
        message: message(
          id,
          `is the media of Watch Gym mission “${missionId}”, and an authored scene is never a clip`,
        ),
      });
    }
  }
  return issues;
}

function safeObj(text: string): Record<string, unknown> {
  try {
    const v: unknown = JSON.parse(text);
    return isObj(v) ? v : {};
  } catch {
    return {};
  }
}

/** Every `authored:<id>` string under the props of one step interaction, at any depth. */
function propRefs(value: unknown, out: string[]): void {
  if (typeof value === "string") {
    if (AUTHORED.test(value)) out.push(value);
    return;
  }
  if (Array.isArray(value)) for (const item of value) propRefs(item, out);
  else if (isObj(value)) for (const v of Object.values(value)) propRefs(v, out);
}

/** A lesson names only scenes that exist: in interaction props and in `<Visual scene>`. */
function lessonRefs(lesson: LessonInput, ctx: RuleContext): Issue[] {
  const known = new Set((ctx.authoredScenes ?? []).map((s) => sceneFileId(s.file)));
  const issues: Issue[] = [];
  const check = (ref: string, file: string, line: number) => {
    const id = AUTHORED.exec(ref)?.[1];
    if (id === undefined || known.has(id)) return;
    issues.push({
      file,
      line,
      ruleId: RULE_ID,
      message: message(id, "is not in content/scenes/"),
    });
  };
  if (lesson.spec) {
    for (const step of lesson.spec.steps) {
      const refs: string[] = [];
      propRefs(step.interaction?.props, refs);
      for (const ref of refs) check(ref, lesson.specPath, lineIn(lesson.specText, ref));
    }
  }
  if (!lesson.parseError) {
    walk(asNode(lesson.tree), (node) => {
      if (!isJsxElement(node) || node.name !== "Visual") return;
      const ref = stringAttribute(node, "scene");
      if (ref === undefined) return;
      check(ref, lesson.mdxPath, lineOf(node));
    });
  }
  return issues;
}

export const authoredScenesRules: readonly RuleEntry[] = [
  { id: RULE_ID, run: lessonRefs, runOnce: scenes },
];
