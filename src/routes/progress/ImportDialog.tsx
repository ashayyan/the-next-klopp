// The import confirmation (06-UI-SPEC "Import", D-04, WCAG 3.3.4): the file has already passed
// every check, and this dialog is the last stop before it replaces what is stored. It is the Phase 4
// AlertDialog, so "Keep my progress" is first and has focus when it opens; pressing Enter by reflex
// keeps the learner's data. Only "Replace with this file" writes anything.
import { formatLongDate } from "../../content/browse.ts";
import { localDate } from "../../progress/backup.ts";
import type { ExportCounts } from "../../progress/export.ts";
import { AlertDialog } from "../../ui/Dialog.tsx";

export interface ImportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** When the file was exported (ISO instant). */
  exportedAt: string;
  counts: ExportCounts;
  onReplace: () => void;
  /** After a replace, where focus goes once the dialog is gone (the page heading). */
  finalFocus: () => HTMLElement | null;
}

/** "1 note", "3 notes": the count with the noun in its singular or plural form. */
export function countOf(n: number, singular: string, plural: string): string {
  return `${n} ${n === 1 ? singular : plural}`;
}

/** The dialog body: the file's date and what it holds, then what replacing does. */
export function importDescription(exportedAt: string, counts: ExportCounts): string {
  const date = formatLongDate(localDate(new Date(exportedAt)));
  return (
    `This file was exported on ${date}. It holds ` +
    `${countOf(counts.lessons, "lesson", "lessons")} in progress or finished, ` +
    `${countOf(counts.cards, "review card", "review cards")}, ` +
    `${countOf(counts.notes, "note", "notes")} and ` +
    `${countOf(counts.feedback, "confusion note", "confusion notes")}. ` +
    "Importing replaces everything stored in this browser now."
  );
}

export function ImportDialog({
  open,
  onOpenChange,
  exportedAt,
  counts,
  onReplace,
  finalFocus,
}: ImportDialogProps) {
  return (
    <AlertDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Replace your progress with this file?"
      description={importDescription(exportedAt, counts)}
      cancelLabel="Keep my progress"
      confirmLabel="Replace with this file"
      onConfirm={onReplace}
      finalFocus={finalFocus}
    />
  );
}
