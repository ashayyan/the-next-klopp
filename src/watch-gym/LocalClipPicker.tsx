// Opening the learner's own clip file (08-18, ADR 0008, D-30, UI-SPEC E13): a quiet button that opens
// the file dialog, the object URL of the chosen file and its name, nothing else. The file is never
// uploaded, copied, read into memory or stored; only its name is kept, for this visit, and React
// escapes it (T-08-42). The object URL is revoked when the file changes, when the learner goes back
// to the reconstruction and when the page unmounts. The CSP already allows `blob:` media (T-08-44).
import { useCallback, useEffect, useRef, useState } from "react";
import { formatLongDate } from "../content/browse.ts";
import { Button } from "../ui/Button.tsx";
import { LINK_CLASS } from "../ui/Link.tsx";

export const USE_OWN_FILE = "Use your own file of this moment";
export const OPEN_CLIP_FILE = "Open a clip file";
export const STAYS_HERE = "The file stays on this computer. Nothing is uploaded or saved.";
export const BACK_TO_RECONSTRUCTION = "Use the reconstruction instead";
/** The error line of a file the browser cannot play (UI-SPEC "Error state (local file)"). */
export const LOCAL_ERROR =
  "This file can’t be played here. Try an MP4 or WebM file, or use the reconstruction.";

/** What the browser can play (UI-SPEC E13); the browser's own decoder has the last word. */
export const ACCEPT = "video/mp4,video/webm";

/** A chosen file: the object URL the <video> plays and the name shown for this visit. */
export interface LocalClip {
  url: string;
  name: string;
}

/** The recording a mission asks for, as the mission carries it (`media.local`). */
export interface LocalHint {
  match: string;
  date: string;
  minute: number;
}

/** "If you have a recording of this moment ({match}, {date}, minute {minute}), you can watch it instead." */
export function localHintLine(hint: LocalHint): string {
  return `If you have a recording of this moment (${hint.match}, ${formatLongDate(hint.date)}, minute ${hint.minute}), you can watch it instead.`;
}

/** "Playing your file: {file name}. It stays on this computer and is not saved." */
export function playingLine(name: string): string {
  return `Playing your file: ${name}. It stays on this computer and is not saved.`;
}

/**
 * The chosen file of this page: `choose` makes the object URL and revokes the one before it, `clear`
 * revokes the current one, and the URL is revoked when the page unmounts.
 */
export function useLocalFile(): {
  local: LocalClip | null;
  choose: (file: File) => void;
  clear: () => void;
} {
  const [local, setLocal] = useState<LocalClip | null>(null);
  const current = useRef<string | null>(null);
  const release = useCallback(() => {
    if (current.current !== null) URL.revokeObjectURL(current.current);
    current.current = null;
  }, []);
  useEffect(() => release, [release]);
  const choose = useCallback(
    (file: File) => {
      release();
      const url = URL.createObjectURL(file);
      current.current = url;
      setLocal({ url, name: file.name });
    },
    [release],
  );
  const clear = useCallback(() => {
    release();
    setLocal(null);
  }, [release]);
  return { local, choose, clear };
}

export interface LocalClipPickerProps {
  /** The button's words. */
  label: string;
  onFile: (file: File) => void;
}

/** The quiet button that opens the file dialog. The input itself is hidden; the button is the control. */
export function LocalClipPicker({ label, onFile }: LocalClipPickerProps) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <Button variant="quiet" data-open-local="" onClick={() => input.current?.click()}>
        {label}
      </Button>
      <input
        ref={input}
        hidden
        type="file"
        accept={ACCEPT}
        data-local-file=""
        onChange={(event) => {
          const file = event.target.files?.[0];
          // The same file can be chosen twice in a row.
          event.target.value = "";
          if (file) onFile(file);
        }}
      />
    </>
  );
}

/** "Use the reconstruction instead", a standalone link in a button's clothes (it acts, it does not navigate). */
export function BackToReconstruction({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      data-use-reconstruction=""
      className={`inline-flex min-h-11 cursor-pointer items-center text-label ${LINK_CLASS}`}
      onClick={onClick}
    >
      {BACK_TO_RECONSTRUCTION}
    </button>
  );
}

export interface LocalFileBlockProps {
  hint: LocalHint;
  local: LocalClip | null;
  /** The file could not be played; the mission kept its reconstruction. */
  failed: boolean;
  onFile: (file: File) => void;
  onBack: () => void;
}

/** UI-SPEC "Watch Gym player" item 8, under the clip stage of a mission that has `media.local`. */
export function LocalFileBlock({ hint, local, failed, onFile, onBack }: LocalFileBlockProps) {
  return (
    <div data-local-block={local ? "playing" : "idle"} className="flex min-w-0 flex-col gap-2">
      {local ? (
        <>
          <p data-local-playing="" className="text-label text-ink-muted [overflow-wrap:anywhere]">
            {playingLine(local.name)}
          </p>
          <div>
            <BackToReconstruction onClick={onBack} />
          </div>
        </>
      ) : (
        <>
          <p data-local-hint="" className="text-label text-ink-muted">
            {localHintLine(hint)}
          </p>
          <div>
            <LocalClipPicker label={USE_OWN_FILE} onFile={onFile} />
          </div>
        </>
      )}
      {failed ? (
        <p role="alert" data-local-error="" className="text-danger text-label">
          {LOCAL_ERROR}
        </p>
      ) : null}
    </div>
  );
}
