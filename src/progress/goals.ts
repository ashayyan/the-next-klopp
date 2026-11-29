// The learner's goals in the `goals` settings row (T0-03, D-28, D-29): two roles, a short why and one
// if-then plan. A read parses the stored row and gives the empty value on anything missing, invalid or
// unreadable; a write validates first. Neither call throws. Nothing here records whether the page was
// filled, and the value holds no date, deadline or target that could be missed, so there is nothing to
// nag about. The PFSA answer is not here: it lives in `placement.pfsa` (D-26).
import { type GoalsValue, goalsValueSchema } from "./schema.ts";
import { getProgressStore, type ProgressStore } from "./store.ts";

/** The value of a learner who has filled nothing in. */
export const EMPTY_GOALS: Readonly<GoalsValue> = { version: 1 };

/** The stored goals, or the empty value. `store` is for tests; the app uses the page store. */
export async function readGoals(store?: ProgressStore): Promise<GoalsValue> {
  try {
    const target = store ?? (await getProgressStore());
    const row = await target.settings.get("goals");
    if (row?.key === "goals") {
      const parsed = goalsValueSchema.safeParse(row.value);
      if (parsed.success) return parsed.data;
    }
  } catch {
    // An unreadable store is the empty value, never an error on a page.
  }
  return { ...EMPTY_GOALS };
}

/** Validate then write. Resolves true when the value was stored; false when refused or the write failed. */
export async function writeGoals(value: GoalsValue, store?: ProgressStore): Promise<boolean> {
  const parsed = goalsValueSchema.safeParse(value);
  if (!parsed.success) return false;
  try {
    const target = store ?? (await getProgressStore());
    await target.settings.put({ key: "goals", value: parsed.data });
    return true;
  } catch {
    return false;
  }
}
