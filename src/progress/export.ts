// Export and import of the learner's progress (PROG-01, D-04, ADR 0003). The only importer of
// dexie-export-import; the page loads this module with import() when Export or Import is pressed
// (ADR 0013), so the library never enters the shell chunk.
//
// The file is the library's own `exportDB` JSON plus a top-level `meta`, so Dexie tooling can still
// read it. An import is never trusted: the size is capped before the file is read, the text is
// parsed and every row of every table is checked by its strict Zod schema, and only then is
// anything written. The writer receives our own serialisation of the checked object, never the
// original text, so a file cannot pass one JSON parser and import differently through another
// (parser differential, T-06-10). Nothing is uploaded or sent anywhere: the learner downloads a
// file and picks a file.
import { exportDB, importInto } from "dexie-export-import";
import { APP_VERSION } from "../app-version.ts";
import { now } from "./clock.ts";
import { DB_NAME, DB_VERSION, TABLE_SCHEMA } from "./db.ts";
import {
  EXPORT_SCHEMA_VERSION,
  EXPORT_TABLES,
  type ProgressExportFile,
  progressExportSchema,
} from "./schema.ts";
import { dexieDbOf, getProgressStore, type ProgressStore, type TableRows } from "./store.ts";

/** A file larger than this is refused before it is read (T-06-09). */
export const MAX_IMPORT_BYTES = 20 * 1024 * 1024;

/**
 * Settings rows that belong to this device and origin, not to the learner's progress: the pairing
 * token of the local companion (ADR 0030, T-17-03). An export never carries them, and an import
 * keeps the device's own.
 */
export const DEVICE_SETTING_KEYS: readonly string[] = ["companion"];

const isDeviceRow = (row: unknown): boolean =>
  typeof row === "object" &&
  row !== null &&
  DEVICE_SETTING_KEYS.includes(String((row as { key?: unknown }).key));

type TableName = (typeof EXPORT_TABLES)[number];

export interface ExportCounts {
  lessons: number;
  cards: number;
  notes: number;
  feedback: number;
}

export type ImportFailure =
  | { ok: false; reason: "not-export" }
  | { ok: false; reason: "newer" }
  /** The file was fine but the browser could not store it (quota, blocked database): nothing was changed. */
  | { ok: false; reason: "write-failed" }
  /** The picked file could not be read or checked (the lazy chunk or the read failed), WR-A04. */
  | { ok: false; reason: "read-failed" }
  | { ok: false; reason: "damaged"; table: string; issue: string };

export type ParsedImport =
  | { ok: true; meta: ProgressExportFile["meta"]; counts: ExportCounts; data: ProgressExportFile }
  | ImportFailure;

export interface ExportOptions {
  /** The store to export; the page store when absent. */
  store?: ProgressStore;
  /**
   * Also write `lastExportAt` into the file's settings, so a profile restored from it shows when
   * the backup was made. The page sets it; it is off by default so a round trip is exact.
   */
  stampLastExport?: boolean;
}

// ---- export -------------------------------------------------------------------------------------

/** The rows of every table as the `exportDB` layout, for the memory store (no Dexie to ask). */
async function fromMemory(store: ProgressStore): Promise<ProgressExportFile["data"]> {
  const tables: { name: TableName; schema: string; rowCount: number }[] = [];
  const data: { tableName: TableName; inbound: true; rows: unknown[] }[] = [];
  for (const name of EXPORT_TABLES) {
    const rows = await store[name].toArray();
    tables.push({ name, schema: TABLE_SCHEMA[name], rowCount: rows.length });
    data.push({ tableName: name, inbound: true, rows });
  }
  return {
    databaseName: DB_NAME,
    databaseVersion: DB_VERSION,
    tables,
    data,
  } as ProgressExportFile["data"];
}

