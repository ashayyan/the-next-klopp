// `<Fact source="reg-id">`: a sourced claim in running text. The words stay ordinary prose; the
// chip right after them is what shows the claim is sourced (05-UI-SPEC "<Fact>"). With the bare
// `trial` attribute the claim is a trial, not adopted Law, so the neutral Badge "Trial, not the
// Law" precedes the words (08.1-11, UI-SPEC E2; the 2026/27 daylight trial of Phase 8 D-10).
import type { ReactNode } from "react";
import { Badge } from "../../ui/lesson/Badge.tsx";
import { SourceChip } from "./SourceChip.tsx";

export interface FactProps {
  source: string;
  trial?: boolean;
  children?: ReactNode;
}

export function Fact({ source, trial, children }: FactProps) {
  return (
    <>
      {trial ? <Badge kind="neutral">Trial, not the Law</Badge> : null}
      {children}
      <SourceChip cite={source} />
    </>
  );
}
