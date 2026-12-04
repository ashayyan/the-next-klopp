// The app frame shared by the three Phase 10 directions: wordmark, the three screens as navigation
// (a top bar from 768 px, a bottom tab bar in the thumb zone below it) and the motion helpers.
// Each direction passes its own tab glyphs and class set, so the frame never decides the look.
import { useReducedMotion } from "motion/react";
import { type ReactNode, type RefObject, useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { parseDurationMs, parseEase } from "../morph.ts";
import { figure, TOTALS } from "./data.ts";

export type ScreenId = "home" | "lesson" | "tracks";

export const REBRAND_SCREENS: readonly { id: ScreenId; label: string }[] = [
  { id: "home", label: "Home" },
  { id: "lesson", label: "Lesson" },
  { id: "tracks", label: "Tracks" },
];

export interface FrameLook {
  /** Classes on the header bar (from 768 px). */
  header: string;
  /** Classes on one top-bar link; `aria-current="page"` styles the active one. */
  navLink: string;
  /** Classes on the phone tab bar. */
  tabBar: string;
  /** Classes on one phone tab. */
  tab: string;
}

export interface RebrandFrameProps {
  directionId: string;
  screen: ScreenId;
  look: FrameLook;
  tabGlyph: (id: ScreenId, active: boolean) => ReactNode;
  /** The mono read-out at the right of the top bar. */
  meta?: ReactNode;
  children: ReactNode;
}

const focus =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring";

export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <span className={`font-pixel leading-none tracking-[0.02em] ${className}`}>NEXT KLOPP</span>
  );
}

export function RebrandFrame({
  directionId,
  screen,
  look,
  tabGlyph,
  meta,
  children,
}: RebrandFrameProps) {
  const href = (id: ScreenId) => `/dev/directions/${directionId}/${id}`;
  return (
    <div className="min-h-dvh pb-[calc(72px+env(safe-area-inset-bottom))] md:pb-0">
      <a
        href="#main"
        className={`sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:bg-surface-raised focus:p-3 ${focus}`}
      >
        Skip to content
      </a>
      <header className={look.header}>
        <Link
          to={href("home")}
          className={`inline-flex min-h-11 items-center ${focus}`}
          aria-label="Next Klopp home"
        >
          <Wordmark className="text-[22px] md:text-[26px]" />
        </Link>
        <nav aria-label="Main" className="hidden md:block">
          <ul className="flex items-stretch gap-1">
            {REBRAND_SCREENS.map((s) => (
              <li key={s.id}>
                <Link
                  to={href(s.id)}
                  aria-current={s.id === screen ? "page" : undefined}
                  className={`${look.navLink} ${focus}`}
                >
                  {s.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <p className="font-mono text-label text-ink-muted tabular-nums">
          {meta ?? (
            <>
              <span className="text-ink">{figure(TOTALS.done)}</span> / {figure(TOTALS.micro)}
            </>
          )}
        </p>
      </header>
      <main id="main">{children}</main>
      <nav aria-label="Main" className={`md:hidden ${look.tabBar}`}>
        <ul className="grid grid-cols-3">
          {REBRAND_SCREENS.map((s) => (
            <li key={s.id}>
              <Link
                to={href(s.id)}
                aria-current={s.id === screen ? "page" : undefined}
                className={`${look.tab} ${focus}`}
              >
                {tabGlyph(s.id, s.id === screen)}
                <span>{s.label}</span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}

function cssVar(el: Element | null, name: string): string {
  if (!el || typeof getComputedStyle === "undefined") return "";
  return getComputedStyle(el).getPropertyValue(name).trim();
}

/**
 * t in [0, 1] that follows `target` (0 or 1) over the direction's --duration-morph with its
 * --ease-morph, reversible mid-flight. Reduced motion jumps straight to the end state.
 */
export function useMorphClock(target: 0 | 1, anchor: RefObject<Element | null>): number {
  const reduce = useReducedMotion();
  const [t, setT] = useState<number>(target);
  const from = useRef<number>(target);
  const current = useRef<number>(target);
  useEffect(() => {
    if (reduce) {
      current.current = target;
      setT(target);
      return;
    }
    const duration = parseDurationMs(cssVar(anchor.current, "--duration-morph"), 640);
    const ease = parseEase(cssVar(anchor.current, "--ease-morph"));
    from.current = current.current;
    const distance = Math.abs(target - from.current);
    if (distance === 0) return;
    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const k = Math.min(1, (now - start) / (duration * distance));
      const value = from.current + (target - from.current) * ease(k);
      current.current = value;
      setT(value);
      if (k < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, reduce, anchor]);
  return t;
}

/** Matches a media query; false on first render without a window. */
export function useMedia(query: string): boolean {
  const [match, setMatch] = useState(
    () => typeof window !== "undefined" && window.matchMedia?.(query).matches === true,
  );
  useEffect(() => {
    const m = window.matchMedia?.(query);
    if (!m) return;
    const update = () => setMatch(m.matches);
    update();
    m.addEventListener("change", update);
    return () => m.removeEventListener("change", update);
  }, [query]);
  return match;
}
