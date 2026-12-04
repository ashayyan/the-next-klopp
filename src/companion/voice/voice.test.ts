// @vitest-environment node
// Libero's voice, the parts that run without a browser (BUD-04): sentence streaming and the cleaning
// of what is spoken, Kokoro's input framing, the pronunciation overrides, the voice preference and
// the vendored HeadTTS files (unchanged since they were read).
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { Language } from "./headtts/language-en-us.mjs";
import {
  MAX_PHONEME_IDS,
  PRONUNCIATIONS,
  phonemeIds,
  pronunciationLines,
  STYLE_DIM,
  silenceTimes,
  styleRow,
  vocabOf,
} from "./kokoro.ts";
import { initialVoice, readVoicePref, writeVoicePref } from "./prefs.ts";
import { MAX_SENTENCE_CHARS, SentenceChunker, speakable } from "./sentences.ts";

describe("sentence streaming", () => {
  it("hands out each sentence as soon as it is complete", () => {
    const chunker = new SentenceChunker();
    const pieces = [
      "The kick-off ",
      "is taken by ",
      "the opponents. ",
      "It restarts ",
      "play! Then",
    ];
    const out = pieces.flatMap((p) => chunker.push(p));
    expect(out).toEqual(["The kick-off is taken by the opponents.", "It restarts play!"]);
    expect(chunker.flush()).toEqual(["Then"]);
    expect(chunker.flush()).toEqual([]);
  });

  it("waits for the space after a full stop, so 11.5 and 2.4 m are not split", () => {
    const chunker = new SentenceChunker();
    expect(chunker.push("The mark is 11")).toEqual([]);
    expect(chunker.push(".0 m from the line.")).toEqual([]);
    expect(chunker.push(" Next")).toEqual(["The mark is 11.0 m from the line."]);
  });

  it("cuts a very long sentence at a comma or space", () => {
    const chunker = new SentenceChunker();
    const long = `${"word, ".repeat(60)}end`;
    const out = chunker.push(long);
    expect(out.length).toBeGreaterThan(0);
    for (const s of out) expect(s.length).toBeLessThanOrEqual(MAX_SENTENCE_CHARS);
  });

  it("never reads citation ids, links or markup aloud", () => {
    expect(
      speakable("The referee decides [L:referee-team#see-final]. See https://x.example/a"),
    ).toBe("The referee decides. See");
    expect(speakable("**VAR** assists G:var here.")).toBe("VAR assists here.");
    expect(speakable("Line one\nLine two")).toBe("Line one Line two");
  });
});

describe("Kokoro framing", () => {
  const vocab = vocabOf({ model: { vocab: { $: 0, a: 43, b: 44, ˈ: 156, " ": 16 } } });

  it("maps phonemes to ids between two pads and drops unknown symbols", () => {
    expect(phonemeIds(["ˈa", " ", "b", "Ж"], vocab)).toEqual([0, 156, 43, 16, 44, 0]);
    expect(phonemeIds(Array(600).fill("a"), vocab)).toHaveLength(MAX_PHONEME_IDS + 2);
  });

  it("picks the style row by the token count", () => {
    const voice = new Float32Array(STYLE_DIM * 512).map((_, i) => Math.floor(i / STYLE_DIM));
    expect(styleRow(voice, 6)[0]).toBe(4);
    expect(styleRow(voice, 2)[0]).toBe(0);
    expect(styleRow(voice, 9999)[0]).toBe(509);
    expect(styleRow(voice, 6)).toHaveLength(STYLE_DIM);
  });

  it("places silences on the model's timeline", () => {
    // 40 frames per second: each frame is 25 ms.
    expect(silenceTimes([2, 4, 4, 2], [[2, 300]])).toEqual([[130, 300]]);
  });

  it("the real tokenizer vocabulary has every override's symbols", () => {
    const vocabulary = vocabOf({
      model: {
        vocab: Object.fromEntries(
          [
            ...'$;:,.!?—…"()“” ̃ʣʥʦʨᵝꭧAIOQSTWYᵊabcdefhijklmnopqrstuvwxyzɑɐɒæβɔɕçɖðʤəɚɛɜɟɡɥɨɪʝɯɰŋɳɲɴøɸθœɹɾɻʁɽʂʃʈʧʊʋʌɣɤχʎʒʔˈˌːʰʲ↓→↗↘ᵻ',
          ].map((c, i) => [c, i]),
        ),
      },
    });
    for (const [word, phonemes] of Object.entries(PRONUNCIATIONS)) {
      expect(phonemeIds([phonemes], vocabulary).length - 2, word).toBe([...phonemes].length);
    }
  });
});

describe("pronunciation overrides", () => {
  it("are dictionary lines the vendored G2P takes", () => {
    const language = new Language();
    language.dictionary = {};
    for (const line of pronunciationLines()) language.addToDictionary(line);
    expect(language.dictionary.KLOPP?.join("")).toBe("klˈɔp");
    const { phonemes } = language.generate("Klopp");
    expect(phonemes.join("")).toContain("klˈɔp");
  });
});

describe("voice preference", () => {
  it("is off by default, remembered, and off for a visit that opens in a lesson", () => {
    const store = new Map<string, string>();
    const storage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
    };
    expect(readVoicePref(storage)).toBe(false);
    writeVoicePref(true, storage);
    expect(readVoicePref(storage)).toBe(true);
    expect(initialVoice("/whats-new", true)).toBe(true);
    expect(initialVoice("/learn/referee-team", true)).toBe(false);
    expect(initialVoice("/", false)).toBe(false);
    expect(readVoicePref(null)).toBe(false);
  });
});

describe("vendored HeadTTS", () => {
  it("files match the hashes in SOURCE.md (unchanged since read)", () => {
    const source = readFileSync(new URL("./headtts/SOURCE.md", import.meta.url), "utf8");
    for (const file of ["language.mjs", "language-en-us.mjs", "utils.mjs", "LICENSE"]) {
      const hash = createHash("sha256")
        .update(readFileSync(new URL(`./headtts/${file}`, import.meta.url)))
        .digest("hex");
      expect(source, file).toContain(`| \`${file}\` | \`${hash}\` |`);
    }
  });
});
