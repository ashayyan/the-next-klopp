// The pairing with Libero (ADR 0030, BUD-01): the token the learner pastes once, kept in the Dexie
// `settings` table under `companion` (per origin, like all local data). A read parses the row with its
// schema and returns null on anything missing or invalid; neither call throws. Loaded only by the
// lazy companion panel, so Dexie never enters the shell chunk through it.
import { now } from "../progress/clock.ts";
import { type CompanionValue, companionValueSchema } from "../progress/schema.ts";
import { getProgressStore, type ProgressStore } from "../progress/store.ts";

export const COMPANION_KEY = "companion";

/** The shape of a token: 32 bytes as base64url, 43 characters. Pasted text is trimmed first. */
export function cleanToken(pasted: string): string | null {
  const text = pasted.trim();
  return /^[A-Za-z0-9_-]{43}$/.test(text) ? text : null;
}

export async function readPairing(store?: ProgressStore): Promise<CompanionValue | null> {
  try {
    const target = store ?? (await getProgressStore());
    const row = await target.settings.get(COMPANION_KEY);
    if (row?.key !== COMPANION_KEY) return null;
    const parsed = companionValueSchema.safeParse(row.value);
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

/** Store a checked token. Resolves true when stored. */
export async function savePairing(token: string, store?: ProgressStore): Promise<boolean> {
  const parsed = companionValueSchema.safeParse({ token, pairedAt: now().toISOString() });
  if (!parsed.success) return false;
  try {
    const target = store ?? (await getProgressStore());
    await target.settings.put({ key: COMPANION_KEY, value: parsed.data });
    return true;
  } catch {
    return false;
  }
}

export async function forgetPairing(store?: ProgressStore): Promise<void> {
  try {
    const target = store ?? (await getProgressStore());
    await target.settings.delete(COMPANION_KEY);
  } catch {
    // Nothing stored is the same as forgotten.
  }
}
