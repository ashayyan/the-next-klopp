import { useId, useRef, useState } from "react";
import { Button, CONTROL_BASE } from "../Button.tsx";
import { CrossIcon, QuestionIcon } from "../icons/index.tsx";
import { Popover } from "../Popover.tsx";
import { useHasToasts, useToast } from "../Toast.tsx";

export interface ConfusionButtonProps {
  /** Classes for the heading inside the popover (a direction's display face). */
  headingClassName?: string;
  /** Forced look for the gallery, written to `data-state` on the trigger. */
  state?: string;
  /** The popover starts open (the gallery's static open state). */
  initialOpen?: boolean;
  /** A note already typed (the gallery's "note typed" state). */
  initialNote?: string;
  /** Render the popover inside this element instead of <body> (the gallery cell). */
  portalContainer?: HTMLElement | null;
  /** `false` keeps focus where it is when the popover opens (a stable screenshot). */
  initialFocus?: boolean;
  /**
   * Saves the note (`saveFeedback` in the app). Without it the popover is a preview that stores
   * nothing (the Phase 4 direction screens) and says so; with it the popover saves, closes, returns
   * focus to the trigger and confirms with a toast.
   */
  onSave?: (note: string) => Promise<void>;
  /** Replaces the helper line under the field (the app tour's practice copy says nothing is saved). */
  helperText?: string;
  /** Called when the popover opens or closes (the app tour's practice step is done once it opens). */
  onOpenChange?: (open: boolean) => void;
  /** The popover opens below the trigger and never flips (the app tour holds room for it). */
  stayBelow?: boolean;
  /**
   * Where the words join the icon: from 768 px (`md`, the default) or from 1024 px (`lg`). The app
   * bar asks for `lg` because its four nav links and the wordmark fill the bar at 768 px (08-23).
   */
  labelFrom?: "md" | "lg";
}

/** Longest note, in characters; the schema and the server hold the same limit. */
export const NOTE_LIMIT = 1000;
/** From this many typed characters the field shows how many are left. */
const COUNT_FROM = 900;

const HELPER = "Saved on this computer for the build team to read.";
const PREVIEW_HELPER =
  "In this preview the note is not stored. Saving arrives with the progress system.";
export const SAVED_TOAST = "Note saved on this computer.";
export const FAILED_LINE =
  "This note couldn\u2019t be saved. Copy the text somewhere safe, then reload the page.";

interface ViewProps extends ConfusionButtonProps {
  /** Tells the learner the note was saved (a toast in the app). */
  notify?: (message: string) => void;
}

function ConfusionView({
  headingClassName,
  state,
  initialOpen = false,
  initialNote = "",
  portalContainer,
  initialFocus,
  onSave,
  notify,
  helperText,
  onOpenChange,
  stayBelow,
  labelFrom = "md",
}: ViewProps) {
  const fieldId = useId();
  const helperId = useId();
  const countId = useId();
  const errorId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(initialOpen);
  const [note, setNote] = useState(initialNote);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);

  // Escape and an outside click close the popover and keep the typed text; only a save clears it.
  async function save() {
    if (!onSave) {
      setOpen(false);
      return;
    }
    if (saving) return;
    setSaving(true);
    try {
      await onSave(note);
    } catch {
      setFailed(true);
      setSaving(false);
      return;
    }
    setSaving(false);
    setFailed(false);
    setNote("");
    setOpen(false);
    // Base UI returns focus on close for a click or Escape; a save closes from code, so say it here.
    queueMicrotask(() => triggerRef.current?.focus());
    notify?.(SAVED_TOAST);
  }

  const left = NOTE_LIMIT - note.length;
  const describedBy = [
    failed ? errorId : null,
    note.length >= COUNT_FROM ? countId : null,
    helperId,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        onOpenChange?.(next);
      }}
      portalContainer={portalContainer}
      initialFocus={initialFocus}
      stayBelow={stayBelow}
      tooltip="I'm confused here"
      title="What's confusing here?"
      titleClassName={headingClassName ?? "text-heading font-semibold"}
      trigger={
        <button
          ref={triggerRef}
          type="button"
          aria-label="I'm confused here"
          data-state={state}
          className={`${CONTROL_BASE} min-w-11 rounded-md border border-control-border bg-transparent text-ink hov:bg-surface-panel data-popup-open:bg-surface-panel ${labelFrom === "lg" ? "lg:px-3" : "md:px-3"}`}
        >
          <QuestionIcon />
          <span className={labelFrom === "lg" ? "max-lg:sr-only" : "max-md:sr-only"}>
            I'm confused here
          </span>
        </button>
      }
    >
      <label htmlFor={fieldId} className="text-label">
        Note (optional)
      </label>
      <textarea
        id={fieldId}
        name="confusion-note"
        rows={3}
        maxLength={NOTE_LIMIT}
        autoComplete="off"
        value={note}
        onChange={(e) => {
          setNote(e.target.value);
          if (failed) setFailed(false);
        }}
        aria-describedby={describedBy}
        aria-invalid={failed ? true : undefined}
        className="w-full resize-y rounded-sm border border-control-border bg-surface-page px-3 py-2 text-body text-ink outline-offset-2 focus-visible:outline-2 focus-visible:outline-focus-ring"
      />
      <p id={countId} aria-live="polite" className="text-label text-ink-muted empty:hidden">
        {note.length >= COUNT_FROM ? `${left} characters left` : null}
      </p>
      {failed ? (
        <p id={errorId} role="alert" className="flex items-start gap-1 text-label text-danger">
          <CrossIcon className="mt-0.5 size-4 shrink-0" />
          <span className="min-w-0 break-words">{FAILED_LINE}</span>
        </p>
      ) : null}
      <div>
        <Button variant="quiet" onClick={() => void save()}>
          Save note
        </Button>
      </div>
      <p id={helperId} className="text-label text-ink-muted">
        {helperText ?? (onSave ? HELPER : PREVIEW_HELPER)}
      </p>
    </Popover>
  );
}

/** Saves through `onSave`, then confirms with the app-wide toast. */
function SavingConfusion(props: ConfusionButtonProps) {
  const toast = useToast();
  return <ConfusionView {...props} notify={(title) => toast.add({ title })} />;
}

/**
 * "I'm confused here": a note popover (04-UI-SPEC, 06-UI-SPEC D-21..D-23). The trigger shows icon
 * and text from 768 px and the icon alone below it; the text stays in the accessible name at every
 * width, and the tooltip echoes it. With `onSave` the note is stored on this computer and the
 * popover closes with a toast; a failed save keeps the popover open with the text and a danger line.
 */
export function ConfusionButton(props: ConfusionButtonProps) {
  const toasts = useHasToasts();
  return props.onSave && toasts ? <SavingConfusion {...props} /> : <ConfusionView {...props} />;
}
