// Brings the confusion notes of a progress export home (06-04, D-21).
//   node scripts/feedback-import.ts <export.json> [--dir feedback]
// A note saved on the Vercel build has no local server to write the feedback file, so it stays in the
// learner's browser and travels in the progress export. This appends the `feedback` rows of that
// export to feedback/<YYYY-MM>.jsonl (the month of each note's createdAt), once: a row whose id and
// createdAt are already in the month file is counted as already there. Exit 0 ok, 1 the file is not a
// progress export, 2 bad arguments or an unreadable file.
// Dependency-light. Erasable TypeScript only. Lines are written with JSON.stringify (T-06-22).
import { appendFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { progressExportSchema } from "../src/progress/schema.ts";
import { monthFile, monthOf } from "./lib/feedback/plugin.ts";

const USAGE = "usage: node scripts/feedback-import.ts <export.json> [--dir feedback]";

/** The identity of a note across the endpoint file and an export. */
function keyOf(row: { id?: number | undefined; createdAt: string }): string {
  return `${row.id ?? ""}|${row.createdAt}`;
}

/** Keys of the notes already in a month file; lines that are not JSON are ignored. */
function knownKeys(path: string): Set<string> {
  const keys = new Set<string>();
  if (!existsSync(path)) return keys;
  for (const line of readFileSync(path, "utf8").split("\n")) {
    if (line.trim() === "") continue;
    try {
      const row = JSON.parse(line) as { id?: unknown; createdAt?: unknown };
      if (typeof row.createdAt === "string") {
        keys.add(
          keyOf({ id: typeof row.id === "number" ? row.id : undefined, createdAt: row.createdAt }),
        );
      }
    } catch {
      // A damaged line is not a note we can match.
    }
  }
  return keys;
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export function main(argv: string[]): number {
  let file: string | undefined;
  let dir = "feedback";
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i] ?? "";
    if (arg === "--dir") {
      const value = argv[++i];
      if (!value) {
        console.error(USAGE);
        return 2;
      }
      dir = value;
    } else if (arg.startsWith("-") || file !== undefined) {
      console.error(USAGE);
      return 2;
    } else {
      file = arg;
    }
  }
  if (file === undefined) {
    console.error(USAGE);
    return 2;
  }

  let text: string;
  try {
    text = readFileSync(file, "utf8");
  } catch {
    console.error(`feedback:import: cannot read ${file}.`);
    return 2;
  }
  let parsed: ReturnType<typeof progressExportSchema.safeParse> | null = null;
  try {
    parsed = progressExportSchema.safeParse(JSON.parse(text));
  } catch {
    parsed = null;
  }
  if (!parsed?.success) {
    console.error(
      `feedback:import: ${file} is not a The Next Klopp progress export. Export again from the Progress page, then run this again.`,
    );
    return 1;
  }

  const table = parsed.data.data.data.find((entry) => entry.tableName === "feedback");
  const rows = table?.tableName === "feedback" ? table.rows : [];
  const byMonth = new Map<string, typeof rows>();
  for (const row of rows) {
    const month = monthOf(row.createdAt);
    byMonth.set(month, [...(byMonth.get(month) ?? []), row]);
  }
  if (byMonth.size === 0) {
    console.log("feedback:import: added 0 notes; 0 were already there.");
    return 0;
  }

  for (const month of [...byMonth.keys()].sort()) {
    const path = monthFile(dir, month);
    if (path === null) {
      console.error(`feedback:import: ${month} is not a month this tool can write.`);
      return 1;
    }
    const known = knownKeys(path);
    const fresh = (byMonth.get(month) ?? []).filter((row) => !known.has(keyOf(row)));
    if (fresh.length > 0) {
      mkdirSync(dir, { recursive: true });
      appendFileSync(path, fresh.map((row) => `${JSON.stringify(row)}\n`).join(""), "utf8");
    }
    const already = (byMonth.get(month) ?? []).length - fresh.length;
    console.log(
      `feedback:import: added ${plural(fresh.length, "note", "notes")} to feedback/${month}.jsonl; ${already} ${already === 1 ? "was" : "were"} already there.`,
    );
  }
  return 0;
}

if (import.meta.main) process.exit(main(process.argv.slice(2)));
