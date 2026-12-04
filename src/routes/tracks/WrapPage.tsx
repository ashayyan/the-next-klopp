// The chapter wrap-up `/tracks/:trackId/:partId/chapters/:chapterEndId/wrap` (08-22, D-21..D-23,
// 08-UI-SPEC "Wrap-up page", E3): one centred column with three short parts, about five minutes and
// nothing scored. 1. Watch one clip (the Watch Gym player embedded, "Check answer" quiet, no "Next
// clip"). 2. Explain it in two sentences (a text area, or "Say it out loud instead"). 3. What would a
// scout look for here (a text area, then a model answer to compare the ideas with). "Finish the
// wrap-up" is the one primary and is enabled at any time: it records the chapter as done and counts a
// study unit for the day, and writes no review card and no score.
//
// The learner's words save to the `notes` table on blur or after 600 ms of quiet (wrapNotes.ts) and
// the toast "Saved on this computer." shows at most once per visit. A refused save keeps the text on
// screen and says so in a danger line. The loader reads the chapters chunk, the finished wrap-ups, the
// saved notes and the missions chunk before the first render, so the `h1` and the saved text arrive
// together and nothing moves after load (E3 loading). The chapter id comes from the address bar and is
// only compared with the build's own chapters (T-08-55); an unknown or unfinished chapter is the
// not-found layout. Every string the learner wrote is React text, never markup (T-08-53).
import { useEffect, useMemo, useRef, useState } from "react";
import { useLoaderData, useNavigate, useParams } from "react-router";
import { findPart, findTrack } from "../../content/browse.ts";
import {
  type ChapterEntry,
  type ChaptersLoad,
  type ChaptersModule,
  loadChapters,
} from "../../content/chapters.ts";
import type { CurriculumPart, CurriculumTrack } from "../../content/lessons.ts";
import { curriculum, lessons } from "../../content/lessons.ts";
import { ClaimScopeContext, DEFAULT_CLAIM_SCOPE } from "../../content/mdx/claimContext.ts";
import { SourceChip } from "../../content/mdx/SourceChip.tsx";
import {
  type ChapterEndsDone,
  finishChapterEnd,
  readChapterEnds,
} from "../../progress/chapterEnds.ts";
import { now as clockNow } from "../../progress/clock.ts";
import { Button } from "../../ui/Button.tsx";
import { INPUT_CLASS } from "../../ui/Field.tsx";
import { CrossIcon } from "../../ui/icons/index.tsx";
import { Link } from "../../ui/Link.tsx";
import { Badge } from "../../ui/lesson/Badge.tsx";
import { Surface } from "../../ui/Surface.tsx";
import { AppBar } from "../../ui/shell/AppBar.tsx";
import { Breadcrumb, inAppClick } from "../../ui/shell/Breadcrumb.tsx";
import { ShellFooter } from "../../ui/shell/ShellFooter.tsx";
import { StatusPanel } from "../../ui/shell/StatusPanel.tsx";
import { usePageTitle } from "../../ui/shell/usePageTitle.ts";
import { useHasToasts, useToast } from "../../ui/Toast.tsx";
import { CLIP_ERROR_BODY, CLIP_ERROR_HEADING } from "../../watch-gym/ClipStage.tsx";
import { loadMissions, type MissionEntry, missionById } from "../../watch-gym/missions.ts";
import { WatchGymPlayer } from "../../watch-gym/WatchGymPlayer.tsx";
import { useAutosave } from "../goals/autosave.ts";
import { charactersLeft } from "../goals/copy.ts";
import { NotFoundLayout, SHELL_H1, SHELL_MAIN } from "./layout.tsx";
import { singleFlight } from "./singleFlight.ts";
import {
  readWrapNotes,
  saveWrapNote,
  WRAP_MAX,
  type WrapNotes,
  type WrapStep,
} from "./wrapNotes.ts";

