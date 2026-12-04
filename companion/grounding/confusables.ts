// A confusables skeleton for the deterministic filters (Phase 40 review CR-01; Unicode TR39 §4).
// The deny list (scan.ts) and the memory scanner (memory/scan.ts) are written in plain Latin. A
// look-alike letter from another script (Cyrillic "о", Greek "ο"), a Latin small capital ("ɪ"), a
// fullwidth or mathematical letter, a combining accent, or an invisible character splitting a word
// lets a phrase slip past them while a model still reads it. `skeleton()` folds a text to the Latin
// form the patterns expect. A skeleton is only ever scanned: it is never stored, shown or sent.
//
// NFKC folds fullwidth and mathematical letters, but not letters of another script, so the table
// below maps those: the TR39 confusables (confusables.txt, "MA" table) whose prototype is a basic
// Latin letter, for Cyrillic, Greek, Armenian, Cherokee and the Latin small capitals and IPA letters.
// It covers every letter of the alphabet, so any English word in a pattern is covered.

/** Characters drawn as a blank: they separate words like a space and must scan as one. */
export const BLANKS = /[ᅟᅠㅤﾠ⠀]/gu;
/**
 * Every default-ignorable code point (zero-width characters, joiners, bidi controls, variation
 * selectors and their supplement, tag characters, the combining grapheme joiner, Mongolian
 * selectors) and every other format character.
 */
export const IGNORABLE = /[\p{Default_Ignorable_Code_Point}\p{Cf}]/gu;

/** Latin letter -> its look-alikes in other scripts and in Latin small capitals or IPA. */
const LOOK_ALIKES: Record<string, string> = {
  a: "аɑα⍺ᴀ",
  b: "вʙЬь",
  c: "сϲᴄⅽ",
  d: "ԁᴅ",
  e: "еҽ℮ᴇεɛ",
  f: "ꜰ",
  g: "ɡցɢ",
  h: "һհʜн",
  i: "іıɩιɪᎥ",
  j: "јϳᴊ",
  k: "кκᴋ",
  l: "ӏʟǀ",
  m: "мᴍ",
  n: "ոɴпη",
  o: "оοօᴏσө",
  p: "рρᴘ⍴",
  q: "ԛզ",
  r: "гʀ",
  s: "ѕꜱ",
  t: "тᴛτ",
  u: "υսᴜʋ",
  v: "νѵᴠ",
  w: "ԝѡᴡω",
  x: "хχ",
  y: "уүγʏ",
  z: "ᴢ",
  A: "АΑᎪ",
  B: "ВΒᏴ",
  C: "СϹᏟ",
  D: "Ꭰ",
  E: "ЕΕᎬ",
  G: "ԌᏀ",
  H: "НΗᎻ",
  I: "ІΙӀ",
  J: "ЈᎫ",
  K: "КΚᏦ",
  L: "Ꮮ",
  M: "МΜᎷ",
  N: "Ν",
  O: "ОΟՕ",
  P: "РΡᏢ",
  Q: "Ԛ",
  S: "ЅᏚՏ",
  T: "ТΤᎢ",
  V: "ᏙѴ",
  W: "ԜᎳ",
  X: "ХΧ",
  Y: "ΥҮ",
  Z: "ΖᏃ",
};

const TO_LATIN = new Map<string, string>();
for (const [latin, alikes] of Object.entries(LOOK_ALIKES)) {
  for (const ch of alikes) TO_LATIN.set(ch, latin);
}

/** Digits and signs written for letters inside a word ("ign0re", "pa$$word"). */
const LEET: Record<string, string> = {
  "0": "o",
  "3": "e",
  "4": "a",
  "5": "s",
  "7": "t",
  "@": "a",
  $: "s",
};

/**
 * The Latin skeleton of a text: blanks become spaces, invisible and format characters go, NFKC
 * folds fullwidth and compatibility forms, accents and other combining marks go, and look-alike
 * letters of other scripts become the Latin letter they imitate. Case is kept where the table
 * keeps it.
 */
export function skeleton(text: string): string {
  const once = (t: string) => t.replace(BLANKS, " ").replace(IGNORABLE, "");
  const folded = once(once(text).normalize("NFKC")).normalize("NFD").replace(/\p{M}/gu, "");
  let out = "";
  for (const ch of folded) out += TO_LATIN.get(ch) ?? ch;
  return out.normalize("NFC");
}

/**
 * The views of a text a pattern must miss: the text, its skeleton, and the skeleton with digits
 * and signs inside words read as letters ("1" both as "i" and as "l"). A word needs two letters
 * before its digits are read, so "U23", "4-3-3" and "2017-18" stay as they are.
 */
export function scanViews(text: string): string[] {
  const base = skeleton(text);
  const leet = (one: string) =>
    base.replace(/[\p{L}\p{N}@$]+/gu, (word) => {
      if ((word.match(/\p{L}/gu) ?? []).length < 2 || !/[0-9@$]/.test(word)) return word;
      return word.replace(/[0-9@$]/g, (c) => (c === "1" ? one : (LEET[c] ?? c)));
    });
  return [...new Set([text, base, leet("i"), leet("l")])];
}

/**
 * True when one word mixes Latin letters with letters of another script ("Ignоre" with a Cyrillic
 * "о"): no real word in a note about the learner does, and a mixed word is the usual homoglyph
 * disguise.
 */
export function mixedScript(text: string): boolean {
  for (const word of text.match(/[\p{L}\p{M}]+/gu) ?? []) {
    if (/\p{Script=Latin}/u.test(word) && /(?!\p{Script=Latin})\p{L}/u.test(word)) return true;
  }
  return false;
}
