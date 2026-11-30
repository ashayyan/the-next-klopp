// `/start/placement/map` (07-UI-SPEC "Placement map", D-20, D-21): where the learner stands per
// concept, read-only in this plan. One lane per track that has placement concepts, in track order;
// each concept row has the 16 px state mark, its title and the state word. The map is derived from the
// stored cells on every read and shows no number of any kind: no right-answer count, no percentage,
// no count per state (D-21). A map reached with no finished part says so and offers part 1.
import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { TRACKS } from "../../content/tracks.ts";
import { answerLines } from "../../placement/answers.ts";
import { conceptOf, ITEMS, PARTS, PFSA, type StartConcept } from "../../placement/content.ts";
import {
  BACK_TO_HOME,
  conceptAnnouncement,
  LEGEND_ORDER,
  LOADING,
  laneTitle,
  MAP_EFFECT,
  MAP_EMPTY_BODY,
  MAP_PROVISIONAL,
  MAP_TITLE,
  OVERRIDE_ERROR,
  partDone,
  STATE_WORD,
  startLabel,
  takePart,
  takePartAgain,
} from "../../placement/copy.ts";
import { lines as pfsaLines } from "../../placement/pfsa.ts";
import { conceptStates, finishedOnce, type PartId } from "../../placement/state.ts";
import { clearOverride, readPlacement, setOverride } from "../../placement/store.ts";
import type { PlacementValue } from "../../progress/schema.ts";
import { Button } from "../../ui/Button.tsx";
import { Link } from "../../ui/Link.tsx";
import { AppBar } from "../../ui/shell/AppBar.tsx";
import { inAppClick } from "../../ui/shell/Breadcrumb.tsx";
import { ShellFooter } from "../../ui/shell/ShellFooter.tsx";
import { usePageTitle } from "../../ui/shell/usePageTitle.ts";
import { SHELL_MAIN } from "../tracks/layout.tsx";
import { ConceptRow } from "./ConceptRow.tsx";
import { PfsaCard } from "./PfsaCard.tsx";
import { StateMark } from "./StateMark.tsx";

const INTRO_PATH = "/start/placement";

const H1 =
  "break-words font-display text-display [font-stretch:var(--font-display-stretch)] focus:outline-none";
const H2 =
  "break-words font-display text-heading [font-stretch:var(--font-display-stretch)] focus:outline-none";

interface Lane {
  trackNumber: number;
  trackTitle: string;
  concepts: StartConcept[];
  /** The part whose questions the lane's concepts come from. */
  partId: string;
}

/** The lanes of the build: placement concepts grouped by track, in track order (T-07-50: known ids only). */
function buildLanes(): Lane[] {
  const lanes = new Map<number, Lane>();
  const seen = new Set<string>();
  for (const part of PARTS) {
    for (const item of part.items) {
      if (seen.has(item.concept)) continue;
      seen.add(item.concept);
      const concept = conceptOf(item.concept);
      if (!concept) continue;
      const lane = lanes.get(concept.trackNumber) ?? {
        trackNumber: concept.trackNumber,
        trackTitle: concept.trackTitle,
        concepts: [],
        partId: part.id,
      };
      lane.concepts.push(concept);
      lanes.set(concept.trackNumber, lane);
    }
  }
  return [...lanes.values()].sort((a, b) => a.trackNumber - b.trackNumber);
}

