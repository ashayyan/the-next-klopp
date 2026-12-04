// The standalone "That’s enough" link of a short session (06-16, D-37; 08-31 for a clip). A plain click
// ends the session in place on `/session?end=1`, where the day is counted in full; a modified click is
// the browser's. Shared by `/session` and a clip opened with `?low=1`, in its own file so the Watch
// Gym route does not pull in the session page.
import { useNavigate } from "react-router";
import { SESSION_END_HREF as END_HREF, THAT_IS_ENOUGH } from "../../content/runtime/ResumeNote.tsx";
import { Link } from "../../ui/Link.tsx";
import { inAppClick } from "../../ui/shell/Breadcrumb.tsx";

export function EnoughLink() {
  const navigate = useNavigate();
  return (
    <Link
      variant="standalone"
      href={END_HREF}
      onClick={inAppClick(navigate, END_HREF)}
      data-enough=""
    >
      {THAT_IS_ENOUGH}
    </Link>
  );
}
