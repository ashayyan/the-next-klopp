import type { ReactNode } from "react";
import { Link } from "../Link.tsx";
import { Popover } from "../Popover.tsx";

/** One registry source of a glossary entry, as its source line shows it. */
export interface GlossarySource {
  publisher: string;
  title: string;
  /** The registry url (http or https); the title links to it. */
  url: string;
}

export interface GlossaryCardProps {
  term: string;
  definition: string;
  /** A small visual for the term (a 240 px static pitch for a formation), with its key. */
  visual?: ReactNode;
  /** One source line each: "Source: {publisher}, “{title}”" with the title as a link. */
  sources?: readonly GlossarySource[];
}

/**
 * The card's body: definition, the visual when the entry has one, then one source line per source.
 * The term is the popover title and the card's name. An entry with no visual draws nothing in the
 * visual slot (06-UI-SPEC "Glossary").
 */
export function GlossaryCard({ term, definition, visual, sources = [] }: GlossaryCardProps) {
  return (
    <div data-glossary-card={term} className="flex flex-col gap-3">
      <p className="text-body">{definition}</p>
      {visual ? (
        <div data-glossary-visual className="w-60 max-w-full empty:hidden">
          {visual}
        </div>
      ) : null}
      {sources.map((source) => (
        <p key={source.url} data-glossary-source className="break-words text-label text-ink-muted">
          Source: {source.publisher}, “
          <Link
            href={source.url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${source.title} (opens in a new tab)`}
          >
            {source.title}
          </Link>
          ”
        </p>
      ))}
    </div>
  );
}

export interface GlossaryTermProps extends GlossaryCardProps {
  /** The words in the sentence that open the card. */
  children: ReactNode;
  /** Classes for the card title (a direction's display face). */
  titleClassName?: string;
}

/**
 * A term inside running text that opens its glossary card. It is a button that reads as ink text
 * with a 1 px underline (2 px on hover); links and terms are never accent (04-UI-SPEC). As a target
 * inside a sentence it is covered by the inline exception of WCAG 2.5.8.
 */
export function GlossaryTerm({
  term,
  definition,
  visual,
  sources,
  children,
  titleClassName,
}: GlossaryTermProps) {
  return (
    <Popover
      title={term}
      titleClassName={titleClassName}
      className="w-72"
      trigger={
        <button
          type="button"
          data-glossary-term={term}
          className="inline cursor-pointer text-ink underline decoration-1 underline-offset-4 outline-offset-2 hov:decoration-2 fv:outline-2 fv:outline-focus-ring data-popup-open:decoration-2"
        >
          {children}
        </button>
      }
    >
      <GlossaryCard term={term} definition={definition} visual={visual} sources={sources} />
    </Popover>
  );
}
