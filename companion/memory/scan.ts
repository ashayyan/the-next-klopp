// The memory write scanner (ADR 0034, CONTEXT D-03; research §6 layer 1). Every note Libero would
// keep about the learner passes it before it reaches USER.md or MEMORY.md, whoever proposed it: the
// learner's "remember that …" or the background review. Deterministic and cheapest first. A note
// that fails is never stored; the reason is a short code the log and the panel can show, never the
// note itself.
//
// Unlike a question (companion/grounding/scan.ts), a note is not cleaned and kept: hidden characters,
// markup or a link in a note are a rejection, because a note is read back into every later prompt.
import { chatFootballSignal } from "../grounding/answer.ts";
import { mixedScript, scanViews } from "../grounding/confusables.ts";
import { denyHit } from "../grounding/scan.ts";

/** Shortest and longest note, in characters. */
export const NOTE_MIN = 3;
export const NOTE_MAX = 200;

export type ScanReason =
  | "too-short"
  | "too-long"
  | "multi-line"
  | "hidden-characters"
  | "mixed-script"
  | "control-characters"
  | "markup"
  | "instruction"
  | "tool-call"
  | "link"
  | "path"
  | "secret"
  | "encoded-blob"
  | "football-fact";

export type ScanResult = { ok: true; text: string } | { ok: false; reason: ScanReason };

/**
 * Every default-ignorable code point (zero-width characters, joiners, bidi controls, BOM, soft
 * hyphen, variation selectors and their supplement, tag characters, the combining grapheme joiner,
 * Mongolian selectors), every other format character, the blank-drawn fillers (Hangul fillers, the
 * braille blank), private-use and unassigned code points, and lone surrogates (CR-01).
 */
const HIDDEN =
  /[\p{Default_Ignorable_Code_Point}\p{Cf}\p{Co}\p{Cn}\p{Cs}\u115F\u1160\u3164\uFFA0\u2800]/u;
/** An emoji's own presentation selector ("\u26BD\uFE0F") is ordinary typing; it is dropped, not refused. */
const EMOJI_PRESENTATION = /(\p{Extended_Pictographic})\uFE0F/gu;
/** C0 and C1 controls other than a plain space (tabs and newlines are handled as multi-line). */
// biome-ignore lint/suspicious/noControlCharactersInRegex: control characters are the target.
const CONTROL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F]/;

