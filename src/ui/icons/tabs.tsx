// Tab bar icons (DESIGN.md §3.5, PH-02): drawings of the screen each tab opens, on a 24 by 24 grid
// in currentColor with the icon tokens. Home is the one-floor isometric building, Tracks a section
// through floors, Watch Gym a screen with a play mark, Progress one square per unit (two rows of three). Decorative:
// the tab names itself with its visible label.
import type { ReactNode } from "react";

function TabIcon({ children }: { children: ReactNode }) {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      aria-hidden="true"
      focusable="false"
      className="shrink-0"
      style={{
        strokeWidth: "var(--icon-stroke)",
        strokeLinecap: "var(--icon-linecap)" as "round",
        strokeLinejoin: "round",
      }}
    >
      {children}
    </svg>
  );
}

export function HomeTabIcon() {
  return (
    <TabIcon>
      <path d="M12 3 21 7.5 12 12 3 7.5Z M3 7.5v9l9 4.5 9-4.5v-9 M12 12v9" />
    </TabIcon>
  );
}

export function TracksTabIcon() {
  return (
    <TabIcon>
      <path d="M4 21V5h16v16 M4 10h16 M4 15h16 M10 5v5 M14 10v5 M9 15v6" />
    </TabIcon>
  );
}

export function WatchGymTabIcon() {
  return (
    <TabIcon>
      <path d="M3 5h18v12H3Z M8 21h8 M10 8.5v5l4.5-2.5Z" />
    </TabIcon>
  );
}

export function ProgressTabIcon() {
  return (
    <TabIcon>
      <path d="M3 6h5v5H3Z M9.5 6h5v5h-5Z M16 6h5v5h-5Z M3 13h5v5H3Z M9.5 13h5v5h-5Z M16 13h5v5h-5Z" />
    </TabIcon>
  );
}
