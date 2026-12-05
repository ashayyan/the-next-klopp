// The closed `kind` list of `<CardMark>` (08.1-11, threat T-08.1-19). Plain data, no JSX: the
// validator imports it in a node process, the component imports it for the draw-or-nothing guard.
export const CARD_MARK_KINDS = ["caution", "sending-off", "both"] as const;

export function isCardMarkKind(kind: string): kind is (typeof CARD_MARK_KINDS)[number] {
  return (CARD_MARK_KINDS as readonly string[]).includes(kind);
}
