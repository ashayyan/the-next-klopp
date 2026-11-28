// The lesson frame (DESIGN.md section 6, 05-UI-SPEC "Lesson runtime /learn/:lessonId"): top bar,
// step rail, title, the step region (the MDX `<Step>` of the current screen only), the visual
// region `<Visual>` portals into, the source region and the step nav. The current screen comes
// from `?step=`; moving on rewrites it with `replace`, so browser Back leaves the lesson.
import { MDXProvider } from "@mdx-js/react";
import type { MDXContent } from "mdx/types";
import { type ReactNode, Suspense, use, useCallback, useMemo, useState } from "react";
import { useSearchParams } from "react-router";
import { StepRail } from "../../ui/lesson/StepRail.tsx";
import type { LessonEntry, LessonStepSpec } from "../lessons.ts";
import { lessonComponents } from "../mdx/components.tsx";
import { LessonFrameContext, type LessonFrameValue, stepHeadingId } from "./context.ts";
import { StepNav } from "./StepNav.tsx";
import { ctaLabel, railStepFor } from "./stages.ts";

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
}

export function LessonFrame({ lesson, load, context }: LessonFrameProps) {
  const [searchParams, setSearchParams] = useSearchParams();
  const [visualTarget, setVisualTarget] = useState<HTMLElement | null>(null);
  const [done, setDone] = useState<ReadonlySet<string>>(() => new Set());
  const [finished, setFinished] = useState(false);

  const steps = lesson.steps;
  const index = resolveStepIndex(steps, searchParams.get("step"));
  const step = steps[index] ?? steps[0];
  const fallback = searchParams.get("fallback") === "1";

  const markStepDone = useCallback((id: string) => {
    setDone((prev) => (prev.has(id) ? prev : new Set(prev).add(id)));
  }, []);
  const isStepDone = useCallback((id: string) => done.has(id), [done]);
  const onHeadingMount = useCallback(() => {}, []);
  const registerVisual = useCallback(() => () => {}, []);

  const goTo = useCallback(
    (target: number) => {
      const id = steps[target]?.id;
      if (id === undefined) return;
      const next = new URLSearchParams(searchParams);
      next.set("step", id);
      setSearchParams(next, { replace: true });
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
            stepClassName: "flex flex-col gap-2",
            headingClassName: "",
            bodyClassName: "",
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
      onHeadingMount,
      registerVisual,
    ],
  );

  if (!step || !frame) return null;

  const last = index === steps.length - 1;
  const showCta = !step.interaction || done.has(step.id);
  let stepRegion: ReactNode;
  if (finished) {
    stepRegion = (
      <section data-lesson-complete>
        <h2 className={`text-heading ${DISPLAY}`}>Lesson finished</h2>
        <p className="mt-2 text-body">{`You finished “${lesson.title}”.`}</p>
      </section>
    );
  } else {
    stepRegion = (
      <Suspense
        fallback={
          <p role="status" className="text-body">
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
      <main id="content" className="mx-auto w-full max-w-360">
        <div className="flex flex-col gap-4 px-4 pt-4 pb-16 md:gap-6 md:px-6 md:pt-6 xl:grid xl:grid-cols-12 xl:gap-8 xl:px-8 xl:pt-12">
          <div data-region="rail" className="xl:col-span-2 xl:row-span-2">
            <div className="xl:sticky xl:top-6">
              <StepRail
                current={railStepFor(step.stage)}
                form={{ base: "compact", md: "strip", xl: "vertical" }}
              />
            </div>
          </div>
          <div data-region="title" className="flex flex-col gap-1 xl:col-span-10">
            <h1 className={`text-display ${DISPLAY}`}>{lesson.title}</h1>
            <p className="text-label text-ink-muted">{context}</p>
          </div>
          <div data-region="visual" ref={setVisualTarget} className="empty:hidden xl:col-span-6" />
          <div className="flex flex-col gap-6 xl:col-span-4">
            {stepRegion}
            <div data-region="source" className="empty:hidden" />
            {finished ? null : (
              <StepNav
                index={index}
                total={steps.length}
                label={ctaLabel(steps, index)}
                showCta={showCta}
                onBack={() => goTo(index - 1)}
                onNext={() => (last ? setFinished(true) : goTo(index + 1))}
                className="xl:mt-auto"
              />
            )}
          </div>
        </div>
      </main>
    </LessonFrameContext.Provider>
  );
}
