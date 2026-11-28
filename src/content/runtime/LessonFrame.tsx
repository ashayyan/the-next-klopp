// The lesson frame (DESIGN.md section 6, 05-UI-SPEC "Lesson runtime /learn/:lessonId"): top bar,
// step rail, breadcrumb and title, the step region (the MDX `<Step>` of the current screen only),
// the visual region `<Visual>` portals into, the source region and the step nav. The current screen
// comes from `?step=`; moving on rewrites it with `replace`, so browser Back leaves the lesson and
// the in-app Back moves one screen. A screen change is instant: the window scrolls to the top,
// focus moves to the new step heading and one polite region announces the screen.
import { MDXProvider } from "@mdx-js/react";
import type { MDXContent } from "mdx/types";
import { type ReactNode, Suspense, use, useCallback, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { ShellBar } from "../../ui/lesson/ShellBar.tsx";
import { StepRail } from "../../ui/lesson/StepRail.tsx";
import { Breadcrumb, type BreadcrumbItem, inAppClick } from "../../ui/shell/Breadcrumb.tsx";
import { usePageTitle } from "../../ui/shell/usePageTitle.ts";
import { applyDocumentTheme, readStoredTheme, type ThemeChoice } from "../../ui/theme.ts";
import type { LessonEntry, LessonStepSpec } from "../lessons.ts";
import { lessonComponents } from "../mdx/components.tsx";
import { LessonFrameContext, type LessonFrameValue, stepHeadingId } from "./context.ts";
import { LessonComplete } from "./LessonComplete.tsx";
import { FRAME, screenClasses, screenKind } from "./layout.ts";
import { StepNav } from "./StepNav.tsx";
import { ctaLabel, railStepFor, screenAnnouncement } from "./stages.ts";

/** The screen to show: the `?step=` id when the lesson has it, otherwise the first screen. */
export function resolveStepIndex(
  steps: readonly Pick<LessonStepSpec, "id">[],
  requested: string | null,
): number {
  if (requested === null) return 0;
  return Math.max(
    0,
    steps.findIndex((s) => s.id === requested),
  );
}

const DISPLAY = "font-display [font-stretch:var(--font-display-stretch)]";
// Headings take focus only from script (tabIndex -1) and are not controls, so they draw no ring.
const HEADING_FOCUS = "focus:outline-none";

function LessonContent({ load }: { load: Promise<{ default: MDXContent }> }) {
  const { default: Content } = use(load);
  return <Content />;
}

export interface LessonFrameProps {
  lesson: LessonEntry;
  /** The lesson's MDX module (one promise per lesson id, cached by the caller). */
  load: Promise<{ default: MDXContent }>;
  /** Context line under the title, "{Track title}, part {letter}". */
  context: string;
  breadcrumb: BreadcrumbItem[];
  /** For the complete view. */
  trackTitle: string;
  letter: string;
  chapterHref: string;
  next: { id: string; title: string } | null;
}

export function LessonFrame({
  lesson,
  load,
  context,
  breadcrumb,
  trackTitle,
  letter,
  chapterHref,
  next,
}: LessonFrameProps) {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [visualTarget, setVisualTarget] = useState<HTMLElement | null>(null);
  const [done, setDone] = useState<ReadonlySet<string>>(() => new Set());
  const [finished, setFinished] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const [theme, setTheme] = useState<ThemeChoice>(() => readStoredTheme());
  const titleRef = useRef<HTMLHeadingElement>(null);

  const steps = lesson.steps;
  const requested = searchParams.get("step");
  const index = resolveStepIndex(steps, requested);
  const step = steps[index] ?? steps[0];
  const fallback = searchParams.get("fallback") === "1";

  // A deep link to a real screen focuses that screen's heading; otherwise the page h1 takes focus.
  const [deepLinked] = useState(() => requested !== null && steps.some((s) => s.id === requested));
  const pending = useRef<{ focus: boolean; announce: boolean }>({
    focus: deepLinked,
    announce: false,
  });
  usePageTitle(lesson.title, { heading: titleRef, focusHeading: !deepLinked });

  const markStepDone = useCallback((id: string) => {
    setDone((prev) => (prev.has(id) ? prev : new Set(prev).add(id)));
  }, []);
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
      setSearchParams(nextParams, { replace: true });
    },
    [searchParams, setSearchParams, steps],
  );

  const frame = useMemo<LessonFrameValue | null>(
    () =>
      step
        ? {
            lesson,
            stepIndex: index,
            step,
            visualTarget,
            fallback,
            markStepDone,
            isStepDone,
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
      index,
      step,
      visualTarget,
      fallback,
      markStepDone,
      isStepDone,
      classes,
      onHeadingMount,
      registerVisual,
    ],
  );

  if (!step || !frame) return null;

  const last = index === steps.length - 1;
  const showCta = !step.interaction || done.has(step.id);

  function finish() {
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
        className={classes.step}
      />
    );
  } else {
    stepRegion = (
      <Suspense
        fallback={
          <p role="status" className={`text-body ${classes.loading}`}>
            Loading the lesson…
          </p>
        }
      >
        <MDXProvider components={lessonComponents}>
          <LessonContent load={load} />
        </MDXProvider>
      </Suspense>
    );
  }

  return (
    <LessonFrameContext.Provider value={frame}>
      <ShellBar
        minutes={lesson.durationMin}
        theme={theme}
        onThemeChange={(choice) => {
          setTheme(choice);
          applyDocumentTheme(choice);
        }}
        wordmarkHref="/"
        onWordmarkClick={inAppClick(navigate, "/")}
        className="mx-auto w-full max-w-360 px-4 md:px-6 xl:px-8"
        wordmarkClassName={DISPLAY}
      />
      <main id="content" className="mx-auto w-full max-w-360">
        <p data-screen-announcer aria-live="polite" className="sr-only">
          {announcement}
        </p>
        <div data-template={lesson.template} data-screen-kind={kind} className={FRAME}>
          <div data-region="rail" className={classes.rail}>
            <div className="xl:sticky xl:top-6">
              <StepRail
                current={railStepFor(step.stage)}
                allComplete={finished}
                form={{ base: "compact", md: "strip", xl: "vertical" }}
              />
            </div>
          </div>
          <div data-region="title" className={`flex flex-col gap-2 ${classes.header}`}>
            <Breadcrumb items={breadcrumb} />
            <div className="flex flex-col gap-1">
              <h1
                ref={titleRef}
                tabIndex={-1}
                className={`text-display ${DISPLAY} ${HEADING_FOCUS}`}
              >
                {lesson.title}
              </h1>
              <p className="text-label text-ink-muted">{context}</p>
            </div>
          </div>
          <div data-region="visual" ref={setVisualTarget} className={classes.centre} />
          <div data-region="reading" className={classes.reading}>
            {stepRegion}
            <div data-region="source" className={classes.source} />
            {finished ? null : (
              <StepNav
                index={index}
                total={steps.length}
                label={ctaLabel(steps, index)}
                showCta={showCta}
                onBack={() => goTo(index - 1)}
                onNext={() => (last ? finish() : goTo(index + 1))}
                className={classes.nav}
              />
            )}
          </div>
        </div>
      </main>
    </LessonFrameContext.Provider>
  );
}
