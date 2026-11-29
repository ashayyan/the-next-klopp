import type { ReactNode } from "react";

/**
 * Legend swatch: 32 x 20 px (players 32 x 26, see PlayerGlyph), one user unit per pixel,
 * decorative (the label carries the meaning).
 */
export function SwatchFrame({ children, height = 20 }: { children: ReactNode; height?: number }) {
  return (
    <svg
      width={32}
      height={height}
      viewBox={`0 0 32 ${height}`}
      aria-hidden="true"
      focusable="false"
      className="shrink-0"
    >
      {children}
    </svg>
  );
}
