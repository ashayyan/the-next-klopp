// Learner settings in the `settings` table (D-04): a closed set of keys, each with its own value
// schema in src/progress/schema.ts. A read parses the stored row with that schema and falls back to
// the default on anything missing, invalid or unreadable (T-06-07); a write validates first and
// refuses a value the schema rejects. Neither call throws: a failed store means the default, and the
// lesson still runs.
import { now } from "./clock.ts";
import { dayKey } from "./days.ts";
import { type QueueValue, queueValueSchema, type SettingRow, settingRowSchema } from "./schema.ts";
import { getProgressStore, type ProgressStore } from "./store.ts";

/** The keys with a default; the other keys of the table (queue, lastUnit, badges) have their own owners. */
export interface SettingValues {
  focus: boolean;
  captions: boolean;
  reviewCap: 5 | 10 | 15 | 20 | 25 | 30;
}

export type SettingKey = keyof SettingValues;

export const SETTING_DEFAULTS: Readonly<SettingValues> = {
  focus: false,
  captions: true,
  reviewCap: 15,
};

/** The stored value of `key`, or its default. `store` is for tests; the app uses the page store. */
export async function getSetting<K extends SettingKey>(
  key: K,
  store?: ProgressStore,
): Promise<SettingValues[K]> {
  try {
    const target = store ?? (await getProgressStore());
    const row = await target.settings.get(key);
    const parsed = settingRowSchema.safeParse(row);
    if (parsed.success && parsed.data.key === key) {
      return parsed.data.value as SettingValues[K];
    }
  } catch {
    // An unreadable store is the default, never an error in a lesson.
  }
  return SETTING_DEFAULTS[key];
}

/** Validate then write. Resolves true when the value was stored; false when refused or the write failed. */
export async function putSetting<K extends SettingKey>(
  key: K,
  value: SettingValues[K],
  store?: ProgressStore,
): Promise<boolean> {
  const parsed = settingRowSchema.safeParse({ key, value });
  if (!parsed.success) return false;
  try {
    const target = store ?? (await getProgressStore());
    await target.settings.put(parsed.data);
    return true;
  } catch {
    return false;
  }
}

/** The queue of a stored `queue` row, or null when there is none or it is unreadable. */
export function queueOf(row: SettingRow | undefined): QueueValue | null {
  if (row?.key !== "queue") return null;
  const parsed = queueValueSchema.safeParse(row.value);
  return parsed.success ? parsed.data : null;
}

/** The stored review queue of a learner day (`queue` setting), or null when none is stored or it is unreadable. */
export async function readQueue(store: ProgressStore): Promise<QueueValue | null> {
  return queueOf(await store.settings.get("queue"));
}

/**
 * Called after "Reviews a day" changes. When today's queue snapshot exists and no card of it was
 * answered, the snapshot is deleted, so the next visit to /review builds today's queue again with the
 * new number. When a card was already answered the snapshot stays (the learner is mid-session, and
 * "Card 4 of 12 today" must not change), and the new number applies from the next learner day.
 * Resolves true when a snapshot was deleted. Never throws.
 */
export async function dropTodayQueueIfUnanswered(store?: ProgressStore): Promise<boolean> {
  try {
    const target = store ?? (await getProgressStore());
    const queue = await readQueue(target);
    if (queue === null || queue.day !== dayKey(now()) || queue.answered.length > 0) return false;
    await target.settings.delete("queue");
    return true;
  } catch {
    return false;
  }
}
