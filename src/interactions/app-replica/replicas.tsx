// Practice copies of the real screens for the app tour (D-12, 07-UI-SPEC "App tour" and V5). Every
// part renders real components (Button, Surface, RecapCard, ConfusionButton, Link) in a demo state
// from props: never a screenshot, never a device mock-up. A copy holds no store and imports nothing
// from the progress system, so nothing done in it can write the learner's progress, reviews or
// feedback (threat T-07-34), and it never waits on storage (E3 loading).
//
// Rules every copy keeps: a Surface panel at most 400 px wide whose first line is the practice-copy
// line; every button quiet (the lesson CTA stays the screen's one accent fill) and no `data-primary`;
// everything `inert` except the one control the step names; at most 3 numbered HTML callouts
// (20 px circle, `--label-bg`, 1.5 px `--label-border`) that sit beside their control in the flow, so
// they never cover it, with the numbered list (`ol data-callouts`) under the frame at every width.
import type { ReactNode } from "react";
import type { Recap } from "../../progress/recap.ts";
import { RecapCard } from "../../routes/home/RecapCard.tsx";
import { Button } from "../../ui/Button.tsx";
import { Link } from "../../ui/Link.tsx";
import { ConfusionButton } from "../../ui/lesson/ConfusionButton.tsx";
import { Surface } from "../../ui/Surface.tsx";
import {
  PRACTICE_LINE,
  PRACTICE_NOTE_LINE,
  REPLICA_CALLOUTS,
  type ReplicaFrameId,
} from "./frames.ts";

/** The display heading of home at true size (the same classes as the real home h1). */
const HEAD =
  "break-words text-display font-display [font-stretch:var(--font-display-stretch)] focus:outline-none";
const CONTEXT = "break-words text-ink-muted text-label";
/** The action buttons wrap their words at a narrow width, like the real home's CTA row. */
const WIDE = "h-auto w-full min-w-0 whitespace-normal break-words py-2 text-center";

/** The demo lesson home offers in a practice copy: a real shipped lesson, so no invented title. */
export const DEMO_LESSON = "How big is a pitch?";
const DEMO_CONTEXT = "Next in the study order. The game, part A. About 7 min.";

/** The demo recap, in the words of the real recap after two weeks away (Phase 6 D-38). */
export const DEMO_RECAP: Recap = {
  heading: "Welcome back",
  cue: "Last time: How big is a pitch?, screen 3 of 9.",
  primary: { kind: "reviews", label: "Start with 3 review cards", to: "/review" },
};

/** The numbered balloon beside a control: 20 px, `--label-bg` fill, 1.5 px `--label-border` edge. */
function Marker({ n }: { n: number }) {
  return (
    <span
      aria-hidden="true"
      data-callout={n}
      className="inline-flex size-5 shrink-0 items-center justify-center rounded-full border-[1.5px] border-(--label-border) bg-(--label-bg) font-semibold text-[12px] text-ink leading-none"
    >
      {n}
    </span>
  );
}

