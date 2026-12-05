// The phone tab bar (PH-02; DESIGN.md §5 "Shell", STYLE.md §6 "Thumb zone", "Targets", "Safe
// areas"): below 768 px the app bar's destinations sit in a bottom bar in the thumb zone. Each tab
// is 64 px tall (at least 44 by 44 px), a drawn icon over its visible name; the current page is
// marked with `aria-current="page"` and weight 600, the icon chalk and the others worn chalk, never
// the accent. The bar is padded by the bottom and side safe-area insets, and the page reserves the
// same space through `--tab-bar-offset` (src/index.css), so the last control clears it.
//
// It renders at the end of <body> through a portal: in the DOM, and so in Tab order and for a screen
// reader, it comes after the page content, as it does on screen. It is a plain list of links in a
// named navigation landmark: Tab and Enter work, and the names are the visible labels.
import { type ReactNode, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router";
import { HomeTabIcon, ProgressTabIcon, TracksTabIcon, WatchGymTabIcon } from "../icons/tabs.tsx";
import { inAppClick } from "./Breadcrumb.tsx";

export type TabId = "home" | "tracks" | "watch-gym" | "progress";

export const TABS: readonly { id: TabId; label: string; href: string; icon: () => ReactNode }[] = [
  { id: "home", label: "Home", href: "/", icon: HomeTabIcon },
  { id: "tracks", label: "Tracks", href: "/tracks", icon: TracksTabIcon },
  { id: "watch-gym", label: "Watch Gym", href: "/watch-gym", icon: WatchGymTabIcon },
  { id: "progress", label: "Progress", href: "/progress", icon: ProgressTabIcon },
];

export interface TabBarProps {
  /** The tab of the page the learner is on; none is marked on a page that is not a tab. */
  current?: string;
}

/** The bar itself, without the portal (rendered statically by the unit test). */
export function TabBarNav({ current }: TabBarProps) {
  const navigate = useNavigate();
  return (
    <nav
      aria-label="Sections"
      data-tab-bar
      className="fixed inset-x-0 bottom-0 z-20 border-[color:var(--label-border)] border-t bg-surface-page pr-[env(safe-area-inset-right)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] md:hidden"
    >
      <ul className="m-0 grid list-none grid-cols-4 gap-2 p-0">
        {TABS.map((tab) => {
          const here = tab.id === current;
          const Icon = tab.icon;
          return (
            <li key={tab.id} className="min-w-0">
              <a
                href={tab.href}
                onClick={inAppClick(navigate, tab.href)}
                aria-current={here ? "page" : undefined}
                data-tab={tab.id}
                className={`flex min-h-16 touch-manipulation flex-col items-center justify-center gap-1 px-1 text-center text-label leading-tight no-underline outline-offset-[-4px] fv:outline-2 fv:outline-focus-ring ${here ? "font-semibold text-ink" : "text-ink-muted"}`}
              >
                <Icon />
                <span>{tab.label}</span>
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** Below 768 px, the width at which the app bar shows its links (Tailwind `md`). */
const PHONE = "(max-width: 767.98px)";

export function TabBar({ current }: TabBarProps) {
  // The portal target exists only after mount (and never in a server render). The bar is in the
  // DOM only below 768 px, so a wider page has one navigation and one current-page link, not a
  // hidden second set; `md:hidden` stays as the first-paint guard.
  const [host, setHost] = useState<HTMLElement | null>(null);
  const [phone, setPhone] = useState(false);
  useEffect(() => {
    setHost(document.body);
    const query = window.matchMedia?.(PHONE);
    if (!query) return;
    const update = () => setPhone(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  if (!host || !phone) return null;
  return createPortal(<TabBarNav current={current} />, host);
}
