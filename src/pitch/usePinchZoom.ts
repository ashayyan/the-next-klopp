// The pinch gesture on a pitch frame (PH-03; maths in pinchZoom.ts). Touch events, not pointer
// events: the frame allows the browser one-finger panning (`touch-action: pan-x pan-y`), so a
// one-finger swipe scrolls the page and fires pointercancel, while a two-finger gesture, which the
// browser may not zoom there, reaches these listeners. Only a two-finger move calls
// preventDefault (a non-passive listener), so the page never scrolls during a pinch and never stops
// scrolling for one finger.
//
// The same listener keeps a finger that starts on a draggable disc from scrolling the page: Chrome
// takes `touch-action` from the pitch's <svg>, not from the SVG shapes inside it, so the disc's own
// `touch-action: none` does not stop the pan, and the browser would cancel the drag
// (pointercancel) as soon as the finger moves. Cancelling that gesture's touchmove stops the pan
// and the pointer events go on (found by the touch walk, 13-01).
import { type RefObject, useCallback, useEffect, useRef, useState } from "react";
import { NO_ZOOM, type PinchStart, pinchZoom, settleZoom, type Zoom } from "./pinchZoom.ts";

export function usePinchZoom(
  frame: RefObject<HTMLElement | null>,
  /** The frame's CSS width: a new width (a rotation, a resize) drops the zoom. */
  cssWidth: number,
): { zoom: Zoom; reset: () => void } {
  const [zoom, setZoom] = useState<Zoom>(NO_ZOOM);
  const current = useRef<Zoom>(NO_ZOOM);
  current.current = zoom;
  const reset = useCallback(() => setZoom(NO_ZOOM), []);

  // biome-ignore lint/correctness/useExhaustiveDependencies: the width is the trigger, not an input
  useEffect(() => {
    setZoom(NO_ZOOM);
  }, [cssWidth]);

  useEffect(() => {
    const el = frame.current;
    if (!el) return;
    let start: PinchStart | null = null;
    // A one-finger gesture that began on a draggable disc: its moves never scroll the page.
    let onDisc = false;
    const measure = (touches: TouchList) => {
      const a = touches[0];
      const b = touches[1];
      const box = el.getBoundingClientRect();
      if (!a || !b) return null;
      return {
        distance: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY),
        mid: {
          x: (a.clientX + b.clientX) / 2 - box.left,
          y: (a.clientY + b.clientY) / 2 - box.top,
        },
        width: box.width,
        height: box.height,
      };
    };
    const onStart = (e: TouchEvent) => {
      if (e.touches.length === 1) {
        onDisc = e.target instanceof Element && e.target.closest("[data-draggable]") !== null;
        return;
      }
      onDisc = false;
      if (e.touches.length !== 2) return;
      const m = measure(e.touches);
      if (!m) return;
      start = { zoom: current.current, distance: m.distance, mid: m.mid };
    };
    const onMove = (e: TouchEvent) => {
      if (onDisc && e.touches.length === 1) {
        if (e.cancelable) e.preventDefault();
        return;
      }
      if (!start || e.touches.length < 2) return;
      const m = measure(e.touches);
      if (!m) return;
      if (e.cancelable) e.preventDefault();
      setZoom(pinchZoom(start, m.distance, m.mid, m.width, m.height));
    };
    const onEnd = (e: TouchEvent) => {
      if (e.touches.length === 0) onDisc = false;
      if (!start || e.touches.length >= 2) return;
      start = null;
      setZoom((z) => settleZoom(z));
    };
    // touchstart is passive: a tap on the pitch must still click, and scrolling is decided by the moves.
    el.addEventListener("touchstart", onStart, { passive: true });
    el.addEventListener("touchmove", onMove, { passive: false });
    el.addEventListener("touchend", onEnd, { passive: true });
    el.addEventListener("touchcancel", onEnd, { passive: true });
    return () => {
      el.removeEventListener("touchstart", onStart);
      el.removeEventListener("touchmove", onMove);
      el.removeEventListener("touchend", onEnd);
      el.removeEventListener("touchcancel", onEnd);
    };
  }, [frame]);

  return { zoom, reset };
}