/** Everything the learner has stored, as one export file object (D-04). */
export async function exportProgress(options: ExportOptions = {}): Promise<ProgressExportFile> {
  const store = options.store ?? (await getProgressStore());
  const db = dexieDbOf(store);
  let data: ProgressExportFile["data"];
  if (db) {
    const blob = await exportDB(db, { prettyJson: false });
    data = (JSON.parse(await blob.text()) as { data: ProgressExportFile["data"] }).data;
  } else {
    data = await fromMemory(store);
  }
  const exportedAt = now().toISOString();
  const settings = data.data.find((entry) => entry.tableName === "settings");
  if (settings) {
    const rows = (settings.rows as { key: string }[]).filter((r) => !isDeviceRow(r));
    if (options.stampLastExport) {
      const kept = rows.filter((r) => r.key !== "lastExportAt");
      kept.push({ key: "lastExportAt", value: exportedAt } as { key: string });
      settings.rows = kept as typeof settings.rows;
    } else {
      settings.rows = rows as typeof settings.rows;
    }
  }
  const tableInfo = data.tables.find((t) => t.name === "settings");
  if (tableInfo && settings) tableInfo.rowCount = settings.rows.length;
  return {
    formatName: "dexie",
    formatVersion: 1,
    meta: {
      format: "tnk-progress",
      exportSchemaVersion: EXPORT_SCHEMA_VERSION,
      appVersion: APP_VERSION,
      exportedAt,
    },
    data,
  };
}

/**
 * True when `file` would pass the importer's own schema, so a backup that cannot be restored is never
 * offered as a backup (WR-A03). No size check: a large backup is still a backup.
 */
export function isRestorable(file: ProgressExportFile): boolean {
  return progressExportSchema.safeParse(file).success;
}

// ---- import -------------------------------------------------------------------------------------

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

interface IssueLike {
  code?: string;
  message: string;
  path: PropertyKey[];
  keys?: string[];
  errors?: IssueLike[][];
}

/** The issue a learner should read: a union reports the branch that matched the row's own key. */
function pickIssue(issue: IssueLike): IssueLike {
  if (issue.code === "invalid_union" && issue.errors?.length) {
    const branch =
      issue.errors.find(
        (issues) => !issues.some((i) => i.path.length === 1 && i.path[0] === "key"),
      ) ?? issue.errors[0];
    const inner = branch?.[0];
    if (inner) {
      const nested = pickIssue(inner);
      return { ...nested, path: [...issue.path, ...nested.path] };
    }
  }
  return issue;
}

function describeIssue(rawIssue: IssueLike, rowPath: PropertyKey[]): string {
  const issue = pickIssue(rawIssue);
  const where = issue.path.slice(rowPath.length).map(String).join(".");
  const message =
    issue.code === "unrecognized_keys" && issue.keys?.length
      ? `Unrecognized key: ${issue.keys.map((k) => `"${k}"`).join(", ")}`
      : issue.message;
  return where ? `${where}: ${message}` : message;
}

/** The table and first issue of a file that failed the schema. */
function damage(file: unknown, issues: IssueLike[]): ImportFailure {
  const first = issues[0];
  if (!first) return { ok: false, reason: "damaged", table: "file", issue: "Invalid input" };
  const [section, list, index] = first.path;
  if (section === "data" && list === "data" && typeof index === "number") {
    const entry =
      isRecord(file) && isRecord(file.data) ? (file.data.data as unknown[])[index] : undefined;
    const table = isRecord(entry) && typeof entry.tableName === "string" ? entry.tableName : "file";
    if (first.path[3] === "rows" && typeof first.path[4] === "number") {
      const row = first.path[4];
      return {
        ok: false,
        reason: "damaged",
        table,
        issue: `row ${row + 1}, ${describeIssue(first, first.path.slice(0, 5))}`,
      };
    }
    return {
      ok: false,
      reason: "damaged",
      table,
      issue: describeIssue(first, first.path.slice(0, 3)),
    };
  }
  const table = typeof section === "string" ? section : "file";
  return {
    ok: false,
    reason: "damaged",
    table,
    issue: describeIssue(first, first.path.slice(0, 1)),
  };
}

