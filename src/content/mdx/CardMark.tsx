// `<CardMark kind="…" />` (08.1-11, UI-SPEC "Cards without hue", STYLE.md §4): a disciplinary card
// drawn in the line system, never in a yellow or red hue — a 3:4 chalk outline rectangle, the
// caution hatched at 45 degrees with 1 px --ink-muted lines, the sending-off solid --ink, each
// named in words under the mark. The validator closes the `kind` list (threat T-08.1-19); the
// component draws nothing for an unknown one, so an unchecked file can never put a hueless guess
// on screen.
import { useId } from "react";
import { isCardMarkKind } from "./cardMarkKinds.ts";

const LABELS = {
  caution: "Caution (yellow card)",
  "sending-off": "Sending-off (red card)",
} as const;

function CautionMark() {
  const hatch = useId();
  return (
    <svg viewBox="0 0 30 40" className="h-16 w-12" aria-hidden="true">
      <defs>
        <pattern
          id={hatch}
          width="5"
          height="5"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(45)"
        >
          <line x1="0" y1="0" x2="0" y2="5" stroke="var(--ink-muted)" strokeWidth="1" />
        </pattern>
      </defs>
      <rect
        x="1"
        y="1"
        width="28"
        height="38"
        fill={`url(#${hatch})`}
        stroke="var(--ink)"
        strokeWidth="2"
      />
    </svg>
  );
}

function SendingOffMark() {
  return (
    <svg viewBox="0 0 30 40" className="h-16 w-12" aria-hidden="true">
      <rect
        x="1"
        y="1"
        width="28"
        height="38"
        fill="var(--ink)"
        stroke="var(--ink)"
        strokeWidth="2"
      />
    </svg>
  );
}

function MarkedFigure({ kind }: { kind: "caution" | "sending-off" }) {
  return (
    <figure data-card-mark={kind} className="m-0 flex flex-col items-start gap-1">
      <span role="img" aria-label={LABELS[kind]} className="flex">
        {kind === "caution" ? <CautionMark /> : <SendingOffMark />}
      </span>
      <figcaption className="text-label text-ink-muted">{LABELS[kind]}</figcaption>
    </figure>
  );
}

export interface CardMarkProps {
  kind: string;
}

export function CardMark({ kind }: CardMarkProps) {
  if (!isCardMarkKind(kind)) return null;
  if (kind === "both") {
    return (
      <div
        data-card-mark="both"
        className="flex flex-col gap-4 min-[768px]:flex-row min-[768px]:gap-6"
      >
        <MarkedFigure kind="caution" />
        <MarkedFigure kind="sending-off" />
      </div>
    );
  }
  return <MarkedFigure kind={kind} />;
}
