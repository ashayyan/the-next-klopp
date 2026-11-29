// The two storage-error states of home and `/progress` (06-UI-SPEC "Storage errors on home and
// `/progress`", 06-15, 06-17). No IndexedDB (a private window): one muted status line, lessons still
// run on the memory store. A database upgrade held up by another tab: the one danger panel with
// "Reload page". One module so both pages say the same words.
import { type ReactNode, type Ref, useEffect, useState } from "react";
import { onStoreStatus, type StoreStatus } from "../progress/store.ts";
import { StatusPanel } from "../ui/shell/StatusPanel.tsx";

/** The store status as it changes: another tab upgrading the database makes it "blocked". */
export function useStoreStatus(initial: StoreStatus): StoreStatus {
  const [status, setStatus] = useState(initial);
  useEffect(() => {
    setStatus(initial);
    return onStoreStatus(setStatus);
  }, [initial]);
  return status;
}

/** No IndexedDB (a private window): one muted status line; lessons still run on the memory store. */
export function UnavailableLine({ className }: { className: string }) {
  return (
    <p data-storage-status="unavailable" role="status" className={className}>
      Progress can’t be saved in this window, so it lasts until you close it. Open the app in a
      normal window to keep it.
    </p>
  );
}

/** A database upgrade held up by another tab. `h1` when it replaces a whole page, else `h2`. */
export function BlockedPanel({
  headingLevel,
  headingRef,
}: {
  headingLevel: 1 | 2;
  headingRef?: Ref<HTMLHeadingElement>;
}): ReactNode {
  return (
    <StatusPanel
      headingLevel={headingLevel}
      {...(headingRef ? { headingRef } : {})}
      tone="danger"
      heading="The app was updated in another tab"
      body="Close the other tabs of The Next Klopp, then reload this page."
      primary={{ label: "Reload page", onClick: () => window.location.reload() }}
    />
  );
}
