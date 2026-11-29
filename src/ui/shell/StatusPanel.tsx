// The empty, error and not-found panel (05-UI-SPEC "Loading and errors in the lesson", "Not-found and
// app error", "Color"): a panel surface with a heading, one body line, at most one primary action and
// optional standalone links. `tone="danger"` adds the 4 px `--danger` left border; there is no other
// error decoration (no icon, no animation). Reused by the lesson frame, the shell pages and the
// interaction slot.
import type { ReactNode, Ref } from "react";
import { useNavigate } from "react-router";
import { Button } from "../Button.tsx";
import { Link } from "../Link.tsx";
import { Surface } from "../Surface.tsx";
import { inAppClick } from "./Breadcrumb.tsx";

export type StatusPanelPrimary = { label: string } & (
  | { onClick: () => void; to?: undefined }
  | { to: string; onClick?: undefined }
);

export interface StatusPanelProps {
  heading: string;
  /** `h1` on a page of its own (not-found), `h2` inside a page. */
  headingLevel?: 1 | 2;
  /** Ref for the heading, which takes focus on a route change (`usePageTitle`). */
  headingRef?: Ref<HTMLHeadingElement>;
  body: ReactNode;
  /** `danger` draws the 4 px `--danger` left border. */
  tone?: "plain" | "danger";
  /** At most one primary action on a screen. */
  primary?: StatusPanelPrimary;
  links?: { label: string; to: string }[];
  /** Extra content after the actions (the route error’s "Error details" disclosure). */
  children?: ReactNode;
  className?: string;
}

const HEADING =
  "font-display text-heading [font-stretch:var(--font-display-stretch)] focus:outline-none";

export function StatusPanel({
  heading,
  headingLevel = 2,
  headingRef,
  body,
  tone = "plain",
  primary,
  links,
  children,
  className,
}: StatusPanelProps) {
  const navigate = useNavigate();
  const Heading = headingLevel === 1 ? "h1" : "h2";
  const border = tone === "danger" ? " border-danger border-l-4" : "";
  return (
    <Surface level="panel" className={`rounded-md p-4 md:p-6${border}`}>
      <div data-status-panel data-tone={tone} className={`flex flex-col gap-4 ${className ?? ""}`}>
        <Heading ref={headingRef} tabIndex={-1} className={HEADING}>
          {heading}
        </Heading>
        <p className="max-w-prose text-body">{body}</p>
        {primary || links?.length ? (
          <div className="flex flex-col items-start gap-2 pt-2">
            {primary ? (
              <Button
                variant="primary"
                onClick={primary.onClick ?? (() => navigate(primary.to ?? "/"))}
              >
                {primary.label}
              </Button>
            ) : null}
            {links?.map((link) => (
              <Link
                key={link.to}
                variant="standalone"
                href={link.to}
                onClick={inAppClick(navigate, link.to)}
              >
                {link.label}
              </Link>
            ))}
          </div>
        ) : null}
        {children}
      </div>
    </Surface>
  );
}
