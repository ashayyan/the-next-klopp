// The route error boundary (05-UI-SPEC "Not-found and app error"): attached as `ErrorBoundary` to
// every route in src/routes.ts. A thrown route error or a failed lazy chunk lands here instead of
// a blank page. It shows the app bar, the plain-words explanation, "Reload page" and a closed
// "Error details" disclosure holding the error message only: never a stack (threat T-05-33).
import { useRef } from "react";
import { isRouteErrorResponse, useRouteError } from "react-router";
import { AppBar } from "../ui/shell/AppBar.tsx";
import { StatusPanel } from "../ui/shell/StatusPanel.tsx";
import { usePageTitle } from "../ui/shell/usePageTitle.ts";

/** The message of whatever was thrown, as plain text. */
export function errorMessage(error: unknown): string {
  if (isRouteErrorResponse(error)) {
    return `${error.status}${error.statusText ? ` ${error.statusText}` : ""}`;
  }
  if (error instanceof Error) return error.message;
  if (typeof error === "string") return error;
  return "Unknown error";
}

export default function RouteError() {
  const error = useRouteError();
  const heading = useRef<HTMLHeadingElement>(null);
  usePageTitle("This page hit an error", { heading });
  return (
    <>
      <AppBar />
      <main
        id="content"
        tabIndex={-1}
        className="mx-auto w-full max-w-360 px-4 pt-8 pb-12 outline-none md:px-6 lg:pt-12 lg:pb-16 xl:px-8"
      >
        <StatusPanel
          className="max-w-[65ch]"
          tone="danger"
          headingLevel={1}
          headingRef={heading}
          heading="This page hit an error"
          body="Reload the page. If it happens again, copy the address and the details below into your next build session."
          primary={{ label: "Reload page", onClick: () => window.location.reload() }}
        >
          <details className="text-label">
            <summary className="inline-flex min-h-11 cursor-pointer items-center outline-offset-2 focus-visible:outline-2 focus-visible:outline-focus-ring">
              Error details
            </summary>
            <p className="mt-2 break-words text-ink-muted">{errorMessage(error)}</p>
          </details>
        </StatusPanel>
      </main>
    </>
  );
}