export default function PlacementMap() {
  const navigate = useNavigate();
  const location = useLocation();
  const h1 = useRef<HTMLHeadingElement>(null);
  const [value, setValue] = useState<PlacementValue | null>(null);
  const [announce, setAnnounce] = useState("");
  const [changeError, setChangeError] = useState(false);
  usePageTitle(MAP_TITLE, { heading: h1 });

  useEffect(() => {
    let live = true;
    void readPlacement().then((read) => {
      if (live) setValue(read);
    });
    return () => {
      live = false;
    };
  }, []);

  const lanes = useMemo(buildLanes, []);
  const views = useMemo(() => (value === null ? null : conceptStates(value, ITEMS)), [value]);
  const done = (partId: string): boolean =>
    Object.hasOwn(value?.parts ?? {}, partId) && finishedOnce(value?.parts[partId as PartId]);
  const anyDone = value !== null && PARTS.some((part) => done(part.id));
  const nextIndex = value === null ? -1 : PARTS.findIndex((part) => !done(part.id));
  const doneNumber = (location.state as { partDone?: number } | null)?.partDone;
  const status =
    typeof doneNumber === "number" && Number.isInteger(doneNumber) && doneNumber >= 1
      ? partDone(doneNumber)
      : "";

  // The PFSA card shows once, after a part is finished and until it is answered or skipped (D-26).
  const showCard = value !== null && anyDone && PFSA !== null && value.pfsa === undefined;
  const matched =
    value === null || PFSA === null
      ? []
      : pfsaLines(value.pfsa, PFSA.courses, (id) => TRACKS.find((track) => track.id === id)?.title);
  const afterCard = async () => {
    setValue(await readPlacement());
    h1.current?.focus({ preventScroll: true });
  };
  const next = showCard ? "quiet" : "primary";

  const goPart = (id: string) => navigate(`${INTRO_PATH}/${id}`);

  /** Save the learner's override at once, then read the row back so the map shows what is stored. */
  const change = async (concept: StartConcept, next: "known" | "new" | null) => {
    const { ok } =
      next === null ? await clearOverride(concept.id) : await setOverride(concept.id, next);
    setChangeError(!ok);
    const read = await readPlacement();
    setValue(read);
    if (!ok) return;
    const view = conceptStates(read, ITEMS)[concept.id];
    setAnnounce(conceptAnnouncement(concept.title, STATE_WORD[view?.state ?? "not-checked"]));
  };

  return (
    <>
      <AppBar />
      <main id="content" tabIndex={-1} className={SHELL_MAIN}>
        <div className="mx-auto max-w-180">
          <h1 ref={h1} tabIndex={-1} className={H1}>
            {MAP_TITLE}
          </h1>
          <p className="mt-2 text-ink-muted text-label">{MAP_PROVISIONAL}</p>
          <div role="status" data-map-status="" className="text-ink-muted text-label">
            {status ? <p className="mt-2">{status}</p> : null}
          </div>
          <p role="status" aria-live="polite" data-map-announce="" className="sr-only">
            {announce}
          </p>
          {changeError ? (
            <p role="alert" data-map-error="" className="mt-2 text-body">
              {OVERRIDE_ERROR}
            </p>
          ) : null}

          {showCard && PFSA ? (
            <PfsaCard courses={PFSA.courses} source={PFSA.source} onDone={afterCard} />
          ) : null}
          {matched.map((line) => (
            <p key={line} data-pfsa-answer="" className="mt-2 text-ink-muted text-label">
              {line}
            </p>
          ))}
          {matched.length > 0 ? (
            <Link
              variant="standalone"
              href="/goals"
              data-pfsa-change=""
              onClick={inAppClick(navigate, "/goals")}
            >
              Change on your goals page
            </Link>
          ) : null}

          {value === null ? (
            <p role="status" className="mt-6 text-body">
              {LOADING}
            </p>
          ) : !anyDone ? (
            <div data-map-empty="" className="mt-6 flex flex-col items-start gap-4">
              <p className="max-w-prose text-body">{MAP_EMPTY_BODY}</p>
              <Button
                variant="primary"
                data-primary=""
                onClick={() => PARTS[0] && goPart(PARTS[0].id)}
                className="w-full min-[480px]:w-auto"
              >
                {startLabel(1, PARTS[0]?.title ?? "")}
              </Button>
            </div>
          ) : (
            <>
              <ul
                aria-label="Marks"
                data-map-legend=""
                className="m-0 mt-6 flex list-none flex-wrap gap-x-6 gap-y-2 p-0 text-label"
              >
                {LEGEND_ORDER.map((state) => (
                  <li key={state} className="flex items-center gap-2">
                    <StateMark state={state} />
                    <span>{STATE_WORD[state]}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-6 flex flex-col divide-y divide-control-border">
                {lanes.map((lane) => {
                  const partIndex = PARTS.findIndex((part) => part.id === lane.partId);
                  const partTitle = PARTS[partIndex]?.title ?? "";
                  const taken = done(lane.partId);
                  return (
                    <section
                      key={lane.trackNumber}
                      data-lane={lane.trackNumber}
                      className="py-8 first:pt-0"
                    >
                      <h2 className={H2}>{laneTitle(lane.trackNumber, lane.trackTitle)}</h2>
                      <ul className="m-0 mt-4 flex list-none flex-col gap-2 p-0">
                        {lane.concepts.map((concept) => {
                          const view = views?.[concept.id];
                          return (
                            <ConceptRow
                              key={concept.id}
                              concept={concept}
                              state={view?.state ?? "not-checked"}
                              overridden={view?.overridden ?? false}
                              misconception={view?.misconception ?? false}
                              lines={value === null ? [] : answerLines(concept.id, value, ITEMS)}
                              onChange={change}
                            />
                          );
                        })}
                      </ul>
                      {PARTS[partIndex] ? (
                        <Link
                          variant="standalone"
                          className="mt-2"
                          href={`${INTRO_PATH}/${lane.partId}`}
                          onClick={inAppClick(navigate, `${INTRO_PATH}/${lane.partId}`)}
                        >
                          {taken
                            ? takePartAgain(partIndex + 1)
                            : takePart(partIndex + 1, partTitle)}
                        </Link>
                      ) : null}
                    </section>
                  );
                })}
              </div>

              <p className="mt-2 max-w-prose text-ink-muted text-label">{MAP_EFFECT}</p>

              <div className="mt-6">
                {nextIndex >= 0 ? (
                  <Button
                    variant={next}
                    data-primary={showCard ? undefined : ""}
                    onClick={() => PARTS[nextIndex] && goPart(PARTS[nextIndex].id)}
                    className="w-full min-[480px]:w-auto"
                  >
                    {startLabel(nextIndex + 1, PARTS[nextIndex]?.title ?? "")}
                  </Button>
                ) : (
                  <Button
                    variant={next}
                    data-primary={showCard ? undefined : ""}
                    onClick={() => navigate("/")}
                    className="w-full min-[480px]:w-auto"
                  >
                    {BACK_TO_HOME}
                  </Button>
                )}
              </div>
            </>
          )}
        </div>
      </main>
      <ShellFooter />
    </>
  );
}