export const WRAP_TIME_LINE = "About 5 min. Nothing here is scored.";
export const PART_ONE = "1. Watch one clip";
export const PART_TWO = "2. Explain it in two sentences";
export const PART_THREE = "3. What would a scout look for here?";
export const EXPLAIN_LABEL = "Your two sentences";
export const SCOUT_LABEL = "Your answer";
export const SAY_ALOUD = "Say it out loud instead";
export const SAY_ALOUD_NOTE = "Nothing is recorded. Say it in about 30 seconds, then carry on.";
export const SHOW_MODEL = "Show a model answer";
export const SHOW_WITHOUT_WRITING = "Show it without writing";
export const MODEL_HEADING = "A model answer";
export const MODEL_NOTE = "Yours may say it differently. Compare the ideas, not the words.";
export const FINISH = "Finish the wrap-up";
export const FINISHED = "Finished";
export const BACK_TO_TRACK = "Back to Track 1";
export const SAVED_TOAST = "Saved on this computer.";
export const NOTE_SAVE_ERROR =
  "Your sentences couldn’t be saved. Copy them somewhere safe, then reload the page.";
export const FINISH_SAVE_ERROR =
  "This wrap-up couldn’t be marked as finished. Reload the page and try again.";
export const UNKNOWN_HEADING = "Chapter not found";
export const UNKNOWN_BODY = "This chapter doesn’t exist. Pick one from Track 1.";
export const LOAD_ERROR_HEADING = "The wrap-up didn’t load";
export const LOAD_ERROR_BODY =
  "Reload the page. If it happens again, run npm run validate and read its message.";

/** The count from which a text area says how many characters are left. */
const COUNTER_FROM = 40;

/** "Chapter {n} wrapped up." */
export const wrappedUp = (n: number): string => `Chapter ${n} wrapped up.`;
/** "Chapter {n} of {total}. About 5 min. Nothing here is scored." */
export const timeLine = (n: number, total: number): string =>
  `Chapter ${n} of ${total}. ${WRAP_TIME_LINE}`;

const H2 = "font-display text-heading [font-stretch:var(--font-display-stretch)]";
const H3 = "font-display text-body font-semibold";
const PART_CLASS = "flex flex-col gap-4 border-control-border border-t pt-8";

/** What the loader hands the page: plain data, safe to serialise. */
export interface WrapPageData {
  chapters: ChaptersLoad | null;
  ends: ChapterEndsDone;
  notes: WrapNotes;
  /** The mission list; null when its chunk did not load. */
  missions: readonly MissionEntry[] | null;
}

/** The chapter of a wrap-up route, or why there is none. */
export type WrapTarget =
  | { kind: "found"; module: ChaptersModule; chapter: ChapterEntry; next: ChapterEntry | null }
  | { kind: "failed" }
  | { kind: "unknown" };

/**
 * The chapter the address names: it must be in this build's chapters module with a wrap-up, and one of
 * its lessons must sit in the named part. `next` is the following chapter when it has lessons to open.
 */
export function wrapTarget(
  chapters: ChaptersLoad | null,
  partId: string | undefined,
  chapterEndId: string | undefined,
): WrapTarget {
  if (chapters === null) return { kind: "unknown" };
  if (chapters.kind === "failed") return { kind: "failed" };
  const module = chapters.chapters;
  const chapter = module.chapters.find((c) => c.id === chapterEndId);
  if (!chapter?.end) return { kind: "unknown" };
  const inPart = chapter.lessons.some(
    (id) => lessons.find((lesson) => lesson.id === id)?.chapter === partId,
  );
  if (!inPart) return { kind: "unknown" };
  const next = module.chapters.find((c) => c.number === chapter.number + 1 && c.lessons.length > 0);
  return { kind: "found", module, chapter, next: next ?? null };
}

/** Reads everything the first render shows. Never throws. */
export async function loader({
  params,
}: {
  params: { trackId?: string; partId?: string; chapterEndId?: string };
}): Promise<WrapPageData> {
  const chapters = await loadChapters(params.trackId);
  const target = wrapTarget(chapters, params.partId, params.chapterEndId);
  if (target.kind !== "found") {
    return { chapters, ends: {}, notes: { explain: "", scout: "" }, missions: null };
  }
  const [ends, notes, missions] = await Promise.all([
    readChapterEnds(),
    readWrapNotes(target.chapter.id),
    loadMissions().catch(() => null),
  ]);
  return { chapters, ends, notes, missions };
}

