// `<Fact source="reg-id">`: a sourced claim in running text. The words stay ordinary prose; the
// chip right after them is what shows the claim is sourced (05-UI-SPEC "<Fact>").
import type { ReactNode } from "react";
import { SourceChip } from "./SourceChip.tsx";

export interface FactProps {
  source: string;
  children?: ReactNode;
}

export function Fact({ source, children }: FactProps) {
  return (
    <>
      {children}
      <SourceChip cite={source} />
    </>
  );
}
