// The skip link of every page bar (05-UI-SPEC "App bar"; IN-09: the lesson bar has it too).
/**
 * "Skip to content": hidden above the page until focused, then it moves focus to `main#content`
 * (`tabIndex={-1}`). The app bar and the lesson bar both render it (IN-09).
 */
export function SkipLink() {
  return (
    <a
      href="#content"
      data-skip-link
      className="fixed top-2 left-2 z-50 inline-flex min-h-11 -translate-y-[200%] items-center rounded-md border border-control-border bg-surface-raised px-4 text-ink text-label outline-offset-2 focus:translate-y-0 focus:outline-2 focus:outline-focus-ring"
    >
      Skip to content
    </a>
  );
}