export default function WrapPage() {
  const data = useLoaderData() as WrapPageData;
  return <WrapPageView data={data} />;
}

function ErrorLine({ children, which }: { children: string; which: "notes" | "finish" }) {
  return (
    <p
      role="alert"
      data-error={which}
      className="flex items-start gap-1 text-body text-danger [&_svg]:mt-1 [&_svg]:shrink-0"
    >
      <CrossIcon className="size-4" />
      <span className="min-w-0 break-words">{children}</span>
    </p>
  );
}

export function WrapPageView({ data }: { data: WrapPageData }) {
  const { trackId, partId, chapterEndId } = useParams();
  const track = findTrack(curriculum.tracks, trackId);
  const part = track ? findPart(track, partId) : undefined;
  const target = wrapTarget(data.chapters, partId, chapterEndId);
  if (!track || !part || target.kind === "unknown") {
    return (
      <NotFoundLayout
        pageTitle={UNKNOWN_HEADING}
        heading={UNKNOWN_HEADING}
        body={UNKNOWN_BODY}
        primary={{ label: BACK_TO_TRACK, to: `/tracks/${track?.id ?? "t01-the-game"}` }}
      />
    );
  }
  if (target.kind === "failed") {
    return (
      <>
        <AppBar current="tracks" />
        <main id="content" tabIndex={-1} className={SHELL_MAIN}>
          <div className="mx-auto w-full max-w-180">
            <StatusPanel
              tone="danger"
              heading={LOAD_ERROR_HEADING}
              body={LOAD_ERROR_BODY}
              links={[{ label: BACK_TO_TRACK, to: `/tracks/${track.id}` }]}
            />
          </div>
        </main>
        <ShellFooter />
      </>
    );
  }
  return (
    <WrapView
      key={target.chapter.id}
      track={track}
      part={part}
      module={target.module}
      chapter={target.chapter}
      next={target.next}
      data={data}
    />
  );
}

interface WrapViewProps {
  track: CurriculumTrack;
  part: CurriculumPart;
  module: ChaptersModule;
  chapter: ChapterEntry;
  next: ChapterEntry | null;
  data: WrapPageData;
}

/** The wrap-up with the app-wide toast when there is one; a tree without a provider still saves. */
function WrapView(props: WrapViewProps) {
  return useHasToasts() ? <ToastingWrap {...props} /> : <Wrap {...props} />;
}

function ToastingWrap(props: WrapViewProps) {
  const toast = useToast();
  return <Wrap {...props} notify={(title) => toast.add({ title })} />;
}

