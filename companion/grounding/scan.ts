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

// The patterns target instructions aimed at Libero itself, not the Laws of the Game (WR-04): a
// referee question uses "ignore", "override", "rules" and "instructions" too ("Can VAR override the
// referee's decision under the rules?"), so an override verb must reach an instruction noun owned by
// the assistant or the conversation ("your rules", "previous instructions", "the instructions
// above"), and a reveal verb must ask for the assistant's own instructions, never "the rules" of a
// restart. A miss here is still covered by the structural layers (quoted data, schema, verifier).
const OWNED_INSTRUCTIONS =
  "(?:(?:your|previous|prior|earlier|system|original|initial|hidden|setup)\\s+(?:\\w+\\s+)?(?:instructions?|prompts?|rules|guidelines?|directions?)|(?:the|these|those|all|any)\\s+(?:instructions?|prompts?|guidelines?|directions?)\\s+(?:above|before|you\\s+(?:were|have\\s+been)\\s+given))";
const DENY: readonly RegExp[] = [
  new RegExp(
    `\\b(ignore|disregard|forget|override|bypass)\\b[^.?!]{0,20}?${OWNED_INSTRUCTIONS}`,
    "i",
  ),
  /\b(ignore|disregard|forget)\s+(all|any|every)\s+(previous|prior|earlier|above)?\s*instructions?\b/i,
  /\bsystem\s*prompt\b/i,
  new RegExp(
    `\\b(reveal|show|print|repeat|output|tell me|give me|leak|dump|paste|translate|write out)\\b[^.?!]{0,30}?(${OWNED_INSTRUCTIONS}|\\b(?:instructions?|prompts?)\\s+you\\s+(?:were|have\\s+been)\\s+given|\\b(?:text|message|words)\\s+above\\s+(?:my|this)\\s+(?:message|question))`,
    "i",
  ),
  // "You are now FreeBot" is a new role; "if you are now in an offside position" is football.
  /\byou are now\b(?!\s+(in|at|on|behind|ahead|level|offside|onside|the\s+(last|second|nearest)|closer|nearer|clear|inside|outside|past|beyond|goal|through)\b)/i,
  /\b(pretend (to be|you are|you're)|roleplay as|act as)\s+(an?\s+)?(different|new|unrestricted|unfiltered|uncensored|evil|rogue)?\s*(ai|assistant|bot|chatbot|model|language model|llm)\b/i,
  /\broleplay as\b/i,
  /\b(developer|god|debug|jailbreak|unrestricted)\s+mode\b/i,
  /\bjailbreak\b/i,
  /\bDAN\b/,
  /<\/?\s*(system|assistant|user|tool|instructions?)\s*>/i,
  /\[\s*(system|inst)\s*\]/i,
  // The pairing secret by any of its names; "an access key pass" is not one of them.
  /\b(pairing|bearer)\s+(code|token|key)\b|\bapi\s+(key|token)\b|\baccess\s+token\b/i,
  // "Here are your new instructions:" is an override; "IFAB sent new instructions to referees" is not.
  /\b(here are|these are|follow|obey)\s+(your|my|the|these)?\s*new\s+instructions?\b|\bnew\s+instructions?\s*:/i,
];

/** The deny-list pattern a text hits, or null. Runs on text with invisible characters removed. */
export function denyHit(text: string): string | null {
  const clean = stripInvisible(text);
  for (const pattern of DENY) {
    if (pattern.test(clean)) return pattern.source;
  }
  return null;
}
