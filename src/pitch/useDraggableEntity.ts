// Pointer-capture drag for one pitch entity (layer-API consumer 2, 03-RESEARCH Pattern 5).
//
// Screen pixels become canonical metres through the inverse screen CTM of the
// `[data-canonical-root]` group, never the root <svg> CTM: the group carries the orientation
// matrix, so the same inverse is right in horizontal and vertical orientation. The position handed
// to onMove is already clamped to the run-off and rounded to 0.1 m.
import {
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  clampToRunoff,
  dragOutcome,
  dragPosition,
  type NudgeKey,
  nudgePosition,
  type PitchSize,
  rootClientToCanonical,
  roundTenth,
  TOUCH_LIFT_PX,
  TOUCH_SLOP_PX,
} from "./drag.ts";
import { createNudgeTracker } from "./nudgeTracker.ts";
import type { Pt, View } from "./view.ts";

export interface UseDraggableEntityOptions {
  /** Current position in canonical metres. */
  position: Pt;
  /** The live view, so an arrow key moves in screen directions in either orientation. */
  view: View;
  pitch: PitchSize;
  runoff?: number;
  onMove: (p: Pt) => void;
  /**
   * A drag that moved the player ended (drop), or 500 ms passed since the last arrow-key nudge.
   * Not called for Escape or a cancelled gesture.
   */
  onEnd?: (p: Pt) => void;
  /**
   * Escape or a cancelled gesture: called with the start position instead of `onMove(start)`, for an
   * owner whose start was not a real position (an answer that was still empty). Optional and additive.
   */
  onCancel?: (start: Pt) => void;
  /** The start position when a drag begins, null when it ends for any reason. */
  onDragChange?: (start: Pt | null) => void;
  /**
   * A pointer-up with no movement: a tap on the entity, in canonical metres (the pointer position,
   * clamped to the run-off and rounded to 0.1 m). `onEnd` still fires only after a move, so a tap
   * never counts as a drop. Optional and additive (ADR 0014).
   */
  onTap?: (p: Pt) => void;
  /**
   * Maps every drag and nudge result, already clamped to the run-off and rounded, onto the legal
   * positions: a polygon or a grid the run-off clamp cannot describe (`pitch-size`, 07-04). Applied
   * before `onMove` and before the nudge tracker records the position, so a pending nudge never
   * holds an illegal point. Optional and additive.
   */
  constrain?: (p: Pt) => Pt;
}

export interface DraggableBinding {
  /** Spread on the invisible hit circle. */
  hit: {
    onPointerDown: (e: ReactPointerEvent<SVGElement>) => void;
    onPointerMove: (e: ReactPointerEvent<SVGElement>) => void;
    onPointerUp: (e: ReactPointerEvent<SVGElement>) => void;
    onPointerCancel: (e: ReactPointerEvent<SVGElement>) => void;
    onLostPointerCapture: (e: ReactPointerEvent<SVGElement>) => void;
  };
  /** Spread on the focusable group: arrows nudge, Escape cancels a pointer drag. */
  onKeyDown: (e: ReactKeyboardEvent<SVGElement>) => void;
  dragging: boolean;
  /** Where the drag started, for the ghost; null when not dragging. */
  start: Pt | null;
  /**
   * True while a touch drag holds the disc lifted above the finger (PH-03): the owner draws the
   * crosshair and the coordinate read-out (`TouchDragAid`).
   */
  lifted: boolean;
  /** Escape cancels a pointer drag and restores the start position. */
  cancel: () => void;
}

interface ActiveDrag {
  pointerId: number;
  start: Pt;
  offset: Pt;
  last: Pt;
  root: SVGGElement;
  target: Element;
  /** A finger, not a mouse or pen: the disc lifts above it once it moves past the slop. */
  touch: boolean;
  /** Client point of the pointer-down, for the touch slop. */
  down: Pt;
  lifted: boolean;
}

function release(target: Element, pointerId: number): void {
  try {
    if (target.hasPointerCapture(pointerId)) target.releasePointerCapture(pointerId);
  } catch {
    // The element may already be gone; nothing to release.
  }
}

const NUDGE_KEYS: ReadonlySet<string> = new Set([
  "ArrowUp",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
]);

