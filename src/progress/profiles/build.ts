// Test support for the walker's synthetic profiles (D-07, 06-03): builds an export file by writing
// rows into a fake-IndexedDB store and running the REAL `exportProgress`, so a profile can never
// drift from the format the app writes and reads. `writeOrCheckProfile` writes
// tests/walker/profiles/<name>.json when `UPDATE_PROFILES=1`, and otherwise fails if the committed
// file differs. Never imported by app code (the lazy-imports guard allows only this file to reach
// the test helper and the lazy export module). Profiles are synthetic: fixture lesson ids and fixed
// dates, never a real learner's data (T-06-13).
import "../filereader-shim.ts";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { isDeepStrictEqual } from "node:util";
import { exportProgress } from "../export.ts";
import { EXPORT_TABLES, type ProgressExportFile } from "../schema.ts";
import type { TableRows } from "../store.ts";
import { testStore } from "../testing.ts";

/** Fixed so a regenerated profile is byte-stable. */
export const PROFILE_EXPORTED_AT = "2026-11-29T08:00:00.000Z";
export const PROFILE_APP_VERSION = "profile";

export type ProfileRows = { [K in keyof TableRows]?: TableRows[K][] };

const PROFILE_DIR = "tests/walker/profiles";

/** The export file of a store holding exactly `rows`. */
export async function buildProfile(rows: ProfileRows = {}): Promise<ProgressExportFile> {
  const store = await testStore();
  for (const name of EXPORT_TABLES) {
    const table = store[name] as unknown as { put(row: unknown): Promise<unknown> };
    for (const row of rows[name] ?? []) await table.put(structuredClone(row));
  }
  const file = await exportProgress({ store });
  return {
    ...file,
    meta: { ...file.meta, appVersion: PROFILE_APP_VERSION, exportedAt: PROFILE_EXPORTED_AT },
  };
}

/** Write the profile when `UPDATE_PROFILES=1`; otherwise throw if the committed file differs. */
export function writeOrCheckProfile(name: string, profile: ProgressExportFile): void {
  const path = `${PROFILE_DIR}/${name}.json`;
  if (process.env.UPDATE_PROFILES === "1") {
    mkdirSync(PROFILE_DIR, { recursive: true });
    writeFileSync(path, `${JSON.stringify(profile, null, 2)}\n`);
    return;
  }
  let committed: unknown;
  try {
    committed = JSON.parse(readFileSync(path, "utf8"));
  } catch {
    throw new Error(`${path} is missing or unreadable; run with UPDATE_PROFILES=1 to write it`);
  }
  if (!isDeepStrictEqual(committed, JSON.parse(JSON.stringify(profile)))) {
    throw new Error(`${path} differs from the generated profile; run with UPDATE_PROFILES=1`);
  }
}
