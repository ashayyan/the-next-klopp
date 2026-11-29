// The source chip (05-UI-SPEC "SourceChip"): an inline button right after a claim, numbered like
// the item in the screen's source line, that opens the registry entry in a popover. It carries
// `data-claim-meta`, so neither word counter counts it. A registry id that does not resolve shows
// "Source missing" in the dev build only; the validator stops such a lesson from shipping.
// A data-bound stat cites its dataset as `data:<dataset>/<version>`: the chip then opens the data
// credit (attribution, licence, generation date, the field read) with the same rows.
import { Popover } from "../../ui/Popover.tsx";
import { citationKey, citationNumber, datasetOf, useClaimScope } from "./claimContext.ts";
import { type PopoverEntry, SourcePopover } from "./SourcePopover.tsx";

export interface SourceChipProps {
  /** The registry id (or alias) as cited, or a `data:<dataset>/<version>` key. */
  cite: string;
  /** Popover first row, for a data-bound stat whose file did not load. */
  problem?: string;
  /** Popover Data row, for a data-bound stat. */
  data?: string;
  /**
   * `inline` (default) sits inside a sentence and uses the WCAG 2.5.8 inline exception (24 px);
   * `target` stands outside running text and is a full 44 px target.
   */
  size?: "inline" | "target";
}

const SIZE = {
  inline: "min-h-6 min-w-6 leading-[22px]",
  target: "min-h-11 min-w-11 leading-[42px]",
} as const;

// inline-block, not inline-flex: the review's inline-target exception reads `display`.
const CHIP =
  "ml-1 inline-block rounded-sm border border-control-border bg-transparent px-1 text-center align-baseline font-semibold text-label text-ink hov:bg-surface-panel fv:outline-2 fv:outline-offset-2 fv:outline-focus-ring data-popup-open:border-ink data-popup-open:bg-surface-panel";

/** The dev-only stand-in for a chip whose registry id does not resolve. */
export function MissingSourceChip() {
  return (
    <span
      data-claim-meta
      data-source-missing
      className="ml-1 inline-block min-h-6 rounded-sm border border-danger px-1 align-baseline font-semibold text-danger text-label leading-[22px]"
    >
      Source missing
    </span>
  );
}

interface Resolved {
  title: string;
  entry: PopoverEntry;
}

export function SourceChip({ cite, problem, data, size = "inline" }: SourceChipProps) {
  const scope = useClaimScope();
  let resolved: Resolved | null = null;
  const dataset = datasetOf(scope, cite);
  const source = dataset ? undefined : scope.source(cite);
  if (dataset) {
    resolved = {
      title: dataset.attribution,
      entry: {
        publisher: `${dataset.dataset} ${dataset.version}`,
        type: "dataset",
        licence: dataset.licence,
        checked: dataset.generatedAt ?? "",
        url: dataset.url,
      },
    };
  } else if (source) {
    resolved = {
      title: source.title,
      entry: {
        publisher: source.publisher,
        type: source.type,
        licence: source.licence,
        checked: source.as_of,
        effectiveDate: source.effective_date,
        url: source.url,
      },
    };
  }
  if (!resolved) return scope.dev ? <MissingSourceChip /> : null;
  const { title, entry } = resolved;
  const n = citationNumber(scope, cite);
  const name = `Source${n === null ? "" : ` ${n}`}: ${entry.publisher}, ${title}`;
  return (
    <Popover
      tooltip={`Source: ${entry.publisher}`}
      title={title}
      titleClassName="text-body font-semibold"
      trigger={
        <button
          type="button"
          data-claim-meta
          data-source-chip={n ?? ""}
          data-cite={citationKey(scope, cite)}
          aria-label={name}
          aria-haspopup="dialog"
          className={`${CHIP} ${SIZE[size]}`}
        >
          {n ?? "?"}
        </button>
      }
    >
      <SourcePopover entry={entry} problem={problem} data={data} />
    </Popover>
  );
}
