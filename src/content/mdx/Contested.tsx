// `<Contested sides={[{ claim, source }…]}>`: a contested topic with every side shown and sourced
// (05-UI-SPEC "<Contested …>"). The neutral "Contested" badge (the words are the label, never a
// colour), the topic sentence (the children), then the sides stacked with a 1 px rule between
// them, each with its own chip. `sides` is a static literal, checked by the validator (05-03).
import type { ReactNode } from "react";
import { Badge } from "../../ui/lesson/Badge.tsx";
import { Surface } from "../../ui/Surface.tsx";
import { SourceChip } from "./SourceChip.tsx";

export interface ContestedSideProps {
  claim: string;
  source: string;
}

export interface ContestedProps {
  sides: readonly ContestedSideProps[];
  children?: ReactNode;
}

export function Contested({ sides, children }: ContestedProps) {
  return (
    <Surface level="panel" className="flex flex-col gap-4 rounded-lg p-4 md:p-6">
      <div data-contested className="flex flex-col gap-2">
        <span data-claim-meta className="self-start">
          <Badge kind="neutral">Contested</Badge>
        </span>
        <div className="flex flex-col gap-2 text-body">{children}</div>
      </div>
      <ul className="flex flex-col gap-4">
        {sides.map((side, i) => (
          <li
            key={`${side.source}:${side.claim}`}
            className={i === 0 ? "" : "border-t border-control-border pt-4"}
          >
            <p className="text-body">
              {side.claim}
              <SourceChip cite={side.source} />
            </p>
          </li>
        ))}
      </ul>
    </Surface>
  );
}