function countsOf(file: ProgressExportFile): ExportCounts {
  const rows = (name: TableName) =>
    file.data.data.find((entry) => entry.tableName === name)?.rows.length ?? 0;
  return {
    lessons: rows("lessonProgress"),
    cards: rows("cards"),
    notes: rows("notes"),
    feedback: rows("feedback"),
  };
}

/**
 * Read a file the learner picked and validate it completely without writing anything. A file
 * over 20 MB is refused before it is read.
 */
export async function parseImport(file: Pick<Blob, "size" | "text">): Promise<ParsedImport> {
  if (file.size > MAX_IMPORT_BYTES) return { ok: false, reason: "not-export" };
  let parsed: unknown;
  try {
    parsed = JSON.parse(await file.text());
  } catch {
    return { ok: false, reason: "not-export" };
  }
  if (!isRecord(parsed) || parsed.formatName !== "dexie" || !isRecord(parsed.meta)) {
    return { ok: false, reason: "not-export" };
  }
  if (parsed.meta.format !== "tnk-progress") return { ok: false, reason: "not-export" };
  const version = parsed.meta.exportSchemaVersion;
  if (typeof version === "number" && version > EXPORT_SCHEMA_VERSION) {
    return { ok: false, reason: "newer" };
  }
  const result = progressExportSchema.safeParse(parsed);
  if (!result.success) return damage(parsed, result.error.issues as IssueLike[]);
  return { ok: true, meta: result.data.meta, counts: countsOf(result.data), data: result.data };
}

/**
 * Replace everything stored with the validated file. The writer gets our serialisation of the
 * checked object with the table list rebuilt from this build's own schema, never the file's text
 * or its `tables` (T-06-10). One Dexie transaction: any failure leaves the stored progress as it
 * was. `store` is for tests; the app uses the page store.
 */
export async function applyImport(data: ProgressExportFile, store?: ProgressStore): Promise<void> {
  const target = store ?? (await getProgressStore());
  const byName = new Map<TableName, unknown[]>(
    data.data.data.map((entry): [TableName, unknown[]] => [
      entry.tableName,
      // A device row in a file is never applied (T-17-03); the device keeps its own below.
      entry.tableName === "settings" ? entry.rows.filter((row) => !isDeviceRow(row)) : entry.rows,
    ]),
  );
  // This device's pairing outlives the replace: it belongs to the device, not to the progress.
  const deviceRows: TableRows["settings"][] = [];
  for (const key of DEVICE_SETTING_KEYS) {
    const row = await target.settings.get(key).catch(() => undefined);
    if (row) deviceRows.push(row);
  }
  byName.set("settings", [...(byName.get("settings") ?? []), ...deviceRows]);
  const db = dexieDbOf(target);
  if (!db) {
    await target.transaction(async (tx) => {
      for (const name of EXPORT_TABLES) {
        const table = tx[name] as {
          clear(): Promise<void>;
          bulkPut(rows: unknown[]): Promise<void>;
        };
        await table.clear();
        await table.bulkPut((byName.get(name) ?? []) as TableRows[TableName][]);
      }
    });
    return;
  }
  const rebuilt = {
    formatName: "dexie",
    formatVersion: 1,
    data: {
      databaseName: DB_NAME,
      databaseVersion: DB_VERSION,
      tables: EXPORT_TABLES.map((name) => ({
        name,
        schema: TABLE_SCHEMA[name],
        rowCount: byName.get(name)?.length ?? 0,
      })),
      data: EXPORT_TABLES.map((name) => ({
        tableName: name,
        inbound: true,
        rows: byName.get(name) ?? [],
      })),
    },
  };
  await importInto(db, new Blob([JSON.stringify(rebuilt)], { type: "text/json" }), {
    clearTablesBeforeImport: true,
    acceptNameDiff: true,
    acceptVersionDiff: true,
  });
}
