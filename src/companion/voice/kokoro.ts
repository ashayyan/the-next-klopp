// Kokoro-82M input and output helpers (BUD-04, ADR 0033), pure so they run in tests. The model takes
// phoneme ids framed by the pad id 0 ("$ A $" in its tokenizer.json), a 256-wide style row picked by
// the token count from the voice file, and a speed; it returns 24 kHz samples and per-token durations
// in 40 fps frames. Adapted from HeadTTS 1.4.0 worker-tts.mjs (MIT, Mika Suominen), which does the
// same through transformers.js.

export const SAMPLE_RATE = 24_000;
export const STYLE_DIM = 256;
export const FRAME_RATE = 40;
/** The model's context is 512 ids including the two pads. */
export const MAX_PHONEME_IDS = 510;

/** The phoneme vocabulary of the model's tokenizer.json (`model.vocab`). */
export function vocabOf(tokenizerJson: unknown): Map<string, number> {
  const vocab = (tokenizerJson as { model?: { vocab?: Record<string, unknown> } })?.model?.vocab;
  const map = new Map<string, number>();
  if (vocab && typeof vocab === "object") {
    for (const [key, value] of Object.entries(vocab)) {
      if (typeof value === "number" && Number.isInteger(value)) map.set(key, value);
    }
  }
  return map;
}

/** Phonemes to model ids: unknown symbols dropped (the tokenizer's normaliser does the same), capped, padded. */
export function phonemeIds(
  phonemes: readonly string[],
  vocab: ReadonlyMap<string, number>,
): number[] {
  const ids: number[] = [];
  for (const p of phonemes.join("")) {
    const id = vocab.get(p);
    if (id !== undefined) ids.push(id);
    if (ids.length === MAX_PHONEME_IDS) break;
  }
  return [0, ...ids, 0];
}

/** The style row for a sentence of `idsLength` ids (pads included), as HeadTTS picks it. */
export function styleRow(voice: Float32Array, idsLength: number): Float32Array {
  const tokens = Math.min(Math.max(idsLength - 2, 0), MAX_PHONEME_IDS - 1);
  const offset = tokens * STYLE_DIM;
  return voice.slice(offset, offset + STYLE_DIM);
}

/**
 * Silences from the G2P step ([phoneme index, ms]) as [time ms, ms] on the model's timeline: the
 * phoneme start times come from the durations (frames), shifted like HeadTTS does.
 */
export function silenceTimes(
  durations: ArrayLike<number>,
  silences: readonly [number, number][],
): number[][] {
  const scaler = 1000 / FRAME_RATE;
  const times: number[] = [];
  let t = 0;
  for (let i = 0; i < durations.length; i += 1) {
    times.push(Math.round(t));
    t += scaler * Number(durations[i]);
  }
  times.push(Math.round(t));
  // As HeadTTS: the silence starts 20 ms before the phoneme at its index.
  return silences.map(([index, ms]) => [Math.max(0, (times[index] ?? times.at(-1) ?? 0) - 20), ms]);
}

/**
 * Football names the CMU dictionary says wrong or lacks (CONTEXT D-03), in Kokoro's phoneme set.
 * Keys are upper case like the dictionary. Approximations of the usual English broadcast
 * pronunciation.
 */
export const PRONUNCIATIONS: Readonly<Record<string, string>> = {
  KLOPP: "klˈɔp",
  GUARDIOLA: "ɡwɑɹdiˈOlə",
  RODRI: "ɹˈɑdɹi",
  ARTETA: "ɑɹtˈɛtə",
  ODEGAARD: "ˈOdəɡɔɹ",
  ØDEGAARD: "ˈOdəɡɔɹ",
  SZOBOSZLAI: "sˈɔbɔslI",
  VAR: "vˌiAˈɑɹ",
  XG: "ˌɛksʤˈi",
};

/** The dictionary lines for the overrides (word, tab, phonemes), added after the dictionary loads. */
export function pronunciationLines(): string[] {
  return Object.entries(PRONUNCIATIONS).map(([word, phonemes]) => `${word}\t${phonemes}`);
}
