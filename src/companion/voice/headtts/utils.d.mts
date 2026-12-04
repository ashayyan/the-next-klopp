// Types for the vendored HeadTTS utils module (ours; the .mjs is unmodified upstream code).
/** Insert [time ms, duration ms] silences into the samples (the array entries are rewritten). */
export declare function insertSilences(
  samples: Float32Array,
  samplerate: number,
  silences: number[][],
): Float32Array;
