// `<Term id="…">words</Term>` in lesson MDX (LRN-02, D-13): the words open their glossary card in
// place. The entry comes from the glossary slice of virtual:tnk-lessons (only terms an included
// lesson marks), so a lesson file holds no definition text.
import type { ReactNode } from "react";
import { GlossaryTerm } from "../../ui/lesson/GlossaryCard.tsx";
import { glossaryEntry } from "../lessons.ts";

export interface TermProps {
  /** The glossary id in content/glossary.json. */
  id: string;
  children?: ReactNode;
}

export function Term({ id, children }: TermProps) {
  const entry = glossaryEntry(id);
  if (!entry) return <>{children}</>;
  return (
    <GlossaryTerm term={entry.term} definition={entry.definition}>
      {children}
    </GlossaryTerm>
  );
}