/** A control with its numbered balloon 8 px before it (never on top of it). */
function WithMarker({ n, children }: { n: number | null; children: ReactNode }) {
  if (n === null) return <>{children}</>;
  return (
    <div className="flex items-center gap-2">
      <Marker n={n} />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

/** Non-interactive part of a copy: removed from the tab order and from assistive technology. */
function Still({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div inert className={className}>
      {children}
    </div>
  );
}

export interface PracticeFrameProps {
  frame: ReplicaFrameId;
  /** `false` leaves out the balloons and the list (the see screens repeat a copy the hook showed). */
  callouts?: boolean;
  children: ReactNode;
}

/**
 * The frame every practice copy shares: the Surface panel, its first line, the copy itself and the
 * numbered list under it. The text inside is demo copy, not lesson prose, so `data-scene-still`
 * keeps it out of the screen's word count (as for a scene still).
 */
export function PracticeFrame({ frame, callouts = true, children }: PracticeFrameProps) {
  const lines = callouts ? REPLICA_CALLOUTS[frame] : [];
  return (
    <div
      data-replica={frame}
      data-scene-still="replica"
      className="mx-auto flex w-full min-w-0 max-w-100 flex-col gap-3"
    >
      <Surface level="panel" className="min-w-0 rounded-md p-4 md:p-6">
        <p data-practice-line className="text-label text-ink-muted">
          {PRACTICE_LINE}
        </p>
        <div className="mt-4 flex min-w-0 flex-col gap-4">{children}</div>
      </Surface>
      {lines.length > 0 ? (
        <ol data-callouts className="m-0 flex list-decimal flex-col gap-1 pl-5 text-label">
          {lines.map((line) => (
            <li key={line} className="break-words pl-1">
              {line}
            </li>
          ))}
        </ol>
      ) : null}
    </div>
  );
}

/** The wordmark and the confusion control of the lesson bar, in a copy (the control is the real one). */
export function PracticeBar({
  n,
  live,
  onOpenChange,
  portalContainer,
}: {
  n: number | null;
  /** The confusion control works (and the practice popover opens); otherwise it is still. */
  live: boolean;
  onOpenChange?: (open: boolean) => void;
  /** The copy's note area: the practice popover renders there, below the bar, never over the page. */
  portalContainer?: HTMLElement | null;
}) {
  const held = portalContainer === undefined ? {} : { portalContainer, stayBelow: true };
  const confusion = (
    <ConfusionButton
      helperText={PRACTICE_NOTE_LINE}
      {...(onOpenChange ? { onOpenChange } : {})}
      {...held}
    />
  );
  return (
    <div data-replica-bar className="flex items-center justify-between gap-2">
      <Still>
        <span className="whitespace-nowrap text-label max-[374px]:whitespace-normal">
          The Next Klopp
        </span>
      </Still>
      <div className="flex shrink-0 items-center gap-2">
        {n === null ? null : <Marker n={n} />}
        {live ? confusion : <Still>{confusion}</Still>}
      </div>
    </div>
  );
}

export interface HomeReplicaProps {
  /** The quiet "Short session" button works, and calls this when pressed. */
  onShortSession?: (() => void) | undefined;
  callouts?: boolean;
}

/**
 * Home in a demo state: one next lesson and the quiet short-session button. The replica of the
 * primary action is quiet too, so the screen's only accent fill is the lesson CTA; callout 1 says in
 * words that the real button is the filled one.
 */
export function HomeReplica({ onShortSession, callouts = true }: HomeReplicaProps) {
  const live = onShortSession !== undefined;
  const n = (k: number) => (callouts ? k : null);
  return (
    <PracticeFrame frame="home" callouts={callouts}>
      <Still className="flex flex-col gap-2">
        <p className={HEAD}>{DEMO_LESSON}</p>
        <p className={CONTEXT}>{DEMO_CONTEXT}</p>
      </Still>
      <div className="flex flex-col gap-2">
        <WithMarker n={n(1)}>
          <Still>
            <Button variant="quiet" className={WIDE}>
              {`Start: ${DEMO_LESSON}`}
            </Button>
          </Still>
        </WithMarker>
        <WithMarker n={n(2)}>
          {live ? (
            <Button
              variant="quiet"
              data-replica-session=""
              className={WIDE}
              onClick={onShortSession}
            >
              Short session, about 4 min
            </Button>
          ) : (
            <Still>
              <Button variant="quiet" className={WIDE}>
                Short session, about 4 min
              </Button>
            </Still>
          )}
        </WithMarker>
      </div>
      {/* The lesson bar's confusion control sits last, so the callouts read 1, 2, 3 down the copy. */}
      {callouts ? (
        <div className="border-control-border border-t pt-3">
          <PracticeBar n={3} live={false} />
        </div>
      ) : null}
    </PracticeFrame>
  );
}

/** The short-session start screen in a demo state: the one lesson it offers and the way out. */
export function ShortSessionReplica({ callouts = true }: { callouts?: boolean }) {
  return (
    <PracticeFrame frame="short-session" callouts={callouts}>
      <Still className="flex flex-col gap-4">
        <p className={HEAD}>Short session</p>
        <p data-session-copy className="break-words text-body">
          {`One short lesson: “${DEMO_LESSON}”, about 7 min.`}
        </p>
        <Button variant="quiet" className={WIDE}>
          {`Start: ${DEMO_LESSON}`}
        </Button>
        <div className="self-start">
          <Link variant="standalone" href="/session?end=1" tabIndex={-1}>
            That{"’"}s enough
          </Link>
        </div>
      </Still>
    </PracticeFrame>
  );
}

const RECAP_HEADING = HEAD;

/** The real recap card with the welcome-back words and one easy first step (quiet, like every copy). */
export function RecapReplica({ callouts = true }: { callouts?: boolean }) {
  return (
    <PracticeFrame frame="recap" callouts={callouts}>
      <Still>
        <RecapCard
          recap={DEMO_RECAP}
          headingRef={null}
          headingClassName={RECAP_HEADING}
          headingAs="p"
        >
          <div className="mt-6 flex flex-col gap-2">
            <Button variant="quiet" className={WIDE}>
              {DEMO_RECAP.primary.label}
            </Button>
          </div>
        </RecapCard>
      </Still>
    </PracticeFrame>
  );
}

/**
 * Room inside the copy for the practice popover: the popover renders into `container`, and the
 * area under the bar is `height` px tall while it is open (the popup's own height), so the open
 * popover covers only the copy's empty panel, never the callouts or the lesson's own controls.
 */
export interface NoteArea {
  ref: (el: HTMLDivElement | null) => void;
  container: HTMLElement | null;
  height: number;
}

export interface AppBarReplicaProps {
  /** The confusion control works; its popover shows the practice line and saves nothing. */
  live?: boolean;
  onOpenChange?: (open: boolean) => void;
  callouts?: boolean;
  /** Where the live popover renders (see `NoteArea`); without it the popover goes to <body>. */
  noteArea?: NoteArea;
}

/** The lesson bar in a demo state with the real "I'm confused here" control. */
export function AppBarReplica({
  live = false,
  onOpenChange,
  callouts = true,
  noteArea,
}: AppBarReplicaProps) {
  const held = live && noteArea ? noteArea : null;
  return (
    <PracticeFrame frame="app-bar" callouts={callouts}>
      <PracticeBar
        n={callouts ? 1 : null}
        live={live}
        {...(onOpenChange ? { onOpenChange } : {})}
        {...(held ? { portalContainer: held.container } : {})}
      />
      {held ? (
        <div
          ref={held.ref}
          data-replica-note-area=""
          className="relative -mt-4"
          style={{ height: held.height }}
        />
      ) : null}
    </PracticeFrame>
  );
}

/** One copy by frame id, every control still. The live tasks wrap these in `AppReplica`. */
export function StaticReplica({
  frame,
  callouts = true,
}: {
  frame: ReplicaFrameId;
  callouts?: boolean;
}) {
  switch (frame) {
    case "home":
      return <HomeReplica callouts={callouts} />;
    case "short-session":
      return <ShortSessionReplica callouts={callouts} />;
    case "recap":
      return <RecapReplica callouts={callouts} />;
    case "app-bar":
      return <AppBarReplica callouts={callouts} />;
  }
}
