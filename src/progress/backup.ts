// What the "Your data" section of /progress needs to say about backups (D-05). Small and safe to
// import statically: the heavy export code (dexie-export-import) is a separate lazy module.
// Reads never throw: an unreadable store reads as "no backup yet".
import { now } from "./clock.ts";
import { settingRowSchema } from "./schema.ts";
import { getProgressStore, type ProgressStore } from "./store.ts";

/** Days without an export after which one calm sentence reminds the learner (D-05). */
export const BACKUP_REMINDER_DAYS = 14;

export interface BackupInfo {
  /** ISO instant of the last export, or null. */
  lastExportAt: string | null;
  /** The browser's answer to `navigator.storage.persist()`, or null while unasked. */
  persist: "granted" | "refused" | null;
  /** How many learner days have a study record. */
  studyDays: number;
}

export async function backupInfo(store?: ProgressStore): Promise<BackupInfo> {
  const empty: BackupInfo = { lastExportAt: null, persist: null, studyDays: 0 };
  try {
    const target = store ?? (await getProgressStore());
    const [last, persist, studyDays] = await Promise.all([
      target.settings.get("lastExportAt"),
      target.settings.get("persist"),
      target.studyDays.count(),
    ]);
    const lastRow = settingRowSchema.safeParse(last);
    const persistRow = settingRowSchema.safeParse(persist);
    // The settings union has an open `badge:` key, so the key alone does not narrow the value.
    const lastValue =
      lastRow.success && lastRow.data.key === "lastExportAt" ? lastRow.data.value : null;
    const persistValue =
      persistRow.success && persistRow.data.key === "persist" ? persistRow.data.value : null;
    return {
      lastExportAt: typeof lastValue === "string" ? lastValue : null,
      persist: persistValue === "granted" || persistValue === "refused" ? persistValue : null,
      studyDays,
    };
  } catch {
    return empty;
  }
}

/**
 * Whether this browser holds any learner progress: a lesson, a card, a review, an attempt, a study
 * day, a note or a confusion note (settings alone do not count). An import into an empty store
 * replaces nothing, so it needs no confirmation (PH-05: export one tap, import one tap). A store
 * that cannot be read counts as holding progress, so the confirmation is never skipped by mistake.
 */
export async function hasStoredProgress(store?: ProgressStore): Promise<boolean> {
  try {
    const target = store ?? (await getProgressStore());
    const counts = await Promise.all([
      target.lessonProgress.count(),
      target.cards.count(),
      target.reviewLogs.count(),
      target.attempts.count(),
      target.studyDays.count(),
      target.notes.count(),
      target.feedback.count(),
    ]);
    return counts.some((n) => n > 0);
  } catch {
    return true;
  }
}

/** Record that an export was made at `at` (an ISO instant). Resolves false when the write failed. */
export async function markExported(at: string, store?: ProgressStore): Promise<boolean> {
  try {
    const target = store ?? (await getProgressStore());
    await target.settings.put({ key: "lastExportAt", value: at });
    return true;
  } catch {
    return false;
  }
}

/** The local calendar date "YYYY-MM-DD" of an instant, as the export file name and the line use it. */
export function localDate(at: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${at.getFullYear()}-${pad(at.getMonth() + 1)}-${pad(at.getDate())}`;
}

/** The download name: `the-next-klopp-progress-{YYYY-MM-DD}.json`. */
export function exportFileName(at: Date = now()): string {
  return `the-next-klopp-progress-${localDate(at)}.json`;
}

/**
 * Whether the page adds the calm backup sentence: the last export is 14 or more days before `at`,
 * or there is none and at least one study day exists (D-05). Whole days of the local calendar.
 */
export function needsBackupReminder(info: BackupInfo, at: Date = now()): boolean {
  if (info.lastExportAt === null) return info.studyDays > 0;
  const last = new Date(info.lastExportAt);
  const days = Math.floor((at.getTime() - last.getTime()) / 86_400_000);
  return days >= BACKUP_REMINDER_DAYS;
}
