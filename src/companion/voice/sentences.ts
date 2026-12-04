// Sentence streaming for Libero's voice (BUD-04, CONTEXT D-04). Tokens arrive a few words at a time;
// the chunker hands out each sentence as soon as it is complete, so speech starts after the first
// sentence instead of the whole reply. What is spoken is cleaned first: citation ids, links and
// markup are never read aloud (the chips are not spoken at all). The text on screen is unchanged:
// it is the caption.

/** A sentence longer than this is cut at its last comma or space, so speech never waits too long. */
export const MAX_SENTENCE_CHARS = 240;

/** The words of a reply as they should be heard: no citation ids, links or markup. */
export function speakable(text: string): string {
  return text
    .replace(/\[(?:[LGSW]:[^\]]*|\d+)\]/g, " ")
    .replace(/\b[LGSW]:[a-z0-9-]+(?:#[a-z0-9-]+)?/g, " ")
    .replace(/https?:\/\/\S+/g, " ")
    .replace(/[*_`#>|~]+/g, " ")
    .replace(/\s+([.,;:!?])/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
}

/** A sentence ends at . ! ? or … (closing quotes and brackets kept), then a space or a new line. */
const END = /[.!?…]["”’)\]]*(?=\s)|\n+/g;

export class SentenceChunker {
  private buffer = "";

  /** Add streamed text; returns the sentences it completed, cleaned, in order. */
  push(piece: string): string[] {
    this.buffer += piece;
    const out: string[] = [];
    let start = 0;
    END.lastIndex = 0;
    for (let match = END.exec(this.buffer); match !== null; match = END.exec(this.buffer)) {
      const end = match.index + match[0].length;
      const sentence = speakable(this.buffer.slice(start, end));
      if (sentence !== "") out.push(sentence);
      start = end;
    }
    this.buffer = this.buffer.slice(start);
    while (this.buffer.length > MAX_SENTENCE_CHARS) {
      const head = this.buffer.slice(0, MAX_SENTENCE_CHARS);
      const cut = Math.max(head.lastIndexOf(", "), head.lastIndexOf(" "));
      const at = cut > 40 ? cut + 1 : MAX_SENTENCE_CHARS;
      const sentence = speakable(this.buffer.slice(0, at));
      if (sentence !== "") out.push(sentence);
      this.buffer = this.buffer.slice(at);
    }
    return out;
  }

  /** The rest when the reply is done (a last sentence without a full stop). */
  flush(): string[] {
    const rest = speakable(this.buffer);
    this.buffer = "";
    return rest === "" ? [] : [rest];
  }
}
