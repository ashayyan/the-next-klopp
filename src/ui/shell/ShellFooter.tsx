// The shell footer (07-16, D-14, 07-UI-SPEC "Shell footer"): the way back to the tour, the goals
// page and the Role Map from any shell page. A `<footer>` with a 1 px rule above and three Label
// links 24 px apart, 8 px between rows when they wrap at 320; each link is at least a 44 px target.
// No copyright, no social links, no middle dots. The tour link shows only when that lesson is in
// this build, so no build links to a lesson it does not hold. Lesson pages (`/learn/*`) have no
// footer; a guard test (ShellFooter.test.tsx) fails a shell page that renders the AppBar without it.
import { useNavigate } from "react-router";
import { appTour } from "../../content/lessons.ts";
import { Link } from "../Link.tsx";
import { inAppClick } from "./Breadcrumb.tsx";

export interface FooterLink {
  label: string;
  href: string;
}

/**
 * The links for a build. The tour link comes first and only when the build includes the tour lesson
 * (`tour`, from the build data, so a bundle that leaves the lesson out holds neither its id nor its
 * title: the content-leak gate); its label is the lesson's own title, "How this app works".
 */
export function footerLinks(tour: { id: string; title: string } | null): FooterLink[] {
  return [
    ...(tour ? [{ label: tour.title, href: `/learn/${tour.id}` }] : []),
    { label: "Your goals", href: "/goals" },
    { label: "Role Map", href: "/roles" },
  ];
}

export interface ShellFooterProps {
  /**
   * A path the page already offers as its own primary action: the footer leaves that link out, so
   * one destination is never offered twice on one screen (home on a first visit, where the primary
   * is the app tour; 07-UI-REVIEW fix 3).
   */
  omit?: string;
}

export function ShellFooter({ omit }: ShellFooterProps = {}) {
  const navigate = useNavigate();
  const links = footerLinks(appTour).filter((link) => link.href !== omit);
  return (
    <footer data-shell-footer className="mx-auto w-full max-w-360 px-4 pb-12 md:px-6 xl:px-8">
      <nav
        aria-label="More from this app"
        className="flex flex-wrap gap-x-6 gap-y-2 border-control-border border-t pt-2"
      >
        {links.map((link) => (
          <Link
            key={link.href}
            variant="standalone"
            href={link.href}
            onClick={inAppClick(navigate, link.href)}
            className="text-label"
          >
            {link.label}
          </Link>
        ))}
      </nav>
    </footer>
  );
}
