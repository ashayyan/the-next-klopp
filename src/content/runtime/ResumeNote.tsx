// The resume status line (06-UI-SPEC "Resume"), in the slot under the breadcrumb where the Phase 5
// unknown-step note sits. "Picked up where you left off." then, 8 px later on the same line, the
// standalone link "Start from the beginning" (a 44 px target; under 480 px it wraps below the
// text). The two "changed" variants say why the lesson opened where it did and carry no link.
// The line is static text: no icon, no motion, nothing animates in.
import { Link } from "../../ui/Link.tsx";
import type { ResumeNoteKind } from "./resume.ts";

export interface ResumeNoteProps {
  kind: ResumeNoteKind;
  /** The rail label for the `changed-stage` variant. */
  railLabel?: string | undefined;
  /** Where "Start from the beginning" points, so the link also works as a plain link. */
  startHref: string;
  /** Opens screen 1. Keeps every saved answer and the done set; nothing is deleted. */
  onStart: () => void;
}

export function ResumeNote({ kind, railLabel, startHref, onStart }: ResumeNoteProps) {
  if (kind === "changed-stage") {
    return (
      <p data-resume-note={kind} role="status" className="text-label text-ink-muted">
        {`This lesson changed since your last visit, so it opens at the start of ${railLabel ?? "that part"}.`}
      </p>
    );
  }
  if (kind === "changed") {
    return (
      <p data-resume-note={kind} role="status" className="text-label text-ink-muted">
        This lesson changed since your last visit, so it opens at the start.
      </p>
    );
  }
  return (
    <p
      data-resume-note={kind}
      role="status"
      className="flex flex-wrap items-center gap-x-2 text-label text-ink-muted"
    >
      <span>Picked up where you left off.</span>
      <Link
        variant="standalone"
        href={startHref}
        className="max-[479px]:basis-full"
        onClick={(event) => {
          // A plain click opens screen 1 in place; a modified click keeps the browser's own handling.
          if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
          event.preventDefault();
          onStart();
        }}
      >
        Start from the beginning
      </Link>
    </p>
  );
}

export const SHORT_SESSION_LINE = "Short session.";
export const THAT_IS_ENOUGH = "That’s enough";
/** Where "That’s enough" goes: the end view of the short session, which counts the day (D-37). */
export const SESSION_END_HREF = "/session?end=1";

export interface ShortSessionNoteProps {
  /** Ends the session. A modified click keeps the browser's own handling of the link. */
  onEnough: () => void;
}

/**
 * The status line of a short-session lesson (06-UI-SPEC "Short session", item 3), in the same slot
 * as the resume line: "Short session." and the standalone link "That’s enough". It shows in focus
 * mode too, because the way out must always be on screen. Static text: no timer, no icon, no motion.
 */
export function ShortSessionNote({ onEnough }: ShortSessionNoteProps) {
  return (
    <p
      data-short-session-note=""
      role="status"
      className="flex flex-wrap items-center gap-x-2 text-label text-ink-muted"
    >
      <span>{SHORT_SESSION_LINE}</span>
      <Link
        variant="standalone"
        href={SESSION_END_HREF}
        onClick={(event) => {
          if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
          event.preventDefault();
          onEnough();
        }}
      >
        {THAT_IS_ENOUGH}
      </Link>
    </p>
  );
}
