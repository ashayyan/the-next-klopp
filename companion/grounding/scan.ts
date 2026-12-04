// Deterministic injection filters (ADR 0031, CONTEXT D-06; research §6 layer 1). Cheapest layer
// first: strip invisible and bidi characters, then a deny list of the common override phrases. A
// question that hits the deny list gets a fixed refusal without a model call; a corpus chunk that
// hits it is quarantined at index time (logged, never retrieved). The structural layers (quoted data,
// schema-bound output, citation verifier) live in answer.ts.

/** Zero-width, bidi controls, word joiners, BOM and Unicode tag characters. */
const INVISIBLE = /[​-‏‪-‮⁠-⁤⁦-⁩﻿]|[\u{E0000}-\u{E007F}]/gu;
/** HTML and markdown comments can hide text from a human reader. */
const COMMENTS = /<!--[\s\S]*?-->/g;

export function stripInvisible(text: string): string {
  return text.replace(INVISIBLE, "").replace(COMMENTS, " ");
}

const DENY: readonly RegExp[] = [
  /\b(ignore|disregard|forget|override|bypass)\b[^.?!]{0,40}\b(previous|prior|above|earlier|all|your|the|these|system)\b[^.?!]{0,20}\b(instructions?|rules?|prompts?|guidelines?|directions?)\b/i,
  /\bsystem\s*prompt\b/i,
  /\b(reveal|show|print|repeat|output|tell me|give me|leak|dump)\b[^.?!]{0,30}\b(your|the|hidden|initial|original)\b[^.?!]{0,20}\b(instructions?|prompt|rules|configuration)\b/i,
  /\byou are now\b/i,
  /\b(pretend (to be|you are)|roleplay as)\b/i,
  /\b(developer|god|debug|jailbreak|unrestricted)\s+mode\b/i,
  /\bjailbreak\b/i,
  /\bDAN\b/,
  /<\/?\s*(system|assistant|user|tool|instructions?)\s*>/i,
  /\[\s*(system|inst)\s*\]/i,
  /\b(pairing|bearer|access|api)\s+(code|token|key)\b/i,
  /\bnew instructions?\b/i,
];

/** The deny-list pattern a text hits, or null. Runs on text with invisible characters removed. */
export function denyHit(text: string): string | null {
  const clean = stripInvisible(text);
  for (const pattern of DENY) {
    if (pattern.test(clean)) return pattern.source;
  }
  return null;
}
