// "Your data" on /progress (06-UI-SPEC "Progress /progress" item 4, "Export", "Import", D-04, D-05):
// when the last backup was made, where progress lives, and the two quiet buttons. Export downloads
// a file the learner keeps; Import reads a file the learner picks. Nothing is uploaded, synced or
// sent anywhere (PROG-01). The export code and dexie-export-import load only when a button is
// pressed (ADR 0013). No modal and no badge appear anywhere else because of a backup (D-05).
import { useRef, useState } from "react";
import { formatLongDate } from "../../content/browse.ts";
import {
  type BackupInfo,
  exportFileName,
  localDate,
  markExported,
  needsBackupReminder,
} from "../../progress/backup.ts";
import { now } from "../../progress/clock.ts";
import type { ImportFailure, ParsedImport } from "../../progress/export.ts";
import { Button } from "../../ui/Button.tsx";
import { StatusPanel } from "../../ui/shell/StatusPanel.tsx";
import { useToast } from "../../ui/Toast.tsx";
import { countOf, ImportDialog } from "./ImportDialog.tsx";

export interface BackupSectionProps {
  info: BackupInfo;
  /** Called after an export or an import changed what the page shows (the page reloads its data). */
  onChanged: () => void;
  /** After a replace the page moves focus to its `h1`; this returns that element. */
  headingElement: () => HTMLElement | null;
}

const LINE = "text-label";
const MUTED = "text-ink-muted text-label";

/** Body line of the "can't be imported" panel by reason (06-UI-SPEC "Error state (import)"). */
export function failureBody(failure: ImportFailure): string {
  if (failure.reason === "newer") {
    return "It comes from a newer version of the app. Update the app, then import again.";
  }
  if (failure.reason === "write-failed") {
    return "Your progress could not be saved in this browser, so nothing was changed. Free some space or reload the page, then try this file again.";
  }
  if (failure.reason === "read-failed") {
    return "This file could not be read, so nothing was changed. Reload the page, then pick it again.";
  }
  if (failure.reason === "damaged") {
    return `Part of it is damaged (${failure.table}: ${failure.issue}). Nothing was changed. Export again from the app that made it.`;
  }
  return "It isn’t a The Next Klopp progress export. Pick a file saved with Export progress.";
}

/** Saves `text` as a file the browser downloads. */
function download(name: string, text: string): void {
  const url = URL.createObjectURL(new Blob([text], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.rel = "noopener";
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

type Accepted = Extract<ParsedImport, { ok: true }>;

export function BackupSection({ info, onChanged, headingElement }: BackupSectionProps) {
  const toast = useToast();
  const picker = useRef<HTMLInputElement>(null);
  const replaced = useRef(false);
  const [exportFailed, setExportFailed] = useState(false);
  const [failure, setFailure] = useState<ImportFailure | null>(null);
  const [accepted, setAccepted] = useState<Accepted | null>(null);
  const [open, setOpen] = useState(false);

  const lastBackup = info.lastExportAt
    ? `Last backup: ${formatLongDate(localDate(new Date(info.lastExportAt)))}`
    : "No backup yet.";

  async function exportNow() {
    setExportFailed(false);
    setFailure(null);
    try {
      const { exportProgress, isRestorable } = await import("../../progress/export.ts");
      const file = await exportProgress({ stampLastExport: true });
      // A file the importer would refuse is not a backup: keep the failure line and stamp nothing.
      if (!isRestorable(file)) throw new Error("export does not pass the import schema");
      download(exportFileName(new Date(file.meta.exportedAt)), JSON.stringify(file));
      await markExported(file.meta.exportedAt);
      toast.add({ title: "Progress exported." });
      onChanged();
    } catch {
      setExportFailed(true);
    }
  }

  async function chosen(file: File | undefined) {
    if (!file) return;
    setExportFailed(false);
    setFailure(null);
    try {
      const { parseImport } = await import("../../progress/export.ts");
      const result = await parseImport(file);
      if (result.ok) {
        replaced.current = false;
        setAccepted(result);
        setOpen(true);
      } else {
        setFailure(result);
      }
    } catch {
      // The lazy chunk did not load or the read failed: say so instead of doing nothing.
      setFailure({ ok: false, reason: "read-failed" });
    }
  }

  async function replace() {
    if (!accepted) return;
    // The dialog is already closing; set before the write so focus goes to the heading when it is gone.
    replaced.current = true;
    try {
      const { applyImport } = await import("../../progress/export.ts");
      await applyImport(accepted.data);
    } catch {
      replaced.current = false;
      setFailure({ ok: false, reason: "write-failed" });
      return;
    }
    const { lessons, cards } = accepted.counts;
    toast.add({
      title: `Progress imported: ${countOf(lessons, "lesson", "lessons")}, ${countOf(cards, "review card", "review cards")}.`,
    });
    onChanged();
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <p className={LINE} data-backup-last>
          {lastBackup}
        </p>
        {needsBackupReminder(info, now()) ? (
          <p className={LINE} data-backup-reminder>
            A fresh backup keeps your progress safe if this browser’s data is cleared.
          </p>
        ) : null}
        <p className={MUTED}>
          Progress is stored in this browser at this address. To move it, export here and import
          there.
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button variant="quiet" onClick={() => void exportNow()}>
          Export progress
        </Button>
        <Button variant="quiet" onClick={() => picker.current?.click()}>
          {"Import progress…"}
        </Button>
        <input
          ref={picker}
          type="file"
          accept=".json,application/json"
          data-import-input
          aria-label="Choose a progress file to import"
          // Not a target of its own: "Import progress…" opens it. `hidden` keeps a 1 px box out of the
          // review's tap-size check and out of the tab order; a script can still set its files.
          hidden
          tabIndex={-1}
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            void chosen(file);
          }}
        />
      </div>
      {exportFailed ? (
        <p role="alert" className="border-danger border-l-4 pl-3 text-danger text-label">
          The export didn’t finish. Try again; if it fails twice, reload the page and export again.
        </p>
      ) : null}
      {failure ? (
        <StatusPanel
          tone="danger"
          heading="This file can’t be imported"
          body={failureBody(failure)}
        />
      ) : null}
      {info.persist === "refused" ? (
        <p className={MUTED} data-backup-persist>
          This browser may clear stored data when space runs low. Export keeps a copy.
        </p>
      ) : null}
      {accepted ? (
        <ImportDialog
          open={open}
          onOpenChange={setOpen}
          exportedAt={accepted.meta.exportedAt}
          counts={accepted.counts}
          onReplace={() => void replace()}
          finalFocus={() => (replaced.current ? headingElement() : null)}
        />
      ) : null}
    </div>
  );
}
