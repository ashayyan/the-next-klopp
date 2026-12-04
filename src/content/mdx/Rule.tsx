// `<Rule source="reg-id" law="…">`: a rule card (05-UI-SPEC "<Rule …>"). The paraphrase, then the
// regulation date line "Effective from {date} · As of {date}" with its chip, a "Recheck due" badge
// when the as-of date is more than 12 months before the build, and the standalone link to the
// official text. The chip sits on the date line so it stays an inline target inside running text.
// A rule whose Premier League version differs carries `premierLeague` (08-17, UI-SPEC "Track 1
// lessons"): the neutral Badge "Premier League rule" before the text and its own source chip. No
// crest and no League colour; the Badge is the one neutral kind every other status label uses.
// All chrome carries `data-claim-meta`, so neither word counter counts it.
import type { ReactNode } from "react";
import { Link } from "../../ui/Link.tsx";
import { Badge } from "../../ui/lesson/Badge.tsx";
import { Surface } from "../../ui/Surface.tsx";
import type { SourceSummary } from "../lessons.ts";
import { useClaimScope } from "./claimContext.ts";
import { formatIsoDate, isRecheckDue } from "./claimFormat.ts";
import { MissingSourceChip, SourceChip } from "./SourceChip.tsx";

export interface RuleProps {
  source: string;
  /** The law the paraphrase covers ("Law 10"); kept as data, the paraphrase names it in words. */
  law?: string;
  /**
   * The registry id of the Premier League source (`src-pl-laws-2026-27` or `src-pl-handbook-2026-27`)
   * when the League's rule differs from the Law. `source` stays the dated Law the card paraphrases.
   */
  premierLeague?: string;
  children?: ReactNode;
}

/** "Effective from {effective_date} · As of {as_of}" (the one place a middle dot is copy). */
export function ruleDates(source: SourceSummary): string {
  const asOf = `As of ${formatIsoDate(source.as_of)}`;
  return source.effective_date
    ? `Effective from ${formatIsoDate(source.effective_date)} · ${asOf}`
    : asOf;
}

function RecheckBadge({ source }: { source: SourceSummary }) {
  const { buildDate } = useClaimScope();
  if (!isRecheckDue(source.as_of, buildDate)) return null;
  return (
    <span className="ml-2">
      <Badge kind="neutral">Recheck due</Badge>
    </span>
  );
}

/** The date line of a rule's source on its own, for the regulation template's title block. */
export function RuleDateLine({ cite, className }: { cite: string; className?: string }) {
  const scope = useClaimScope();
  const source = scope.source(cite);
  if (!source) return null;
  return (
    <p data-claim-meta data-rule-dates className={`text-label text-ink-muted ${className ?? ""}`}>
      {ruleDates(source)}
      <RecheckBadge source={source} />
    </p>
  );
}

/** "Premier League rule" and the League source's chip, ahead of the rule's text. */
function PremierLeagueLine({ cite }: { cite: string }) {
  return (
    <p data-claim-meta data-pl-rule>
      <Badge kind="neutral">Premier League rule</Badge>
      <SourceChip cite={cite} />
    </p>
  );
}

export function Rule({ source: cite, law, premierLeague, children }: RuleProps) {
  const scope = useClaimScope();
  const source = scope.source(cite);
  return (
    <Surface level="panel" className="flex flex-col gap-3 rounded-lg p-4 md:p-6">
      <div data-rule data-law={law} className="flex flex-col gap-2 text-body">
        {premierLeague ? <PremierLeagueLine cite={premierLeague} /> : null}
        {children}
      </div>
      {source ? (
        <>
          {/* Inline flow, not flex: a flex parent would make the chip a block, not an inline target. */}
          <p data-claim-meta data-rule-dates className="text-label text-ink-muted">
            {ruleDates(source)}
            <RecheckBadge source={source} />
            <SourceChip cite={cite} />
          </p>
          <Link
            data-claim-meta
            variant="standalone"
            href={source.url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Read the official text (opens in a new tab)"
            className="self-start text-label"
          >
            Read the official text
          </Link>
        </>
      ) : scope.dev ? (
        <p data-claim-meta>
          <MissingSourceChip />
        </p>
      ) : null}
    </Surface>
  );
}
