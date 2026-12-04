// Whether Libero speaks (BUD-04, CONTEXT D-04): off by default, remembered per origin (localStorage
// is per origin, like the progress database). Inside a lesson voice starts off for that visit even
// when it was left on, so a lesson is never interrupted by surprise; the learner's tap turns it on.
const KEY = "tnk:libero-voice";

export function readVoicePref(storage: Pick<Storage, "getItem"> | null = safeStorage()): boolean {
  try {
    return storage?.getItem(KEY) === "on";
  } catch {
    return false;
  }
}

export function writeVoicePref(
  on: boolean,
  storage: Pick<Storage, "setItem"> | null = safeStorage(),
): void {
  try {
    storage?.setItem(KEY, on ? "on" : "off");
  } catch {
    // Not remembered; it still applies to this visit.
  }
}

/** Voice at the panel's first open: the remembered choice, but never inside a lesson. */
export function initialVoice(pathname: string, remembered: boolean): boolean {
  return remembered && !pathname.startsWith("/learn/");
}

function safeStorage(): Storage | null {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

/**
 * Wake the voice without ever throwing (WR-04): a stale chunk after a deploy or an audio device that
 * will not open must leave the chat usable. Returns false after calling `onFail`.
 */
export async function tryWake(wake: () => Promise<void>, onFail: () => void): Promise<boolean> {
  try {
    await wake();
    return true;
  } catch {
    onFail();
    return false;
  }
}
