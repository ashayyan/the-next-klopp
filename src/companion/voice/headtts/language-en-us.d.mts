// Types for the vendored HeadTTS en-us language module (ours; the .mjs is unmodified upstream code).
export interface G2POutput {
  phonemes: string[];
  metadata: {
    phonemes: string[];
    words: string[];
    wtimes: number[];
    wdurations: number[];
    visemes: string[];
    vtimes: number[];
    vdurations: number[];
  };
  /** [phoneme index, silence in ms] */
  silences: [number, number][];
}

export declare class Language {
  constructor(settings?: { trace?: boolean } | null);
  dictionary: Record<string, string[]> | null;
  loadDictionary(dictionary?: string | null, force?: boolean): Promise<void>;
  addToDictionary(line: string): void;
  generate(input: string): G2POutput;
}