export function useDraggableEntity(options: UseDraggableEntityOptions): DraggableBinding {
  const {
    position,
    view,
    pitch,
    runoff = 3,
    onMove,
    onEnd,
    onCancel,
    onDragChange,
    onTap,
    constrain,
  } = options;
  const active = useRef<ActiveDrag | null>(null);
  const [start, setStart] = useState<Pt | null>(null);
  const [lifted, setLifted] = useState(false);

  // The handlers read the latest callbacks and position without being re-created per render.
  const latest = useRef({
    position,
    view,
    pitch,
    runoff,
    onMove,
    onEnd,
    onCancel,
    onDragChange,
    onTap,
    constrain,
  });
  latest.current = {
    position,
    view,
    pitch,
    runoff,
    onMove,
    onEnd,
    onCancel,
    onDragChange,
    onTap,
    constrain,
  };
  // A run of arrow presses is announced once, 500 ms after the last one (rules in nudgeTracker.ts).
  const [tracker] = useState(createNudgeTracker);
  const clearNudge = tracker.clear;
  useEffect(() => clearNudge, [clearNudge]);
  // A position that is not the one the last nudge produced came from outside (a reset, another
  // drag): the tracker forgets the pending nudge.
  useEffect(() => {
    tracker.sync({ x: position.x, y: position.y });
  }, [position.x, position.y, tracker]);

  const finish = useCallback(() => {
    active.current = null;
    setStart(null);
    setLifted(false);
    latest.current.onDragChange?.(null);
  }, []);

  const cancel = useCallback(() => {
    const a = active.current;
    if (!a) return;
    release(a.target, a.pointerId);
    clearNudge();
    const restore = latest.current.onCancel ?? latest.current.onMove;
    restore(a.start);
    finish();
  }, [finish, clearNudge]);

  // Page text is not selected while a drag runs; Escape works wherever the focus is.
  const dragging = start !== null;
  useEffect(() => {
    if (!dragging) return;
    const previous = document.body.style.userSelect;
    document.body.style.userSelect = "none";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") cancel();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.userSelect = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [dragging, cancel]);

  function onPointerDown(e: ReactPointerEvent<SVGElement>): void {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    // A second finger must not replace the drag that is already running.
    if (active.current) return;
    const root = e.currentTarget.closest<SVGGElement>("[data-canonical-root]");
    if (!root) return;
    const pointer = rootClientToCanonical(root, e.clientX, e.clientY);
    if (!pointer) return;
    clearNudge();
    const at = latest.current.position;
    e.currentTarget.setPointerCapture(e.pointerId);
    // Pointer-down default is cancelled so no text selection starts; the player takes focus itself.
    e.preventDefault();
    e.currentTarget.closest<SVGElement>("[data-draggable]")?.focus({ preventScroll: true });
    active.current = {
      pointerId: e.pointerId,
      start: at,
      offset: { x: at.x - pointer.x, y: at.y - pointer.y },
      last: at,
      root,
      target: e.currentTarget,
      touch: e.pointerType === "touch",
      down: { x: e.clientX, y: e.clientY },
      lifted: false,
    };
    setStart(at);
    latest.current.onDragChange?.(at);
  }

  function onPointerMove(e: ReactPointerEvent<SVGElement>): void {
    const a = active.current;
    if (!a || a.pointerId !== e.pointerId) return;
    if (a.touch && !a.lifted) {
      // A finger that has not left the slop is still a tap: nothing moves yet.
      if (Math.hypot(e.clientX - a.down.x, e.clientY - a.down.y) <= TOUCH_SLOP_PX) return;
      a.lifted = true;
      setLifted(true);
    }
    // Under a finger the disc sits TOUCH_LIFT_PX above the contact point, in screen space, so the
    // lift is "up" on the screen in either orientation.
    const lift = a.touch ? TOUCH_LIFT_PX : 0;
    const pointer = rootClientToCanonical(a.root, e.clientX, e.clientY - lift);
    if (!pointer) return;
    const { pitch, runoff, constrain } = latest.current;
    const dragged = dragPosition(pointer, a.offset, pitch, runoff);
    const next = constrain ? constrain(dragged) : dragged;
    a.last = next;
    latest.current.onMove(next);
  }

  function onPointerUp(e: ReactPointerEvent<SVGElement>): void {
    const a = active.current;
    if (!a || a.pointerId !== e.pointerId) return;
    release(a.target, a.pointerId);
    const outcome = dragOutcome(a.start, a.last);
    const end = a.last;
    const root = a.root;
    finish();
    if (outcome === "end") {
      latest.current.onEnd?.(end);
      return;
    }
    // No movement: a tap. It reports where the pointer came up, or the entity when the matrix is gone.
    const pointer = rootClientToCanonical(root, e.clientX, e.clientY);
    const now = latest.current;
    now.onTap?.(pointer ? roundTenth(clampToRunoff(pointer, now.pitch, now.runoff)) : a.start);
  }

  function onPointerCancel(e: ReactPointerEvent<SVGElement>): void {
    if (active.current?.pointerId === e.pointerId) cancel();
  }

  function onLostPointerCapture(e: ReactPointerEvent<SVGElement>): void {
    const a = active.current;
    if (!a || a.pointerId !== e.pointerId) return;
    // Capture was taken away without a pointerup: keep where the player is and end the drag.
    const moved = dragOutcome(a.start, a.last) === "end";
    const end = a.last;
    finish();
    if (moved) latest.current.onEnd?.(end);
  }

  function onKeyDown(e: ReactKeyboardEvent<SVGElement>): void {
    if (e.key === "Escape") {
      if (active.current) {
        e.preventDefault();
        cancel();
      }
      return;
    }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    // Space and the arrows would scroll the page; while a pointer drag runs they do nothing else.
    if (e.key === " " || (active.current && NUDGE_KEYS.has(e.key))) {
      e.preventDefault();
      return;
    }
    if (!NUDGE_KEYS.has(e.key) || active.current) return;
    // The player wins on arrows: playback keys on the stage must not also fire.
    e.preventDefault();
    const now = latest.current;
    const nudged = nudgePosition(
      tracker.from(now.position),
      now.view,
      e.key as NudgeKey,
      e.shiftKey,
      {
        pitch: now.pitch,
        runoff: now.runoff,
      },
    );
    const next = now.constrain ? now.constrain(nudged) : nudged;
    now.onMove(next);
    tracker.push(next, (end) => latest.current.onEnd?.(end));
  }

  return {
    hit: { onPointerDown, onPointerMove, onPointerUp, onPointerCancel, onLostPointerCapture },
    onKeyDown,
    dragging,
    start,
    lifted,
    cancel,
  };
}
