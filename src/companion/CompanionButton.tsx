// The app bar's way into Libero, the local study companion (ADR 0030, BUD-01). Only this button sits
// in the shell; the panel, the client and the pairing store load on the first press (ADR 0013, 220 KB
// gzip shell budget), and the panel's first request to the service follows that click, which Chrome's
// Local Network Access prompt needs. A chunk that cannot load leaves the button as it was; the next
// press tries again.
import { type ComponentType, useState } from "react";
import { CONTROL_BASE } from "../ui/Button.tsx";
import { BuddyIcon } from "../ui/icons/index.tsx";

export interface CompanionPanelProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const BUDDY_BUTTON_NAME = "Libero, your study buddy";

export function CompanionButton() {
  const [Panel, setPanel] = useState<ComponentType<CompanionPanelProps> | null>(null);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  function press() {
    if (Panel) {
      setOpen(true);
      return;
    }
    if (loading) return;
    setLoading(true);
    import("./CompanionPanel.tsx").then(
      (mod) => {
        setPanel(() => mod.default);
        setOpen(true);
        setLoading(false);
      },
      () => setLoading(false),
    );
  }

  return (
    <>
      <button
        type="button"
        aria-label={BUDDY_BUTTON_NAME}
        aria-haspopup="dialog"
        aria-busy={loading ? true : undefined}
        data-companion-button
        onClick={press}
        className={`${CONTROL_BASE} min-w-11 rounded-md border border-control-border bg-transparent text-ink hov:bg-surface-panel xl:px-3`}
      >
        <BuddyIcon />
        <span className="max-xl:sr-only">Libero</span>
      </button>
      {Panel ? <Panel open={open} onOpenChange={setOpen} /> : null}
    </>
  );
}
