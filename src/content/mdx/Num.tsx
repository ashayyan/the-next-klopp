// `<Num kind="…">`: a number allowed without a source (shirt number, ordinal, formation, time in
// the lesson, a count on screen). No visual change; it only tells the validator the number is
// allowed (05-UI-SPEC "<Num …>").
import type { ReactNode } from "react";

export type NumKind = "shirt" | "ordinal" | "formation" | "time-in-lesson" | "count-on-screen";

export function Num({ kind, children }: { kind: NumKind; children?: ReactNode }) {
  return <span data-num={kind}>{children}</span>;
}
