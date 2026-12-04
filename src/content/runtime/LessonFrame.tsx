// The lesson frame (DESIGN.md section 6, 05-UI-SPEC "Lesson runtime /learn/:lessonId"): top bar,
// step rail, breadcrumb and title, the step region (the MDX `<Step>` of the current screen only),
// the visual region `<Visual>` portals into, the source region and the step nav. Below 1280 px the
// DOM order is the visual order (step, visual and interaction, legend, source, nav), so Tab follows
// what the eye sees; from 1280 px the grid puts the visual in the centre columns. The current screen
// comes from `?step=`; moving on rewrites it with `replace`, so browser Back leaves the lesson and
// the in-app Back moves one screen. A screen change is instant: the window scrolls to the top,
// focus moves to the new step heading and one polite region announces the screen.
import { MDXProvider } from "@mdx-js/react";
import { type ReactNode, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router";
import type { AnswerReport } from "../../interactions/types.ts";
import { recordAnswer } from "../../progress/answers.ts";
import { now } from "../../progress/clock.ts";
import { clearLessonContext, setFeedbackContext } from "../../progress/feedbackContext.ts";
import { saveFeedbackLazy } from "../../progress/feedbackLazy.ts";
import { saveLessonProgress } from "../../progress/lessonProgress.ts";
import { putSetting } from "../../progress/settings.ts";
import { recordStudyUnitNow } from "../../progress/studyDays.ts";
import type { LessonStage, LessonStep } from "../../schemas/lesson.ts";
import { Badge } from "../../ui/lesson/Badge.tsx";
import { ConfusionButton } from "../../ui/lesson/ConfusionButton.tsx";
import { ShellBar } from "../../ui/lesson/ShellBar.tsx";
import { StepRail } from "../../ui/lesson/StepRail.tsx";
import { Breadcrumb, type BreadcrumbItem, inAppClick } from "../../ui/shell/Breadcrumb.tsx";
import { StatusPanel } from "../../ui/shell/StatusPanel.tsx";
import { usePageTitle } from "../../ui/shell/usePageTitle.ts";
import { applyDocumentTheme, readStoredTheme, type ThemeChoice } from "../../ui/theme.ts";
import { citationsIn, type LessonMeta, useLessonMeta } from "../lessonMeta.ts";
import type { LessonEntry } from "../lessons.ts";
import { allLockInReviewFree } from "../lockIn.ts";
import { type ClaimScope, ClaimScopeContext, metaScope } from "../mdx/claimContext.ts";
import { lessonComponents } from "../mdx/components.tsx";
import { RuleDateLine } from "../mdx/Rule.tsx";
import { devBadgeFor } from "./badges.ts";
import {
  LessonFrameContext,
  type LessonFrameValue,
  stepHeadingId,
  tapVisitKey,
} from "./context.ts";
import { InteractionSlot, interactionProblem } from "./InteractionSlot.tsx";
import { LessonComplete, reviewLineFor } from "./LessonComplete.tsx";
import { FRAME, isBuiltTemplate, screenClasses, screenKind, titleSizeClass } from "./layout.ts";
import { type LessonLoad, type LessonModule, peekLessonLoad, useLessonContent } from "./load.ts";
import { QuickCheckNote, ResumeNote, SESSION_END_HREF, ShortSessionNote } from "./ResumeNote.tsx";
import { resolveSaved } from "./resume.ts";
import { ScreenMarks } from "./ScreenMarks.tsx";
import { SourceLine } from "./SourceLine.tsx";
import { StepNav } from "./StepNav.tsx";
import { ctaLabel, isFinishScreen, railStepFor, screenAnnouncement } from "./stages.ts";
import { timeLeftLabel } from "./time.ts";

/** What the route loader read for this lesson: where the learner left it. */
export interface SavedLessonView {
  stepId: string;
  /** The stage of `stepId`, for the changed-lesson fallback (D-10). */
  stage?: LessonStage;
  finishedAt?: string | undefined;
  doneStepIds: readonly string[];
  startedAt?: string;
}

const DISPLAY = "font-display [font-stretch:var(--font-display-stretch)]";
// Headings take focus only from script (tabIndex -1) and are not controls, so they draw no ring.
const HEADING_FOCUS = "focus:outline-none";

/**
 * The step region for one chunk state (05-UI-SPEC "Loading and errors in the lesson"). Loading is a
 * plain status line, with no spinner or shimmer; a failed chunk is a danger panel with one way
 * forward. The import error is never shown: the panel carries fixed copy only.
 */
export function LessonStepRegion({ state, className }: { state: LessonLoad; className?: string }) {
  if (state.status === "ready") {
    const { Content } = state;
    return (
      <MDXProvider components={lessonComponents}>
        <Content />
      </MDXProvider>
    );
  }
  if (state.status === "loading") {
    return (
      <div data-lesson-step="loading" aria-busy="true" className={className}>
        <p role="status" className="text-body">
          Loading the lesson…
        </p>
      </div>
    );
  }
  return (
    <div data-lesson-step="error" className={className}>
      <StatusPanel
        tone="danger"
        heading="This lesson didn’t load"
        body="The lesson file couldn’t be fetched. Reload the page; if the app was just updated, a reload picks up the new version."
        primary={{ label: "Reload page", onClick: () => window.location.reload() }}
      />
    </div>
  );
}

function LessonContent({
  load,
  className,
  onSettled,
}: {
  load: Promise<LessonModule>;
  className?: string;
  /** Called once the chunk has settled, so the frame re-reads it (a failed chunk hides the step nav). */
  onSettled: () => void;
}) {
  const state = useLessonContent(load);
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs once per settled chunk
  useEffect(onSettled, [state]);
  return <LessonStepRegion state={state} className={className} />;
}

export interface LessonFrameProps {
  lesson: LessonEntry;
  /** The lesson's MDX module (one promise per lesson id, cached by the caller; a test can reject it). */
  load: Promise<LessonModule>;
  /** Context line under the title, "{Track title}, part {letter}". */
  context: string;
  breadcrumb: BreadcrumbItem[];
  /** For the complete view. */
  trackTitle: string;
  letter: string;
  chapterHref: string;
  next: { id: string; title: string } | null;
  /** The saved screen and answered steps, read by the route loader before the first render. */
  saved?: SavedLessonView | null;
  /** Focus mode as stored on this device, read by the route loader before the first render. */
  focus?: boolean;
  /** The Captions setting as stored on this device (default on), read by the route loader (D-43). */
  captions?: boolean;
  /** How many cards this lesson already had when the page opened, read by the route loader (D-27). */
  cardsBefore?: number;
  /** The first lock-in screen to offer "Skip to the quick check" at, read by the route loader (D-22). */
  quickCheck?: string | null;
  /**
   * The lesson's meta (screen citations, sources, glossary terms), read by the route loader before
   * the first render (08-01). Without it the frame reads it lazily: chips resolve once it arrives.
   */
  meta?: LessonMeta | null;
}

export const FOCUS_ON_ANNOUNCEMENT = "Focus mode on. Only the current step is shown.";
export const FOCUS_OFF_ANNOUNCEMENT = "Focus mode off.";

export function LessonFrame({
  lesson,
  load,
  context,
  breadcrumb,
  trackTitle,
  letter,
  chapterHref,
  next,
  saved = null,
  focus: initialFocus = false,
  captions = true,
  cardsBefore = 0,
  quickCheck = null,
  meta: loadedMeta,
}: LessonFrameProps) {
  const lazyMeta = useLessonMeta(loadedMeta ? undefined : lesson.id);
  const meta = loadedMeta ?? lazyMeta;
  const navigate = useNavigate();
  const route = useLocation().pathname;
  const [searchParams, setSearchParams] = useSearchParams();
  const [visualTarget, setVisualTarget] = useState<HTMLElement | null>(null);
  const [legendTarget, setLegendTarget] = useState<HTMLElement | null>(null);
  // Seeded from the saved row, keeping only ids this version of the lesson still has (T-06-01).
  const [done, setDone] = useState<ReadonlySet<string>>(
    () => new Set((saved?.doneStepIds ?? []).filter((id) => lesson.steps.some((s) => s.id === id))),
  );
  const doneRef = useRef(done);
  const [visit] = useState(() => new Map<string, unknown>());
  const [finished, setFinished] = useState(false);
  // Answers being stored, the cards they made this visit and the screens already counted as a unit.
  const pendingAnswers = useRef<Promise<void>[]>([]);
  const cardsMade = useRef(0);
  const [cardsCreated, setCardsCreated] = useState(0);
  const countedScreens = useRef(new Set<string>());
  const screenStartedAt = useRef(performance.now());
  const [announcement, setAnnouncement] = useState("");
  const [, setSettledTick] = useState(0);
  const onChunkSettled = useCallback(() => setSettledTick((n) => n + 1), []);
  const [theme, setTheme] = useState<ThemeChoice>(() => readStoredTheme());
  // Seeded from the stored setting the route loader read, so the first paint is already in the right
  // mode. Turning it on or off is instant and saved fire and forget (D-16, D-17).
  const [focus, setFocus] = useState(initialFocus);
  const onFocusChange = useCallback((next: boolean) => {
    setFocus(next);
    setAnnouncement(next ? FOCUS_ON_ANNOUNCEMENT : FOCUS_OFF_ANNOUNCEMENT);
    void putSetting("focus", next);
  }, []);
  const titleRef = useRef<HTMLHeadingElement>(null);

  const steps = lesson.steps;
  const requested = searchParams.get("step");
  // Which screen opens: `?step=`, then the saved screen, then the first screen of its stage, then
  // screen 1 (D-10). The note shows only until the learner leaves the opening screen: any screen
  // change writes `?step=`, which wins from then on.
  const resolved = useMemo(() => resolveSaved(steps, requested, saved), [steps, requested, saved]);
  const index = resolved.index;
  const step = steps[index] ?? steps[0];
  const fallback = searchParams.get("fallback") === "1";
  // `?session=short` (06-16, T-06-43): only the exact word turns the short-session line and the end
  // navigation on; it never changes grading or what is stored.
  const shortSession = searchParams.get("session") === "short";
  // `?skip=quick` (07-18, D-22, T-07-41): only the exact word moves the finish point to the last
  // lock-in screen. The lock-in answers still record and make their cards; no screen is marked done.
  const skipQuick = searchParams.get("skip") === "quick";
  // A `?step=` the lesson does not have opens screen 1; a polite line says so.
  const unknownStep = requested !== null && !steps.some((s) => s.id === requested);

  // A deep link to a real screen, or a reopened lesson that lands past the first screen, focuses that
  // screen's heading; otherwise the page h1 takes focus.
  const [deepLinked] = useState(
    () => (requested !== null && steps.some((s) => s.id === requested)) || index > 0,
  );
  const pending = useRef<{ focus: boolean; announce: boolean }>({
    focus: deepLinked,
    announce: false,
  });
  usePageTitle(lesson.title, { heading: titleRef, focusHeading: !deepLinked });

  const markStepDone = useCallback(
    (id: string) => {
      const prev = doneRef.current;
      if (prev.has(id)) return;
      const nextDone = new Set(prev).add(id);
      doneRef.current = nextDone;
      setDone(nextDone);
      saveLessonProgress({
        lessonId: lesson.id,
        lessonVersion: lesson.version,
        stepId: id,
        stage: lesson.steps.find((s) => s.id === id)?.stage ?? "hook",
        doneStepIds: [...nextDone],
      });
    },
    [lesson],
  );
  // The interaction on this screen reports its first check: stored fire and forget, a failure is
  // dropped (the lesson never stops for storage). An answer is also the unit of its screen (D-34).
  const answerHandlerFor = useCallback(
    (answered: LessonStep) => (report: AnswerReport) => {
      countedScreens.current.add(answered.id);
      // The reveal screen reads this visit's tap back without waiting for storage.
      if (report.itemId && report.tap) visit.set(tapVisitKey(report.itemId), report.tap);
      const stored = recordAnswer({ lesson, step: answered, report })
        .then((result) => {
          if (result.cardCreated) cardsMade.current += 1;
        })
        .catch(() => undefined);
      pendingAnswers.current.push(stored);
    },
    [lesson, visit],
  );
  const isStepDone = useCallback((id: string) => done.has(id), [done]);
  // Mounted `<Visual>`s on the current screen: none (and no interaction) makes it text-only.
  const [visuals, setVisuals] = useState(0);
  const registerVisual = useCallback(() => {
    setVisuals((n) => n + 1);
    return () => setVisuals((n) => n - 1);
  }, []);

  const kind = finished ? "text-only" : screenKind(visuals > 0, step?.interaction?.id);
  const classes = useMemo(() => screenClasses(lesson.template, kind), [lesson.template, kind]);

  const stage = step?.stage;
  const onHeadingMount = useCallback(
    (el: HTMLElement) => {
      const want = pending.current;
      if (!want.focus && !want.announce) return;
      pending.current = { focus: false, announce: false };
      if (want.focus) el.focus({ preventScroll: true });
      if (want.announce && stage) {
        setAnnouncement(screenAnnouncement(stage, index, steps.length, el.textContent ?? ""));
      }
    },
    [stage, index, steps.length],
  );

  const goTo = useCallback(
    (target: number) => {
      const id = steps[target]?.id;
      if (id === undefined) return;
      const nextParams = new URLSearchParams(searchParams);
      nextParams.set("step", id);
      pending.current = { focus: true, announce: true };
      window.scrollTo({ top: 0, behavior: "instant" });
      // flushSync: the router would otherwise render the new screen in a transition, so the URL
      // already names the next step while the old screen (and focus on its button) is still shown.
      setSearchParams(nextParams, { replace: true, flushSync: true });
    },
    [searchParams, setSearchParams, steps],
  );

  const frame = useMemo<LessonFrameValue | null>(
    () =>
      step
        ? {
            lesson,
            meta,
            stepIndex: index,
            step,
            visualTarget,
            legendTarget,
            fallback,
            captions,
            markStepDone,
            isStepDone,
            visit,
            headingId: stepHeadingId(step.id),
            stepClassName: classes.step,
            headingClassName: classes.heading,
            bodyClassName: classes.body,
            onHeadingMount,
            registerVisual,
          }
        : null,
    [
      lesson,
      meta,
      index,
      step,
      visualTarget,
      legendTarget,
      fallback,
      captions,
      markStepDone,
      isStepDone,
      visit,
      classes,
      onHeadingMount,
      registerVisual,
    ],
  );

  // The current screen's citations number its chips and fill its source line (05-09).
  const stepId = step?.id;
  const claimScope = useMemo<ClaimScope>(
    () => metaScope(meta, stepId === undefined ? [] : citationsIn(meta, stepId)),
    [meta, stepId],
  );

  // Every rendered screen is a checkpoint (D-09), including the first screen of a visit. The done set
  // is read from a ref so answering does not write twice; markStepDone writes its own checkpoint.
  useEffect(() => {
    if (stepId === undefined || stage === undefined) return;
    screenStartedAt.current = performance.now();
    saveLessonProgress({
      lessonId: lesson.id,
      lessonVersion: lesson.version,
      stepId,
      stage,
      doneStepIds: [...doneRef.current],
    });
  }, [lesson.id, lesson.version, stepId, stage]);

  // Where a confusion note is saved from (D-22): this screen, its interaction and the focus mode.
  // The scene time is added by the playing scene itself. Gone again when the lesson is left.
  const interactionId = finished ? undefined : step?.interaction?.id;
  useEffect(() => {
    setFeedbackContext({
      route,
      lessonId: lesson.id,
      lessonVersion: lesson.version,
      stepId,
      stage,
      interactionId,
      focus,
    });
  }, [route, lesson.id, lesson.version, stepId, stage, interactionId, focus]);
  useEffect(() => clearLessonContext, []);

  if (!step || !frame) return null;

  const badge = devBadgeFor(lesson.status, {
    dev: import.meta.env.DEV,
    fixture: lesson.fixture,
  });
  // A failed chunk leaves one way forward, "Reload page"; the step nav's own primary would be a second.
  const chunkFailed = peekLessonLoad(load).status === "error";
  const last = isFinishScreen(steps, index, skipQuick);
  // Regulation template: the first rule's date line also sits under the title (05-UI-SPEC).
  const regulationRule =
    lesson.template === "regulation" ? (meta?.ruleSource ?? undefined) : undefined;
  // An interaction that cannot render (unknown id, invalid props) never strands the learner.
  const showCta =
    !step.interaction || done.has(step.id) || interactionProblem(step.interaction) !== null;

  // The resume line shows on the opening screen of the visit and goes with the first screen change
  // (which writes `?step=`). "Start from the beginning" only moves to screen 1: the done set and every
  // stored answer stay.
  const resumeNote = requested === null && !finished ? resolved.note : null;
  // The offer shows on screen 1 only, and a resume note wins the slot (D-22).
  const quickHref =
    quickCheck !== null && index === 0 && !finished && !resumeNote && !skipQuick
      ? `/learn/${lesson.id}?step=${encodeURIComponent(quickCheck)}&skip=quick`
      : null;
  const startParams = new URLSearchParams(searchParams);
  startParams.set("step", steps[0]?.id ?? "");

  // Leaving a screen past the hook counts the day (D-34); a screen the learner answered on was
  // counted by its answer, and a screen revisited in this visit counts once.
  function leaveScreen() {
    if (!step || step.stage === "hook" || countedScreens.current.has(step.id)) return;
    countedScreens.current.add(step.id);
    const ms = performance.now() - screenStartedAt.current;
    void recordStudyUnitNow("lesson-screen", ms, { lessonId: lesson.id, stepId: step.id });
  }

  // Finishing stores `finishedAt` (so a finished lesson reopens at its start, D-10) and waits for
  // the answers still being written, so the complete view names the cards they made at first paint.
  async function finish() {
    if (!step) return;
    leaveScreen();
    await Promise.allSettled(pendingAnswers.current);
    saveLessonProgress({
      lessonId: lesson.id,
      lessonVersion: lesson.version,
      stepId: step.id,
      stage: step.stage,
      doneStepIds: [...doneRef.current],
      finishedAt: now().toISOString(),
    });
    setCardsCreated(cardsMade.current);
    if (shortSession) {
      // A short session ends on its own view, which counts the day (D-37).
      navigate(SESSION_END_HREF, { replace: true });
      return;
    }
    window.scrollTo({ top: 0, behavior: "instant" });
    setFinished(true);
  }

  let stepRegion: ReactNode;
  if (finished) {
    stepRegion = (
      <LessonComplete
        title={lesson.title}
        next={next}
        trackTitle={trackTitle}
        letter={letter}
        chapterHref={chapterHref}
        reviewLine={reviewLineFor(cardsCreated, cardsBefore, allLockInReviewFree(lesson))}
        className={classes.step}
      />
    );
  } else {
    stepRegion = (
      <Suspense
        fallback={<LessonStepRegion state={{ status: "loading" }} className={classes.loading} />}
      >
        <LessonContent load={load} className={classes.loading} onSettled={onChunkSettled} />
      </Suspense>
    );
  }

  return (
    <LessonFrameContext.Provider value={frame}>
      <ClaimScopeContext.Provider value={claimScope}>
        <ShellBar
          minutes={lesson.durationMin}
          timeLabel={timeLeftLabel(lesson.durationMin, steps.length, index)}
          focus={focus}
          onFocusChange={onFocusChange}
          theme={theme}
          onThemeChange={(choice) => {
            setTheme(choice);
            applyDocumentTheme(choice);
          }}
          wordmarkHref="/"
          onWordmarkClick={inAppClick(navigate, "/")}
          className="mx-auto w-full max-w-360 px-4 md:px-6 xl:px-8"
          confusion={<ConfusionButton onSave={saveFeedbackLazy} />}
          skipLink
        />
        <main id="content" tabIndex={-1} className="mx-auto w-full max-w-360 outline-none">
          <p data-screen-announcer aria-live="polite" className="sr-only">
            {announcement}
          </p>
          <div
            data-template={lesson.template}
            data-screen-kind={kind}
            data-focus={focus ? "on" : "off"}
            className={FRAME}
          >
            {/* Focus mode empties the rail but keeps its grid cell at 1440, so the pitch never moves;
                below 1280 px the empty cell would only add a gap, so it goes. */}
            <div
              data-region="rail"
              className={focus ? `${classes.rail} max-xl:hidden` : classes.rail}
            >
              {focus ? null : (
                <div className="xl:sticky xl:top-6">
                  <StepRail
                    current={railStepFor(step.stage)}
                    allComplete={finished}
                    form={{ base: "compact", md: "strip", xl: "vertical" }}
                  />
                </div>
              )}
            </div>
            <div data-region="title" className={`flex flex-col gap-2 ${classes.header}`}>
              <Breadcrumb items={breadcrumb} />
              {unknownStep ? (
                <p role="status" className="text-label text-ink-muted">
                  {`No screen called “${requested}” in this lesson, so it opens at the start.`}
                </p>
              ) : null}
              {shortSession ? (
                <ShortSessionNote onEnough={() => navigate(SESSION_END_HREF, { replace: true })} />
              ) : null}
              {resumeNote ? (
                <ResumeNote
                  kind={resumeNote}
                  railLabel={resolved.railLabel}
                  startHref={`?${startParams.toString()}`}
                  onStart={() => goTo(0)}
                />
              ) : null}
              {quickHref !== null || (skipQuick && !finished) ? (
                <QuickCheckNote
                  href={quickHref}
                  onSkip={quickHref === null ? () => undefined : inAppClick(navigate, quickHref)}
                />
              ) : null}
              <div className="flex flex-col gap-1">
                <h1
                  ref={titleRef}
                  tabIndex={-1}
                  className={`${titleSizeClass(index)} ${DISPLAY} ${HEADING_FOCUS}`}
                >
                  {lesson.title}
                </h1>
                {/* Phase 12 (UI-03): the chapter and the way through the lesson, drawn. */}
                <ScreenMarks
                  trackId={lesson.track}
                  letter={letter}
                  index={index}
                  total={steps.length}
                  finished={finished}
                />
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-label text-ink-muted">{context}</p>
                  {badge ? <Badge kind="neutral">{badge}</Badge> : null}
                </div>
                {regulationRule ? <RuleDateLine cite={regulationRule} /> : null}
                {import.meta.env.DEV && !isBuiltTemplate(lesson.template) ? (
                  <p role="status" className="text-label text-ink-muted">
                    {`Template “${lesson.template}” is not built yet; showing the concept layout.`}
                  </p>
                ) : null}
              </div>
            </div>
            {/* DOM order is the order below 1280 px: step heading and body, then the visual and
                interaction, then legend, source line and nav. From 1280 px the grid places them. */}
            <div data-region="reading" className={classes.reading}>
              {stepRegion}
              <div data-region="visual" className={classes.centre}>
                {/* <Visual> portals in here; the interaction slot comes after it. */}
                <div data-visual-target ref={setVisualTarget} className="contents" />
                {finished || chunkFailed || !step.interaction ? null : (
                  <InteractionSlot
                    key={step.id}
                    interaction={step.interaction}
                    stepId={step.id}
                    headingId={frame.headingId}
                    quiz={lesson.quiz}
                    steps={lesson.steps}
                    forceFallback={fallback}
                    onDone={() => markStepDone(step.id)}
                    onAnswer={answerHandlerFor(step)}
                    visit={visit}
                  />
                )}
              </div>
              <div data-region="tail" className={classes.tail}>
                <div data-region="legend" ref={setLegendTarget} className={classes.legend} />
                <div data-region="source" className={classes.source}>
                  {finished || chunkFailed || focus ? null : (
                    <SourceLine citations={claimScope.citations} />
                  )}
                </div>
                {finished || chunkFailed ? null : (
                  <StepNav
                    index={index}
                    total={steps.length}
                    label={last ? "Finish lesson" : ctaLabel(steps, index)}
                    showCta={showCta}
                    onBack={() => goTo(index - 1)}
                    onNext={() => {
                      if (last) {
                        void finish();
                        return;
                      }
                      leaveScreen();
                      goTo(index + 1);
                    }}
                    className={classes.nav}
                  />
                )}
              </div>
            </div>
          </div>
        </main>
      </ClaimScopeContext.Provider>
    </LessonFrameContext.Provider>
  );
}
