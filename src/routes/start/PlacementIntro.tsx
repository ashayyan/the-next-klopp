// `/start/placement` (07-UI-SPEC "Placement intro", D-16, D-23, D-27): what the four parts are, the
// list of parts with their status, and the one primary that starts or resumes. The h1 and the copy
// render at once; the part statuses read "Loading…" until the stored placement answers, and the
// primary appears only after that, so it never names a part that is already finished. A build with
// no placement questions says so, and an unknown part id in the URL lands here with a plain line.
import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { SourceChip } from "../../content/mdx/SourceChip.tsx";
import { HAS_PLACEMENT, PARTS, partNumber } from "../../placement/content.ts";
import {
  FINISHED,
  GUESS_SOURCE_ID,
  IN_PROGRESS,
  INTRO_ALL_DONE,
  INTRO_BODY,
  INTRO_COMING,
  INTRO_EFFECT,
  INTRO_GUESS,
  INTRO_TITLE,
  LOADING,
  PART_LINE,
  partLabel,
  resumeLabel,
  SEE_YOUR_MAP,
  startLabel,
  UNKNOWN_PART,
} from "../../placement/copy.ts";
import { emptyPlacement, type PartStatus, partStatus } from "../../placement/state.ts";
import { readPlacement } from "../../placement/store.ts";
import type { PlacementValue } from "../../progress/schema.ts";
import { Button } from "../../ui/Button.tsx";
import { ChevronIcon } from "../../ui/icons/index.tsx";
import { Link } from "../../ui/Link.tsx";
import { Badge } from "../../ui/lesson/Badge.tsx";
import { AppBar } from "../../ui/shell/AppBar.tsx";
import { inAppClick } from "../../ui/shell/Breadcrumb.tsx";
import { ListRow, RowList } from "../../ui/shell/ListRow.tsx";
import { ShellFooter } from "../../ui/shell/ShellFooter.tsx";
import { usePageTitle } from "../../ui/shell/usePageTitle.ts";
import { SHELL_MAIN } from "../tracks/layout.tsx";
import { StartScope } from "./StartScope.tsx";

const MAP_PATH = "/start/placement/map";
const CITATIONS = [GUESS_SOURCE_ID] as const;

const H1 =
  "break-words font-display text-display [font-stretch:var(--font-display-stretch)] focus:outline-none";

/** The part the primary leads to: the first one in progress, else the first not started; null when all are finished. */
function nextPart(statuses: readonly PartStatus[]): { index: number; resume: boolean } | null {
  const started = statuses.indexOf("in-progress");
  if (started >= 0) return { index: started, resume: true };
  const fresh = statuses.indexOf("not-started");
  return fresh >= 0 ? { index: fresh, resume: false } : null;
}

export default function PlacementIntro() {
  const navigate = useNavigate();
  const location = useLocation();
  const h1 = useRef<HTMLHeadingElement>(null);
  const [value, setValue] = useState<PlacementValue | null>(null);
  usePageTitle(INTRO_TITLE, { heading: h1 });

  useEffect(() => {
    let live = true;
    void readPlacement().then((read) => {
      if (live) setValue(read);
    });
    return () => {
      live = false;
    };
  }, []);

  const unknownPart = (location.state as { unknownPart?: boolean } | null)?.unknownPart === true;
  const statuses = useMemo(
    () => PARTS.map((part) => partStatus((value ?? emptyPlacement()).parts[part.id])),
    [value],
  );
  const next = value === null ? null : nextPart(statuses);
  const anyFinished = value !== null && PARTS.some((part) => value.parts[part.id]?.finishedAt);
  const allDone = value !== null && next === null && HAS_PLACEMENT;

  return (
    <>
      <AppBar />
      <main id="content" tabIndex={-1} className={SHELL_MAIN}>
        <div className="mx-auto max-w-180">
          <h1 ref={h1} tabIndex={-1} className={H1}>
            {INTRO_TITLE}
          </h1>
          {unknownPart ? (
            <p role="status" data-unknown-part="" className="mt-4 text-body">
              {UNKNOWN_PART}
            </p>
          ) : null}

          {HAS_PLACEMENT ? (
            <StartScope citations={CITATIONS}>
              <p className="mt-4 max-w-prose text-body">{INTRO_BODY}</p>
              <p className="mt-2 max-w-prose text-body">
                {INTRO_GUESS}
                <SourceChip cite={GUESS_SOURCE_ID} />
              </p>
              <p className="mt-2 max-w-prose text-ink-muted text-label">{INTRO_EFFECT}</p>

              <div className="mt-6">
                <RowList label="Parts">
                  {PARTS.map((part, i) => {
                    const status = statuses[i];
                    return (
                      <ListRow
                        key={part.id}
                        to={`/start/placement/${part.id}`}
                        title={partLabel(partNumber(part.id), part.title)}
                        meta={PART_LINE}
                        // Each part opens from its row, in any order: the chevron says the row is a
                        // way in, not a plain list line (07-UI-REVIEW fix 4).
                        trailing={<ChevronIcon className="size-5 text-ink" />}
                        badges={
                          value === null ? (
                            <span data-part-status="loading" className="text-ink-muted text-label">
                              {LOADING}
                            </span>
                          ) : status === "in-progress" ? (
                            <Badge kind="neutral">{IN_PROGRESS}</Badge>
                          ) : status === "finished" ? (
                            <Badge kind="done">{FINISHED}</Badge>
                          ) : null
                        }
                      />
                    );
                  })}
                </RowList>
              </div>

              {allDone ? (
                <p data-all-done="" className="mt-6 max-w-prose text-body">
                  {INTRO_ALL_DONE}
                </p>
              ) : null}
              <div className="mt-6 flex flex-col items-start gap-2">
                {next !== null ? (
                  <Button
                    variant="primary"
                    data-primary=""
                    onClick={() => {
                      const part = PARTS[next.index];
                      if (part) navigate(`/start/placement/${part.id}`);
                    }}
                    className="w-full min-[480px]:w-auto"
                  >
                    {(next.resume ? resumeLabel : startLabel)(
                      next.index + 1,
                      PARTS[next.index]?.title ?? "",
                    )}
                  </Button>
                ) : null}
                {anyFinished ? (
                  <Link
                    variant="standalone"
                    href={MAP_PATH}
                    onClick={inAppClick(navigate, MAP_PATH)}
                  >
                    {SEE_YOUR_MAP}
                  </Link>
                ) : null}
              </div>
            </StartScope>
          ) : (
            <p data-coming="" className="mt-4 max-w-prose text-body">
              {INTRO_COMING}
            </p>
          )}
        </div>
      </main>
      <ShellFooter />
    </>
  );
}
