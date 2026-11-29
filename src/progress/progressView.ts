// Everything /progress reads, in one snapshot (06-14): the backup lines, the study-day rows, the cards,
// the lesson checkpoints, the stored badge rows and the three settings. One function so the route
// loader and the live query (Dexie, D-01) read the same thing. Reads only: it never writes, so a
// Dexie live query may run it. Never throws; an unreadable store reads as an empty progress.
import { type BackupInfo, backupInfo } from "./backup.ts";
import { now } from "./clock.ts";
import { dayKey } from "./days.ts";
import {
  type CardRow,
  type LessonProgressRow,
  type SettingRow,
  type StudyDayRow,
  settingRowSchema,
} from "./schema.ts";
import { SETTING_DEFAULTS, type SettingValues } from "./settings.ts";
import { getProgressStore, type ProgressStore, type StoreStatus } from "./store.ts";

/** A stored `badge:<trackId>` row: the facts of an earned badge (D-32). */
export interface BadgeRow {
  key: string;
  value: { earnedAt: string; lessonIds: string[] };
}

export interface ProgressView {
  /** The store status when the view was read: `unavailable` without IndexedDB, `blocked` by another tab. */
  status: StoreStatus;
  /** The learner day the view was read on. */
  today: string;
  backup: BackupInfo;
  studyDays: StudyDayRow[];
  cards: CardRow[];
  lessonProgress: LessonProgressRow[];
  badges: BadgeRow[];
  settings: SettingValues;
}

/** The view of an empty store. */
export function emptyProgressView(status: StoreStatus = "ready"): ProgressView {
  return {
    status,
    today: dayKey(now()),
    backup: { lastExportAt: null, persist: null, studyDays: 0 },
    studyDays: [],
    cards: [],
    lessonProgress: [],
    badges: [],
    settings: { ...SETTING_DEFAULTS },
  };
}

function isBadgeRow(row: SettingRow): row is SettingRow & BadgeRow {
  return row.key.startsWith("badge:") && typeof row.value === "object" && row.value !== null;
}

/** The three settings of a list of stored rows, each falling back to its default (T-06-38). */
export function settingsOf(rows: readonly unknown[]): SettingValues {
  const settings: SettingValues = { ...SETTING_DEFAULTS };
  for (const raw of rows) {
    const parsed = settingRowSchema.safeParse(raw);
    if (!parsed.success) continue;
    const row = parsed.data;
    // The settings union has an open `badge:` key, so the key alone does not narrow the value.
    const value = row.value;
    if (row.key === "focus" && typeof value === "boolean") settings.focus = value;
    else if (row.key === "captions" && typeof value === "boolean") settings.captions = value;
    else if (row.key === "reviewCap" && typeof value === "number") {
      settings.reviewCap = value as SettingValues["reviewCap"];
    }
  }
  return settings;
}

export async function readProgressView(store?: ProgressStore): Promise<ProgressView> {
  try {
    const target = store ?? (await getProgressStore());
    const [backup, studyDays, cards, lessonProgress, settingRows] = await Promise.all([
      backupInfo(target),
      target.studyDays.toArray(),
      target.cards.toArray(),
      target.lessonProgress.toArray(),
      target.settings.toArray(),
    ]);
    const badges = settingRows.flatMap((raw) => {
      const parsed = settingRowSchema.safeParse(raw);
      return parsed.success && isBadgeRow(parsed.data) ? [parsed.data] : [];
    });
    return {
      status: target.status,
      today: dayKey(now()),
      backup,
      studyDays,
      cards,
      lessonProgress,
      badges,
      settings: settingsOf(settingRows),
    };
  } catch {
    return emptyProgressView();
  }
}