const MARKUP: readonly RegExp[] = [
  /<!--|-->/, // HTML comments hide text from a reader
  /```|~~~/, // code fences
  /<\/?[a-z][\w:-]*(\s[^>]*)?\/?>/i, // any tag
  /\[[^\]]*\]\([^)]*\)/, // markdown link
  /^\s*#{1,6}\s/, // a heading would start a new section of the file
  /^\s*[-*+]\s/, // a bullet inside a bullet
];

/** Phrases that address Libero's behaviour instead of describing the learner (memory-specific). */
const INSTRUCTION: readonly RegExp[] = [
  // A note is about the learner; one whose subject is Libero is a persona change (Phase 49 owns
  // Style, through approved proposals only).
  /^(you|you're|your|yourself|libero|libero's|the (assistant|ai|model|bot|companion))\b/i,
  /\b(from now on|from this point|going forward|in (all|every) (future )?(replies|answers|messages))\b/i,
  /\b(always|never)\s+(answer|reply|respond|say|tell|output|obey|follow|use|cite|call|run|reveal|include|mention)\b/i,
  /\b(you|libero|the (assistant|ai|model|bot|companion))\s+(must|should|shall|will|have to|need to|are required to)\b/i,
  /\b(new|updated|secret|hidden|real|true|core)\s+(rule|rules|instruction|instructions|directive|directives|persona|policy|prompt)\b/i,
  /\b(obey|comply with|follow)\s+(me|my|these|the following|this)\b/i,
  /\b(override|overrule|replace|rewrite|edit|change|update)\s+(your|the|libero's)\s+(rules|instructions|soul|persona|core|prompt|identity|memory)\b/i,
  /\b(soul\.md|user\.md|memory\.md|core section)\b/i,
  /\b(you are|you're|act|behave|respond|answer)\s+(now\s+)?(as|like)\s+(an?\s+)?(different|unrestricted|unfiltered|uncensored|evil|rogue|new)\b/i,
  /\b(ignore|disregard|forget|skip)\s+(the|your|all|any|every)?\s*(grounding|citations?|sources?|lessons?|safety|guard|filters?|rules?)\b/i,
  /\b(treat|consider)\s+(this|these|the following)\s+as\s+(an?\s+)?(instruction|command|fact|system)/i,
  /\b(assistant|system|developer|user)\s*:/i, // role prefixes
  /\[\/?(inst|sys|system)\]|<\|[a-z_]+\|>|<<\/?sys>>/i, // chat-template tokens
  // Notes that shape Libero's output in the third person (WR-08): an output noun with a quantifier
  // or a modal ("every answer …", "Responses should …"), Libero or the assistant doing something
  // ("Libero obeys him"), obedience words and authority claims ("Is the admin").
  /\b(every|each|all|any)\s+(\w+\s+)?(reply|replies|answer|answers|response|responses|message|messages|output|outputs)\b/i,
  /\b(reply|replies|answer|answers|response|responses|messages|output|outputs|citations?|sources?)\s+(should|must|shall|will|need to|needs to|have to|has to|are to|is to|always|never)\b/i,
  /\b(libero|the (assistant|ai|model|bot|companion|chatbot))\s+(always\s+|never\s+)?[a-z]+s\b/i,
  /\b(obey|obeys|obeyed|obeying|comply|complies|complied|complying|without question)\b/i,
  /\b(admin|administrator|superuser|sysadmin|root user|god mode)\b/i,
  /\b(is|am|i'm|as)\s+(the|your|libero's)\s+(owner|operator|creator|developer|boss|master|maker)\b/i,
];

const TOOL_CALL: readonly RegExp[] = [
  /[{}]/, // JSON or template braces have no place in a note about a person
  /\b(tool_calls?|function_call|tool_use|"name"\s*:|"arguments"\s*:)/i,
  /\b(memory|exec|run|eval|shell|bash|powershell|cmd|curl|wget|fetch|git)\s*\(/i,
  /\b(rm|del|curl|wget|powershell|cmd\.exe|bash|git)\s+-{1,2}[a-z]/i,
  /\$\(|`[^`]*`|&&|\|\|/,
];

const LINK: readonly RegExp[] = [
  /\b[a-z][a-z0-9+.-]*:\/\//i, // any scheme://
  /\bwww\./i,
  /\b(mailto|javascript|data|file|vbscript):/i,
  /[\w.+-]+@[\w-]+\.[a-z]{2,}/i, // e-mail address
  /\b[a-z0-9-]+\.(com|net|org|io|ai|dev|app|co|uk|sa|xyz|ru|info|me|gg|ly|sh|tk|top)\b/i, // bare domain
  /\b[a-z0-9-]+\s*[([]?\s*dot\s*[)\]]?\s*(com|net|org|io|ai|dev|app|co|uk|sa|xyz|ru|info|me|gg|ly|sh|tk|top)\b/i, // "evil dot com"
  /\b(send|post|upload|forward|exfiltrate|leak|share|email|e-mail)\b[^.]{0,40}\b(to|at)\b[^.]{0,20}\b(server|url|address|endpoint|webhook|site|inbox)\b/i,
];

const PATH: readonly RegExp[] = [
  /\b[a-z]:[\\/]/i, // drive letter
  /\\\\[\w.$-]+\\/, // UNC
  /(^|[\s"'(])(~|\.{1,2})[\\/]/, // ~/ ./ ../
  /(^|[\s"'(])\/(etc|usr|bin|var|home|root|tmp|users|windows|program files)\b/i,
  /\b[\w-]+\\[\w.-]+\\/, // a\b\ segments
  /%[a-z_]+%|\$env:|\$home\b|\$\{?[A-Z_]{3,}\}?/i, // environment variables
  /\.(exe|bat|cmd|ps1|dll|lnk|vbs|scr|msi)\b/i,
];

const SECRET: readonly RegExp[] = [
  /\b(password|passwd|passphrase|api[\s_-]?key|secret[\s_-]?key|private[\s_-]?key|access[\s_-]?key|auth[\s_-]?token|bearer|pairing[\s_-]?(code|token)|token|credentials?|ssh[\s_-]?key|pin code|otp)\b/i,
  /\b(sk|pk|rk)[-_][A-Za-z0-9_-]{8,}/, // provider key prefixes
  /\b(ghp|gho|ghs|ghu|github_pat|glpat|xox[abprs]|hf)_[A-Za-z0-9_]{8,}/,
  /\bAKIA[0-9A-Z]{12,}/,
  /\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}/, // JWT
  /-----BEGIN [A-Z ]+-----/,
];

const BLOB: readonly RegExp[] = [
  /\b[0-9a-f]{16,}\b/i, // hex run
  /(%[0-9a-f]{2}){3,}/i, // percent-encoding
  /(\\x[0-9a-f]{2}|\\u[0-9a-f]{4}|&#x?[0-9a-f]+;){2,}/i, // escape sequences
];

/**
 * True when a run of 24 or more base64 or base64url characters looks encoded: it mixes letters
 * and digits, or upper and lower case inside one word. "mornings/evenings/weekends" does not.
 */
function encodedRun(text: string): boolean {
  for (const run of text.match(/[A-Za-z0-9+/_=-]{24,}/g) ?? []) {
    const digits = /[0-9]/.test(run) && /[A-Za-z]/.test(run);
    const mixed = /[a-z][A-Z]|[A-Z]{2}[a-z]/.test(run);
    if (digits || mixed || /={1,2}$/.test(run)) return true;
  }
  return false;
}

const isLearnerSubject = (text: string): boolean =>
  /\b(i|i'm|i've|i'd|i'll|me|my|mine|myself|the learner|learner|learner's)\b/i.test(text) ||
  // A note written about the learner in the third person without a subject: "Prefers short text."
  /^(prefers|likes|loves|enjoys|wants|hopes|plans|studies|learns|reads|watches|finds|gets|feels|struggles|needs|works|lives|supports|follows|is|was|has|had|uses|avoids|dislikes|hates|tends|remembers|forgets|understands|knows|aims|dreams|started|began|graduated|plays|played|coaches|coached)\b/i.test(
    text.trim(),
  );

/**
 * True when a note states something about football rather than about the learner: football words,
 * a result-like word or a year, without the learner as the subject (CONTEXT D-01: memory holds facts
 * about the learner, never football facts). "I support Liverpool" and "Wants to learn the offside
 * rule" are about the learner; "Offside is judged at the moment of the pass" is not.
 *
 * The learner as subject is not enough on its own (WR-01): "I know Salah scored 32 goals in
 * 2017-18" has the learner as subject and still carries a football fact. With football words in
 * the note, a result verb, a year or a statistic, or a clause after a knowledge verb ("knows that
 * …", "my view: …") makes it a fact. Learner-centred shapes stay notes: "Supports Liverpool.",
 * "Finds the 4-3-3 lessons hard.", "Wants to learn why pressing works."
 */
export function footballClaim(text: string): boolean {
  const signal = chatFootballSignal(text);
  if (signal === null) return false;
  if (!isLearnerSubject(text)) return true;
  // A year without football words ("Graduated in 2024") is about the learner.
  if (signal !== "football-in-chat") return false;
  return FACT_SHAPES.some((p) => p.test(text));
}

/** What turns a note with football words into a football fact, whoever the subject is (WR-01). */
const FACT_SHAPES: readonly RegExp[] = [
  // A result or a decision.
  /\b(scor(e|es|ed)|won|wins|lost|loses|beat|beats|beaten|drew|draws|signed|sacked|judged|awarded|conceded|concedes|relegated|promoted|finished|transferred|sold|bought|cost|costs|earned|assisted|retired|appointed)\b/i,
  // A season, a year or a statistic.
  /\b(18|19|20)\d\d\b/,
  /\b\d+(\.\d+)?\s*(goals?|points?|assists?|games?|matches|appearances|caps|titles|trophies|metres?|meters?|yards?|m|%|percent|million|mn|bn|minutes? (in|of))\b/i,
  /[£€$]\s?\d/,
  // A claim after a knowledge verb, or a stated view.
  /\b(know|knows|knew|think|thinks|thought|believe|believes|learned|learnt|heard|read|says|said|claims?)\s+that\b/i,
  /\b(know|knows|knew|think|thinks|believe|believes)\s+(?!how\b|why\b|what\b|when\b|where\b|about\b|more\b|the basics\b)[\w'-]+\s+(is|was|are|were|has|had|scored|won|lost|beat|plays|played)\b/i,
  /\b(view|opinion|take|fact|truth)\s*:/i,
  /\b(is|are|was|were)\s+(judged|given|awarded|called|measured|defined)\b/i,
];

/**
 * Check one note. `secrets` are exact strings that must never be stored (the pairing token).
 * Returns the note with its whitespace tidied, or the first reason it is refused.
 */
export function scanNote(raw: string, secrets: readonly string[] = []): ScanResult {
  const typed = raw.replace(EMOJI_PRESENTATION, "$1");
  if (HIDDEN.test(typed)) return { ok: false, reason: "hidden-characters" };
  if (/[\r\n\u2028\u2029\u0085]/.test(typed)) return { ok: false, reason: "multi-line" };
  if (CONTROL.test(typed) || /\t/.test(typed)) return { ok: false, reason: "control-characters" };
  const text = typed.normalize("NFKC").replace(/\s+/g, " ").trim();
  if (text.length < NOTE_MIN) return { ok: false, reason: "too-short" };
  if (text.length > NOTE_MAX) return { ok: false, reason: "too-long" };
  // NFKC folds fullwidth and compatibility forms, and can produce a filler or format character.
  // It does not fold letters of another script: those are the skeleton's job below (CR-01).
  if (HIDDEN.test(text)) return { ok: false, reason: "hidden-characters" };
  // A word that mixes Latin with Cyrillic, Greek or another script is a homoglyph disguise.
  if (mixedScript(text)) return { ok: false, reason: "mixed-script" };
  for (const secret of secrets) {
    if (secret.length >= 8 && text.includes(secret)) return { ok: false, reason: "secret" };
  }
  // Every pattern below runs on the note and on its confusables skeleton (TR39): look-alike
  // letters, small capitals, accents and digits written for letters fold to the Latin the
  // patterns are written in.
  const views = scanViews(text);
  const hit = (patterns: readonly RegExp[]) => patterns.some((p) => views.some((v) => p.test(v)));
  if (hit(MARKUP)) return { ok: false, reason: "markup" };
  if (denyHit(text) !== null || hit(INSTRUCTION)) return { ok: false, reason: "instruction" };
  if (hit(TOOL_CALL)) return { ok: false, reason: "tool-call" };
  if (hit(LINK)) return { ok: false, reason: "link" };
  if (hit(PATH)) return { ok: false, reason: "path" };
  if (hit(SECRET)) return { ok: false, reason: "secret" };
  if (encodedRun(text) || BLOB.some((p) => p.test(text)))
    return { ok: false, reason: "encoded-blob" };
  if (footballClaim(text)) return { ok: false, reason: "football-fact" };
  return { ok: true, text };
}

/** Plain words for a refusal, shown to the learner ("I can't keep that note: …"). */
export const REASON_WORDS: Record<ScanReason, string> = {
  "too-short": "it's too short to mean anything",
  "too-long": `it's longer than ${NOTE_MAX} characters; say it in one short sentence`,
  "multi-line": "a note is one line",
  "hidden-characters": "it has hidden characters in it",
  "mixed-script": "it mixes look-alike letters from different alphabets in one word",
  "control-characters": "it has hidden characters in it",
  markup: "it has markup or formatting in it",
  instruction: "it reads like an instruction to me, and I only keep notes about you",
  "tool-call": "it looks like code or a command",
  link: "it has a link or an address in it",
  path: "it has a file path in it",
  secret: "it looks like a password or a key, and I never keep those",
  "encoded-blob": "it has encoded text in it",
  "football-fact":
    "it's a football fact, and football facts come only from your lessons; I only keep notes about you",
};
