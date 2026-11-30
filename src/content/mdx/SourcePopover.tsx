// The body of the source popover (05-UI-SPEC "SourcePopover"): an optional problem row, the
// publisher, a definition list (Type, Licence, Checked, Effective from for regulations, Data for a
// data-bound stat) and the standalone "Open the source" link. The title is the popover's own
// title (SourceChip passes it), so the dialog is named by it. Links come only from the registry
// `url`, a validated http(s) URL, and open in a new tab with no opener (threat T-05-30).
import { Link } from "../../ui/Link.tsx";
import { isAllowedUrl } from "../url.ts";
import { formatIsoDate, typeInWords } from "./claimFormat.ts";

export interface PopoverEntry {
  publisher: string;
  /** The registry type as written ("regulation", "article", "dataset"). */
  type: string;
  licence: string | null;
  /** YYYY-MM-DD (or an ISO timestamp). */
  checked: string;
  effectiveDate?: string;
  /** http(s) URL of the source; no link when absent. */
  url?: string;
}

export interface SourcePopoverProps {
  entry: PopoverEntry;
  /** The first row, for a data-bound stat whose file did not load. */
  problem?: string;
  /** "{dataset} {version}, field {field}" for a data-bound stat. */
  data?: string;
}

function Row({ term, children }: { term: string; children: string }) {
  return (
    <div className="flex gap-2">
      <dt className="shrink-0 text-ink-muted">{term}</dt>
      <dd className="min-w-0 break-words">{children}</dd>
    </div>
  );
}

export function SourcePopover({ entry, problem, data }: SourcePopoverProps) {
  const regulation = entry.type === "regulation";
  return (
    <div data-source-popover className="flex flex-col gap-3">
      {problem ? (
        <p data-source-problem className="text-label">
          {problem}
        </p>
      ) : null}
      <p className="text-label text-ink-muted">{entry.publisher}</p>
      <dl className="flex flex-col gap-1 text-label">
        <Row term="Type">{typeInWords(entry.type)}</Row>
        <Row term="Licence">{entry.licence ?? "Not stated"}</Row>
        {entry.checked ? <Row term="Checked">{formatIsoDate(entry.checked)}</Row> : null}
        {regulation && entry.effectiveDate ? (
          <Row term="Effective from">{formatIsoDate(entry.effectiveDate)}</Row>
        ) : null}
        {data ? <Row term="Data">{data}</Row> : null}
      </dl>
      {entry.url && isAllowedUrl(entry.url) ? (
        <Link
          variant="standalone"
          href={entry.url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Open the source (opens in a new tab)"
          className="self-start text-label"
        >
          Open the source
        </Link>
      ) : null}
    </div>
  );
}
