// Memory commands the learner types (ADR 0034, CONTEXT D-04). Recognised without a model call, after
// the deny list: "What do you remember about me?", "Remember that …", "Forget this note" and "Forget
// that …". Anything else is an ordinary chat message.

export type Command =
  | { kind: "recall" }
  | { kind: "remember"; text: string }
  | { kind: "forget"; query: string | null };

/** A greeting or the buddy's name before the command ("Hey Libero, …", "Ok, …"). */
const LEAD = /^\s*((hey|hi|hello|ok|okay|so|and|libero|please)[\s,.!:;-]+)*/i;
const END = /[\s?.!]*$/;

const RECALL: readonly RegExp[] = [
  /^what\s+(do|did|have)\s+you\s+(remember|know|recall|learn(ed|t)?|noted|kept|got|saved|stored)(\s+(about|of|on)\s+(me|myself))?(\s+so\s+far)?$/i,
  /^what\s+(is|'s)\s+in\s+your\s+(notes|memory)(\s+(about|on)\s+me)?$/i,
  /^(show|list|tell|give)\s+me\s+(your|my|the)\s+notes(\s+(about|on)\s+me)?$/i,
  /^(do\s+you\s+remember\s+anything\s+about\s+me|what\s+have\s+you\s+learn(ed|t)\s+about\s+me)$/i,
];

const REMEMBER =
  /^(can\s+you\s+|could\s+you\s+|would\s+you\s+|i\s+want\s+you\s+to\s+)?(please\s+)?(remember|note|keep\s+in\s+mind)(\s+that|\s*:|,)?\s+(?<text>.+)$/i;

// The form without the note's words must name a note explicitly (WR-02): "Forget it" or "ok,
// forget that" is ordinary chat ("never mind") and never deletes anything.
const FORGET_THIS =
  /^(can\s+you\s+|could\s+you\s+)?(please\s+)?forget\s+(this\s+note|that\s+note|the\s+last\s+note|your\s+last\s+note|the\s+(note|thing)\s+you\s+just\s+(noted|kept|saved|learn(ed|t))|what\s+you\s+just\s+(noted|kept|saved|learn(ed|t)))$/i;
const FORGET_THAT =
  /^(can\s+you\s+|could\s+you\s+)?(please\s+)?forget\s+(that|about|the\s+note\s+(that|about)|my\s+note\s+(that|about))\s+(?<query>.+)$/i;

/** The memory command in one message, or null. */
export function parseCommand(message: string): Command | null {
  const text = message.replace(LEAD, "").replace(END, "").trim();
  if (text === "" || text.length > 400) return null;
  if (RECALL.some((p) => p.test(text))) return { kind: "recall" };
  if (FORGET_THIS.test(text)) return { kind: "forget", query: null };
  const that = FORGET_THAT.exec(text);
  if (that?.groups?.query) return { kind: "forget", query: that.groups.query.trim() };
  const remember = REMEMBER.exec(message.replace(LEAD, "").trim());
  const note = remember?.groups?.text?.trim();
  if (!remember || !note) return null;
  // "Remember when we did set pieces?" is not a note: without "that", ":" or "," the note must
  // start with the learner ("Remember I study at night").
  if (remember[4] === undefined && !/^(i|i'm|i've|i'd|my)\b/i.test(note)) return null;
  return { kind: "remember", text: note };
}

/** True when a learner message says something about themselves (a reason to run the review). */
export function disclosesSelf(message: string): boolean {
  const text = message.trim();
  if (text === "" || /\?\s*$/.test(text)) return false;
  return /\b(i|i'm|i am|i've|i'd|my|me)\b/i.test(text);
}
