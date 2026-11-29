// Document title and focus on route change (05-UI-SPEC "Accessibility contract"): every page sets
// "{page title} – The Next Klopp" (en dash; home is the app name alone) and moves focus to its `h1`.
// Shared by the lesson frame and the shell pages (05-10, 05-17).
import { type RefObject, useEffect } from "react";

const APP_NAME = "The Next Klopp";

/** "{title} – The Next Klopp", or the app name alone when there is no page title. */
export function pageTitle(title: string | null): string {
  return title ? `${title} – ${APP_NAME}` : APP_NAME;
}

export interface UsePageTitleOptions {
  /** The page `h1` (`tabIndex={-1}`); it takes focus once per title. */
  heading?: RefObject<HTMLElement | null>;
  /** False when something else owns first focus (a deep-linked lesson screen focuses its `h2`). */
  focusHeading?: boolean;
}

/** Sets the document title and focuses the page heading whenever the title changes. */
export function usePageTitle(
  title: string | null,
  { heading, focusHeading = true }: UsePageTitleOptions = {},
): void {
  // biome-ignore lint/correctness/useExhaustiveDependencies: focus moves once per page, not per render
  useEffect(() => {
    document.title = pageTitle(title);
    if (focusHeading) heading?.current?.focus({ preventScroll: true });
  }, [title]);
}
