// The shell app bar (05-UI-SPEC "App bar"): skip link, wordmark, from 768 px the nav links, the
// "I'm confused here" button and the Theme menu; below it the wordmark, the icon-only confusion button
// and one "Menu" button. From 768 px to 1023 px the confusion button stays icon-only (its name is the
// same) so the wordmark and the four links never overlap (08-23). The button saves a note from every
// shell page (06-04, LRN-06). 56 px tall on
// the page ground, no border and no shadow. The current page's link is marked with
// `aria-current="page"`, weight 600 and a 2 px ink underline, never the accent. The skip link is a
// plain `#content` anchor: the browser moves focus to the pages’ `main#content` (`tabIndex={-1}`).
// Shell pages render it themselves, so the route list stays flat. Libero's button (ADR 0030) sits
// after the links and before the confusion button; its panel loads on the first press. Below 768 px
// the destinations also sit in the bottom tab bar (TabBar.tsx, PH-02); the Menu keeps the full list
// and the theme.
import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { CompanionButton } from "../../companion/CompanionButton.tsx";
import { clearLessonContext, setFeedbackContext } from "../../progress/feedbackContext.ts";
import { saveFeedbackLazy } from "../../progress/feedbackLazy.ts";
import { MoreIcon, ThemeIcon } from "../icons/index.tsx";
import { Link } from "../Link.tsx";
import { Badge } from "../lesson/Badge.tsx";
import { ConfusionButton } from "../lesson/ConfusionButton.tsx";
import { THEME_OPTIONS } from "../lesson/ShellBar.tsx";
import { RadioMenu } from "../Menu.tsx";
import { applyDocumentTheme, readStoredTheme, type ThemeChoice } from "../theme.ts";
import { inAppClick } from "./Breadcrumb.tsx";
import { SkipLink } from "./SkipLink.tsx";
import { TabBar } from "./TabBar.tsx";
import { WORDMARK } from "./wordmark.ts";

export type AppBarCurrent = "home" | "tracks" | "watch-gym" | "progress" | "whats-new";

export interface AppBarProps {
  /** The page the learner is on, so its nav link is marked current. */
  current?: AppBarCurrent;
}

const NAV: readonly { id: Exclude<AppBarCurrent, "home">; label: string; href: string }[] = [
  { id: "tracks", label: "Tracks", href: "/tracks" },
  { id: "watch-gym", label: "Watch Gym", href: "/watch-gym" },
  { id: "progress", label: "Progress", href: "/progress" },
  { id: "whats-new", label: "What\u2019s new", href: "/whats-new" },
];

export function AppBar({ current }: AppBarProps) {
  const navigate = useNavigate();
  const route = useLocation().pathname;
  // A note saved from a shell page names this route and no lesson screen.
  useEffect(() => {
    clearLessonContext();
    setFeedbackContext({ route });
  }, [route]);
  const [theme, setTheme] = useState<ThemeChoice>(() => readStoredTheme());
  const changeTheme = (choice: ThemeChoice) => {
    setTheme(choice);
    applyDocumentTheme(choice);
  };
  const menuLinks = [
    { label: "Home", href: "/", current: current === "home" },
    ...NAV.map((item) => ({ label: item.label, href: item.href, current: current === item.id })),
  ].map((link) => ({ ...link, onClick: inAppClick(navigate, link.href) }));

  return (
    <>
      <SkipLink />
      <header
        data-app-bar
        className="mx-auto flex h-14 w-full max-w-360 items-center justify-between gap-2 px-4 md:px-6 xl:px-8"
      >
        <div className="flex min-w-0 items-center gap-3">
          <a
            href="/"
            onClick={inAppClick(navigate, "/")}
            className={`inline-flex min-h-11 items-center no-underline outline-offset-2 fv:outline-2 fv:outline-focus-ring ${WORDMARK}`}
          >
            The Next Klopp
          </a>
          {import.meta.env.DEV ? (
            <span className="hidden xl:inline-flex">
              <Badge kind="neutral">Drafts visible</Badge>
            </span>
          ) : null}
        </div>
        {/* 12 px apart below 1024 px so Libero fits beside the four links at 768 px (08-23 rule: 8 px). */}
        <div className="flex shrink-0 items-center gap-3 lg:gap-4">
          <nav aria-label="Main" className="hidden items-center md:flex">
            <ul className="m-0 flex list-none items-center gap-4 p-0">
              {NAV.map((item) => (
                <li key={item.id}>
                  <Link
                    variant="standalone"
                    href={item.href}
                    onClick={inAppClick(navigate, item.href)}
                    aria-current={current === item.id ? "page" : undefined}
                    className={current === item.id ? "font-semibold decoration-2!" : undefined}
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <CompanionButton />
          <ConfusionButton onSave={saveFeedbackLazy} labelFrom="lg" />
          <nav aria-label="Main" className="inline-flex items-center md:hidden">
            <RadioMenu
              label="Menu"
              icon={<MoreIcon />}
              value={theme}
              onValueChange={changeTheme}
              options={THEME_OPTIONS}
              links={menuLinks}
            />
          </nav>
          <span className="hidden md:inline-flex">
            <RadioMenu
              label="Theme"
              icon={<ThemeIcon />}
              value={theme}
              onValueChange={changeTheme}
              options={THEME_OPTIONS}
            />
          </span>
        </div>
      </header>
      <TabBar current={current} />
    </>
  );
}