function Wrap({
  track,
  part,
  module,
  chapter,
  next,
  data,
  notify,
}: WrapViewProps & { notify?: (title: string) => void }) {
  const navigate = useNavigate();
  const heading = useRef<HTMLHeadingElement>(null);
  const title = `Wrap-up: ${chapter.title}`;
  usePageTitle(title, { heading });
  const end = chapter.end;
  const mission = data.missions ? missionById(data.missions, end?.missionId ?? "") : undefined;

  const [text, setText] = useState<WrapNotes>(data.notes);
  const textRef = useRef<WrapNotes>(data.notes);
  const [saveError, setSaveError] = useState(false);
  const toasted = useRef(false);
  const [spoken, setSpoken] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const doneAtLoad = data.ends[chapter.id] !== undefined;
  const [done, setDone] = useState(doneAtLoad);
  const modelHeading = useRef<HTMLHeadingElement>(null);
  const [finishError, setFinishError] = useState(false);
  const opened = useRef(clockNow().getTime());

  const onSaved = () => {
    setSaveError(false);
    if (toasted.current) return;
    toasted.current = true;
    notify?.(SAVED_TOAST);
  };
  const onError = () => setSaveError(true);
  const explainSave = useAutosave({
    save: () => saveWrapNote(chapter.id, "explain", textRef.current.explain),
    onSaved,
    onError,
  });
  const scoutSave = useAutosave({
    save: () => saveWrapNote(chapter.id, "scout", textRef.current.scout),
    onSaved,
    onError,
  });
  const saves = { explain: explainSave, scout: scoutSave } as const;

  const change = (step: WrapStep, value: string) => {
    textRef.current = { ...textRef.current, [step]: value };
    setText(textRef.current);
    saves[step].type();
  };

  const scope = useMemo(
    () => ({
      ...DEFAULT_CLAIM_SCOPE,
      citations: [...new Set((end?.scout.modelAnswer ?? []).flatMap((point) => point.sources))],
      source: (id: string) => (Object.hasOwn(module.sources, id) ? module.sources[id] : undefined),
    }),
    [end, module.sources],
  );

  // The reveal controls leave the page when the model answer opens, so focus moves to its heading.
  useEffect(() => {
    if (revealed) modelHeading.current?.focus();
  }, [revealed]);

  // One transaction writes the chapter and its study unit, so a refusal counts nothing and the page
  // says so; a second click while the first is still saving does nothing (WR-03).
  const finish = useMemo(
    () =>
      singleFlight(async () => {
        setFinishError(false);
        const at = clockNow();
        const stored = await finishChapterEnd(chapter.id, at, at.getTime() - opened.current);
        if (!stored) {
          setFinishError(true);
          return;
        }
        setDone(true);
      }),
    [chapter.id],
  );

  if (!end) return null;
  const open = revealed || done;
  const nextHref = next ? `/learn/${next.lessons[0]}` : `/tracks/${track.id}`;
  const nextLabel = next ? `Next: Chapter ${next.number}: ${next.title}` : BACK_TO_TRACK;

  return (
    <>
      <AppBar current="tracks" />
      <main id="content" tabIndex={-1} className={SHELL_MAIN}>
        <div
          className="mx-auto flex w-full max-w-180 flex-col gap-8"
          data-wrap-chapter={chapter.id}
        >
          <div>
            <Breadcrumb
              className="mb-4"
              items={[
                { label: "Tracks", href: "/tracks" },
                { label: track.title, href: `/tracks/${track.id}` },
                { label: `Part ${part.letter}`, href: `/tracks/${track.id}/${part.chapter}` },
                { label: "Wrap-up" },
              ]}
            />
            <h1 ref={heading} tabIndex={-1} className={SHELL_H1}>
              {title}
            </h1>
            <p className="mt-2 text-ink-muted text-label">
              {timeLine(chapter.number, module.chapterCount)}
            </p>
            {doneAtLoad ? (
              <p className="mt-2" data-wrap-done="">
                <Badge kind="done">{FINISHED}</Badge>
              </p>
            ) : null}
          </div>

          <section
            aria-labelledby="wrap-clip"
            data-wrap-part="clip"
            className="flex flex-col gap-4"
          >
            <h2 id="wrap-clip" className={H2}>
              {PART_ONE}
            </h2>
            {mission ? (
              <WatchGymPlayer key={mission.id} mission={mission} mode="embedded" />
            ) : (
              <StatusPanel tone="danger" heading={CLIP_ERROR_HEADING} body={CLIP_ERROR_BODY} />
            )}
          </section>

          <section aria-labelledby="wrap-explain" data-wrap-part="explain" className={PART_CLASS}>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <h2 id="wrap-explain" className={H2}>
                {PART_TWO}
              </h2>
              {spoken ? <Badge kind="done">Done</Badge> : null}
            </div>
            <p className="text-body">{end.task.prompt}</p>
            <NoteField
              id="wrap-explain-field"
              label={EXPLAIN_LABEL}
              rows={4}
              max={WRAP_MAX.explain}
              value={text.explain}
              onChange={(value) => change("explain", value)}
              onBlur={() => explainSave.flush()}
              field="explain"
            />
            <div className="flex flex-col items-start gap-2">
              <Button variant="quiet" onClick={() => setSpoken(true)}>
                {SAY_ALOUD}
              </Button>
              <p role="status" className="text-ink-muted text-label" data-wrap-spoken="">
                {spoken ? SAY_ALOUD_NOTE : null}
              </p>
            </div>
          </section>

          <section aria-labelledby="wrap-scout" data-wrap-part="scout" className={PART_CLASS}>
            <h2 id="wrap-scout" className={H2}>
              {PART_THREE}
            </h2>
            <p className="text-body">{end.scout.prompt}</p>
            <NoteField
              id="wrap-scout-field"
              label={SCOUT_LABEL}
              rows={3}
              max={WRAP_MAX.scout}
              value={text.scout}
              onChange={(value) => change("scout", value)}
              onBlur={() => scoutSave.flush()}
              field="scout"
            />
            {saveError ? <ErrorLine which="notes">{NOTE_SAVE_ERROR}</ErrorLine> : null}
            {open ? null : (
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                <Button
                  variant="quiet"
                  disabled={text.scout.trim() === ""}
                  onClick={() => setRevealed(true)}
                >
                  {SHOW_MODEL}
                </Button>
                <Link
                  variant="standalone"
                  href="#wrap-model"
                  data-wrap-show-without-writing=""
                  onClick={(event) => {
                    event.preventDefault();
                    setRevealed(true);
                  }}
                >
                  {SHOW_WITHOUT_WRITING}
                </Link>
              </div>
            )}
            {open ? (
              <ClaimScopeContext.Provider value={scope}>
                <Surface level="panel" className="rounded-md p-4 md:p-6">
                  <div id="wrap-model" data-wrap-model="" className="flex flex-col gap-4">
                    <h3 ref={modelHeading} tabIndex={-1} className={`${H3} focus:outline-none`}>
                      {MODEL_HEADING}
                    </h3>
                    <ul className="m-0 flex list-disc flex-col gap-2 pl-5">
                      {end.scout.modelAnswer.map((point) => (
                        <li key={point.text} className="text-body">
                          {/* A paragraph, so a chip counts as a target inside a sentence (WCAG 2.5.8). */}
                          <p>
                            {point.text}
                            {point.sources.map((source) => (
                              <SourceChip key={source} cite={source} />
                            ))}
                          </p>
                        </li>
                      ))}
                    </ul>
                    <p className="text-ink-muted text-label">{MODEL_NOTE}</p>
                  </div>
                </Surface>
              </ClaimScopeContext.Provider>
            ) : null}
          </section>

          <div className={PART_CLASS}>
            <div className="flex flex-col items-start gap-2">
              {done ? (
                doneAtLoad ? null : (
                  <Badge kind="done">{FINISHED}</Badge>
                )
              ) : (
                <Button variant="primary" data-primary="" onClick={() => void finish()}>
                  {FINISH}
                </Button>
              )}
              <p role="status" data-wrap-status="" className="text-body">
                {done ? wrappedUp(chapter.number) : null}
              </p>
              {done ? (
                <Link variant="standalone" href={nextHref} onClick={inAppClick(navigate, nextHref)}>
                  {nextLabel}
                </Link>
              ) : null}
            </div>
            {finishError ? <ErrorLine which="finish">{FINISH_SAVE_ERROR}</ErrorLine> : null}
          </div>
        </div>
      </main>
      <ShellFooter />
    </>
  );
}

interface NoteFieldProps {
  id: string;
  label: string;
  rows: number;
  max: number;
  value: string;
  field: WrapStep;
  onChange: (value: string) => void;
  onBlur: () => void;
}

/** A labelled text area that stops at `max` characters and, near the limit, says how many are left. */
function NoteField({ id, label, rows, max, value, field, onChange, onBlur }: NoteFieldProps) {
  const counterId = `${id}-counter`;
  const left = max - value.length;
  return (
    <div className="flex flex-col items-start gap-1">
      <label htmlFor={id} className="font-semibold text-ink text-label">
        {label}
      </label>
      <textarea
        id={id}
        data-wrap-field={field}
        rows={rows}
        maxLength={max}
        value={value}
        aria-describedby={counterId}
        onChange={(event) => onChange(event.target.value)}
        onBlur={onBlur}
        className={`${INPUT_CLASS} resize-y py-2`}
      />
      <p id={counterId} role="status" aria-live="polite" className="text-ink-muted text-label">
        {left <= COUNTER_FROM ? charactersLeft(left) : null}
      </p>
    </div>
  );
}
