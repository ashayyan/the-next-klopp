// Activities rule (T0-01, D-36). The Track 0 activities are content, not code: the file
// content/tracks/t00-start-here/activities.json is checked once per validation (`runOnce`),
// whatever the lessons. Each activity opens one of three routes and belongs to one concept of
// research/concept-map.json; messages are the 07-UI-SPEC terminal copy. The entries are read from
// the raw JSON, not from the parsed data, so a route outside the closed enum is reported by name
// ("points at /x, which is not a route") instead of as a schema failure. A file that breaks its
// schema in any other way is reported once, here. Erasable TypeScript only.
import { ACTIVITY_ROUTES, activitiesSchema } from "../../../../src/schemas/activities.ts";
import { lineIn } from "./ids.ts";
import type { Issue, RuleContext, RuleEntry } from "./index.ts";

const FILE = "content/tracks/t00-start-here/activities.json";

/** The first problem of a file that does not parse as an activities file, in plain words. */
export function schemaProblem(text: string): string {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return "it is not valid JSON";
  }
  const parsed = activitiesSchema.safeParse(raw);
  if (parsed.success) return "it breaks the schema";
  const first = parsed.error.issues[0];
  const where = first?.path.join(".") ?? "";
  return `${where === "" ? "(root)" : where}: ${first?.message ?? "invalid"}`;
}

/** The `{ id, route, concept }` strings of each entry of the raw file; a non-string field is left out. */
function rawEntries(text: string): { id: string; route?: string; concept?: string }[] {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return [];
  }
  const list = (raw as { activities?: unknown } | null)?.activities;
  if (!Array.isArray(list)) return [];
  const str = (v: unknown) => (typeof v === "string" ? v : undefined);
  return list.flatMap((entry: unknown) => {
    const e = entry as { id?: unknown; route?: unknown; concept?: unknown } | null;
    const id = str(e?.id);
    if (id === undefined) return [];
    const route = str(e?.route);
    const concept = str(e?.concept);
    return [
      {
        id,
        ...(route === undefined ? {} : { route }),
        ...(concept === undefined ? {} : { concept }),
      },
    ];
  });
}

function activities(ctx: RuleContext): Issue[] {
  const input = ctx.activities;
  if (input === null) return [];
  const issues: Issue[] = [];
  const add = (line: number, message: string) =>
    issues.push({ file: input.file, line, ruleId: "activities", message });

  const concepts = new Set(ctx.conceptMap.concepts.map((c) => c.id));
  for (const entry of rawEntries(input.text)) {
    const line = lineIn(input.text, entry.id);
    if (
      entry.route !== undefined &&
      !(ACTIVITY_ROUTES as readonly string[]).includes(entry.route)
    ) {
      add(
        line,
        `Track 0 activity “${entry.id}” points at ${entry.route}, which is not a route. Fix the route in activities.json.`,
      );
    }
    if (entry.concept !== undefined && !concepts.has(entry.concept)) {
      add(
        line,
        `Track 0 activity “${entry.id}” tags “${entry.concept}”, which is not in research/concept-map.json. Fix the id.`,
      );
    }
  }
  if (issues.length === 0 && input.data === null) {
    add(
      1,
      `${FILE} does not match schemas/activities.schema.json: ${schemaProblem(input.text)}. Fix the file, then validate again.`,
    );
  }
  return issues;
}

const none = (): Issue[] => [];

export const activitiesRules: readonly RuleEntry[] = [
  { id: "activities", run: none, runOnce: activities },
];
