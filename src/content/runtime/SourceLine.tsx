// The screen's source line (05-UI-SPEC "Source line"): one item per source cited on this screen,
// numbered in order of first appearance, the same numbers as the chips. A registry item reads
// "{n} {publisher}, “{title}”" with the title linking to the registry URL in a new tab. A screen
// with no citation renders nothing, so the source region collapses.
import { Link } from "../../ui/Link.tsx";
import { useClaimScope } from "../mdx/claimContext.ts";

export function SourceLine({ citations }: { citations: readonly string[] }) {
  const scope = useClaimScope();
  if (citations.length === 0) return null;
  return (
    <ol
      data-source-line
      aria-label="Sources"
      className="flex flex-col gap-1 text-label text-ink-muted"
    >
      {citations.map((key, i) => {
        const n = i + 1;
        const source = scope.source(key);
        return (
          <li key={key} data-source-item={n} data-cite={key} className="flex gap-2">
            <span className="shrink-0 font-semibold text-ink">{n}</span>
            {source ? (
              <span className="min-w-0">
                {`${source.publisher}, “`}
                <Link
                  href={source.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${source.title} (opens in a new tab)`}
                >
                  {source.title}
                </Link>
                ”
              </span>
            ) : scope.dev ? (
              <span className="text-danger">Source missing</span>
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}
