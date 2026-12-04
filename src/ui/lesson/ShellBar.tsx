import type { MouseEvent, ReactNode } from "react";
import { MoreIcon, ThemeIcon } from "../icons/index.tsx";
import { RadioMenu } from "../Menu.tsx";
import { Switch } from "../Switch.tsx";
import { SkipLink } from "../shell/SkipLink.tsx";
import { WORDMARK } from "../shell/wordmark.ts";
import type { ThemeChoice } from "../theme.ts";

export const THEME_OPTIONS = [
  { value: "system", label: "Match my system" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
] as const;

export interface FocusToggleProps {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  state?: string;
}

/** The "Focus mode" switch: on, the lesson keeps only the step (04-UI-SPEC "Focus mode"). */
export function FocusToggle({ checked, onCheckedChange, state }: FocusToggleProps) {
  return (
    <Switch
      // Below 768 px the switch shows "Focus" and keeps "mode" for assistive tech (the visible text
      // stays inside the accessible name "Focus mode"); below 375 px only the track shows, so the
      // bar fits at 320 px.
      label={
        <>
          <span className="max-[374px]:sr-only">Focus</span>
          <span className="max-md:sr-only"> mode</span>
        </>
      }
      checked={checked}
      onCheckedChange={onCheckedChange}
      state={state}
      className="shrink-0 max-md:px-1"
    />
  );
}

export interface ShellBarProps {
  /** Lesson length in minutes, shown as "About {n} min". */
  minutes: number;
  /**
   * The whole time line when it is not the plain length, e.g. "About 4 min left" inside a lesson.
   * It replaces "About {minutes} min" in the bar and in the More options menu.
   */
  timeLabel?: string;
  /** Focus mode; the switch renders only when both focus props are given (Phase 6 lessons). */
  focus?: boolean;
  onFocusChange?: (focus: boolean) => void;
  /** The learner's theme choice; with onThemeChange the bar shows the theme menus. */
  theme?: ThemeChoice;
  onThemeChange?: (theme: ThemeChoice) => void;
  /** The "I'm confused here" control. */
  confusion?: ReactNode;
  /** Classes for the bar: padding and any direction rule under it. */
  className?: string;
  /** Extra classes for the wordmark (it is set in Geist Pixel, BRAND.md §4). */
  wordmarkClassName?: string;
  /** Makes the wordmark a link (the lesson frame links it to `/`). */
  wordmarkHref?: string;
  /** Click handler for the wordmark link, for in-app navigation. */
  onWordmarkClick?: (event: MouseEvent<HTMLAnchorElement>) => void;
  state?: string;
  /**
   * Hold one menu open for the gallery: "theme" is the menu shown from 768 px, "overflow" the
   * "More options" menu shown below it. The popup draws into `menuContainer`.
   */
  openMenu?: "theme" | "overflow";
  menuContainer?: HTMLElement | null;
  /** Renders the "Skip to content" link before the bar (the lesson frame sets it, IN-09). */
  skipLink?: boolean;
}

/**
 * The 56 px lesson top bar: wordmark, lesson time, Focus mode, "I'm confused here" and the theme
 * menu. Focus mode hides the time and the theme menu. Below 768 px the time and theme choices
 * move into the overflow menu ("More options"), so the bar fits at 320 px.
 */
export function ShellBar({
  minutes,
  timeLabel,
  focus,
  onFocusChange,
  theme,
  onThemeChange,
  confusion,
  className,
  wordmarkClassName,
  wordmarkHref,
  onWordmarkClick,
  state,
  openMenu,
  menuContainer,
  skipLink,
}: ShellBarProps) {
  const time = timeLabel ?? `About ${minutes} min`;
  return (
    <>
      {skipLink ? <SkipLink /> : null}
      <header
        data-shell-bar
        data-state={state}
        className={`flex h-14 items-center justify-between gap-2${className ? ` ${className}` : ""}`}
      >
        {wordmarkHref ? (
          <a
            href={wordmarkHref}
            onClick={onWordmarkClick}
            className={`inline-flex min-h-11 items-center no-underline outline-offset-2 fv:outline-2 fv:outline-focus-ring ${WORDMARK}${wordmarkClassName ? ` ${wordmarkClassName}` : ""}`}
          >
            The Next Klopp
          </a>
        ) : (
          <span className={`${WORDMARK}${wordmarkClassName ? ` ${wordmarkClassName}` : ""}`}>
            The Next Klopp
          </span>
        )}
        {/* 8 px apart below 375 px so the two-line wordmark keeps its width at 320 px and never
            wraps to a third line that spills out of the 56 px bar (PH-01; STYLE.md section 6). */}
        <div className="flex shrink-0 items-center gap-3 max-[374px]:gap-2 [&>*]:shrink-0">
          {focus ? null : (
            <span
              data-lesson-time
              className="hidden whitespace-nowrap text-label text-ink-muted md:inline"
            >
              {time}
            </span>
          )}
          {focus !== undefined && onFocusChange ? (
            <FocusToggle checked={focus} onCheckedChange={onFocusChange} />
          ) : null}
          {confusion}
          {focus || !theme || !onThemeChange ? null : (
            <>
              <span className="hidden md:inline-flex">
                <RadioMenu
                  label="Theme"
                  icon={<ThemeIcon />}
                  value={theme}
                  onValueChange={onThemeChange}
                  options={THEME_OPTIONS}
                  open={openMenu === "theme" ? true : undefined}
                  portalContainer={openMenu === "theme" ? menuContainer : undefined}
                />
              </span>
              <span className="inline-flex md:hidden">
                <RadioMenu
                  label="More options"
                  icon={<MoreIcon />}
                  value={theme}
                  onValueChange={onThemeChange}
                  options={THEME_OPTIONS}
                  before={time}
                  open={openMenu === "overflow" ? true : undefined}
                  portalContainer={openMenu === "overflow" ? menuContainer : undefined}
                />
              </span>
            </>
          )}
        </div>
      </header>
    </>
  );
}
