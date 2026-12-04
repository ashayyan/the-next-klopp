// Citation support (WR-01): a cited block must actually say what the sentence citing it says. An
// id-membership check alone lets an invented sentence ("Arsenal went unbeaten in 2010.") carry a
// chip from any retrieved block, so each answer sentence is checked lexically against the text of
// the blocks it cites before it is kept:
//   - every number written in digits must appear in the cited text (number words count as digits),
//     except a number from the question restated next to one of the block's own;
//   - every capitalised name after the first word must appear in the cited text;
//   - at least one content word must come from the cited text, and at least half of the content
//     words the learner did not supply in the question must.
// Words are matched loosely (case, plurals and other endings: a shared stem of five letters), so a
// paraphrase of the block survives and an invented fact does not. Deterministic and cheap: no model.

const NUMBER_WORDS: Record<string, string> = {
  zero: "0",
  one: "1",
  two: "2",
  three: "3",
  four: "4",
  five: "5",
  six: "6",
  seven: "7",
  eight: "8",
  nine: "9",
  ten: "10",
  eleven: "11",
  twelve: "12",
  thirteen: "13",
  fourteen: "14",
  fifteen: "15",
  sixteen: "16",
  seventeen: "17",
  eighteen: "18",
  nineteen: "19",
  twenty: "20",
  thirty: "30",
  forty: "40",
  fifty: "50",
  sixty: "60",
  seventy: "70",
  eighty: "80",
  ninety: "90",
  hundred: "100",
};

/** Words that carry no fact of their own. */
const STOP = new Set(
  (
    "a an the and or but nor so yet if then than that this these those there here what which who whom whose when where why how " +
    "is are was were be been being am do does did done doing have has had having can could may might must shall should will would " +
    "not no yes it its it's they them their theirs he him his she her hers we us our ours you your yours i me my mine " +
    "of in on at to from by for with without about into onto over under after before during while until up down out off " +
    "as also just only even still very much many more most less least some any each every all both either neither other another " +
    "such same own too again once always never often usually normally sometimes " +
    "lesson lessons block blocks step steps says said say states stated tells told according course learner answer question " +
    "because since though although however therefore thus whether instead rather really actually"
  ).split(/\s+/),
);

/** Lower-case word tokens with number words turned into digits and possessive 's dropped. */
export function tokens(text: string): string[] {
  return (
    text
      .toLowerCase()
      .replace(/[’‘]/g, "'")
      .match(/[\p{L}\p{N}]+(?:'[\p{L}]+)?/gu) ?? []
  ).map((w) => {
    const bare = w.replace(/'s$/, "");
    return NUMBER_WORDS[bare] ?? bare;
  });
}

const isNumber = (w: string) => /^\d+$/.test(w);

/** Content words: numbers, and words of four or more letters that are not stop words. */
export function contentWords(text: string): string[] {
  return tokens(text).filter((w) => isNumber(w) || (w.length >= 4 && !STOP.has(w)));
}

/** Loose match: the same word, or (five letters or more) the same first five letters. */
function makeVocab(text: string): (word: string) => boolean {
  const all = new Set(tokens(text));
  const prefixes = new Set([...all].filter((w) => w.length >= 5).map((w) => w.slice(0, 5)));
  return (word) =>
    all.has(word) || (!isNumber(word) && word.length >= 5 && prefixes.has(word.slice(0, 5)));
}

/** Capitalised words that do not open a sentence: names the cited text must contain. */
function names(sentence: string): string[] {
  // The model sometimes puts two sentences in one "text": each one's first word is not a name.
  return sentence
    .split(/(?<=[.!?:;])\s+/)
    .flatMap((part) => (part.match(/[\p{L}][\p{L}\p{N}'’-]*/gu) ?? []).slice(1))
    .filter((w) => /^\p{Lu}/u.test(w) && w !== "I")
    .map((w) => tokens(w)[0] ?? "")
    .filter((w) => w !== "");
}

export interface Support {
  ok: boolean;
  /** Why the sentence is not supported, for the log and the eval. */
  reason: string | null;
}

/** Whether `citedText` supports `sentence`; `question` words are the learner's own, not new facts. */
export function supports(sentence: string, citedText: string, question = ""): Support {
  const known = makeVocab(citedText);
  const asked = makeVocab(question);
  const words = contentWords(sentence);
  // Digits are strict; a number word ("seven") is matched like any word, as its digits. A number
  // from the learner's question may be restated only next to a number of the cited block, as in
  // "115 m is legal because Law 1 allows 90 m to 120 m"; "the mark is 12 m" on its own is the
  // learner's premise passed off as the lesson's fact.
  const digits = sentence.match(/\d+/g) ?? [];
  const inBlock = (d: string) => known(d) || known(String(Number(d)));
  const missingNumber = digits.find(
    (d) => !inBlock(d) && !(asked(d) && digits.some((other) => other !== d && inBlock(other))),
  );
  if (missingNumber !== undefined) {
    return { ok: false, reason: `number not in the cited block (${missingNumber})` };
  }
  const missingName = names(sentence).find((n) => !known(n));
  if (missingName !== undefined) {
    return { ok: false, reason: `name not in the cited block (${missingName})` };
  }
  if (words.length === 0) return { ok: false, reason: "no content words" };
  const hits = words.filter(known);
  if (hits.length === 0) return { ok: false, reason: "no word of the cited block" };
  const fresh = words.filter((w) => !asked(w));
  if (fresh.length > 0) {
    const freshHits = fresh.filter(known).length;
    if (freshHits / fresh.length < 0.5) {
      return { ok: false, reason: "most new words not in the cited block" };
    }
  }
  return { ok: true, reason: null };
}
