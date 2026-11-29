// The breadcrumb (05-UI-SPEC "Breadcrumb"): a named nav with an ordered list, "/" separators hidden
// from assistive tech, and the last item as the current page (plain text, not a link). Links move
// inside the app without a page load; a modified click (new tab, new window) keeps the browser's own
// behaviour. Reused by the shell pages (05-17).
import type { MouseEvent } from "react";
import { type NavigateFunction, useNavigate } from "react-router";
import { Link } from "../Link.tsx";

export interface BreadcrumbItem {
  label: string;
  /** Absent on the last item, the current page. */
  href?: string;
}

/**
 * A click handler for an in-app `<a href>`: a plain left click navigates with the router; any
 * modifier, another button or an already-handled event falls through to the browser.
 */
export function inAppClick(navigate: NavigateFunction, to: string) {
  return (event: MouseEvent<HTMLAnchorElement>) => {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }
    event.preventDefault();
    navigate(to);
  };
}

export function Breadcrumb({ items, className }: { items: BreadcrumbItem[]; className?: string }) {
  const navigate = useNavigate();
  return (
    <nav aria-label="Breadcrumb" className={className}>
      <ol className="flex flex-wrap items-center gap-x-2 text-label">
        {items.map((item, i) => {
          const last = i === items.length - 1;
          return (
            <li key={item.href ?? item.label} className="flex items-center gap-2">
              {i > 0 ? (
                <span aria-hidden="true" className="text-ink-muted">
                  /
                </span>
              ) : null}
              {last || !item.href ? (
                <span aria-current={last ? "page" : undefined} className="text-ink-muted">
                  {item.label}
                </span>
              ) : (
                <Link
                  variant="standalone"
                  // 44 px wide even for a short word such as "Home" (tap-size).
                  className="min-w-11"
                  href={item.href}
                  onClick={inAppClick(navigate, item.href)}
                >
                  {item.label}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
