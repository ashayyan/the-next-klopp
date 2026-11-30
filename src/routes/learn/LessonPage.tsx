// `/learn/:lessonId`: the lesson frame (src/content/runtime/LessonFrame.tsx) around the lesson's
// MDX, which loads lazily as its own chunk. The lesson's full spec (steps and quiz) is its own small
// chunk too, read by the route loader before the first render, so the route never carries the other
// lessons' specs (07-19 gap closure: the lesson route budget). So is the lesson's meta (its step
// headings and the sources of each screen, 08-01): the shell holds only an index of the lessons. While the chunk loads and if it fails, the frame shows the 05-UI-SPEC lines; an
// unknown lesson id shows the not-found layout below.
import {
  type LoaderFunctionArgs,
  type ShouldRevalidateFunctionArgs,
  useLoaderData,
  useParams,
} from "react-router";
import { type LessonMeta, loadLessonMeta, loadLessonMetas } from "../../content/lessonMeta.ts";
import {
  findLesson,
  type LessonEntry,
  lessons,
  loaders,
  loadLesson,
  order,
  trackById,
} from "../../content/lessons.ts";
import { nextInStudyOrder } from "../../content/order.ts";
import { LessonFrame } from "../../content/runtime/LessonFrame.tsx";
import type { LessonModule } from "../../content/runtime/load.ts";
import { getSavedLesson, type LessonProgressRow } from "../../progress/lessonProgress.ts";
import { getSetting } from "../../progress/settings.ts";
import { getProgressStore } from "../../progress/store.ts";
import type { BreadcrumbItem } from "../../ui/shell/Breadcrumb.tsx";
import { NotFoundLayout } from "../tracks/layout.tsx";

const mdxCache = new Map<string, Promise<LessonModule>>();

/** One promise per lesson id, so a re-render never starts a second fetch. */
function loadLessonMdx(id: string): Promise<LessonModule> {
  let pending = mdxCache.get(id);
  if (!pending) {
    const loader = loaders[id];
    pending = loader ? loader() : Promise.reject(new Error(`No MDX loader for lesson ${id}`));
    mdxCache.set(id, pending);
  }
  return pending;
}

/** The track title and part letter of a lesson, for the context line and the breadcrumb. */
export function lessonPlace(lesson: Pick<LessonEntry, "track" | "chapter">): {
  trackTitle: string;
  letter: string;
} {
  const track = trackById(lesson.track);
  const part = track?.parts.find((p) => p.chapter === lesson.chapter);
  return {
    trackTitle: track?.title ?? lesson.track,
    letter: part?.letter ?? lesson.chapter.replace(/^part-/, "").toUpperCase(),
  };
}

/** "Tracks" / "{Track title}" / "Part {letter}"; a fixture lesson shows "Home" / "Test fixture". */
export function lessonBreadcrumb(
  lesson: Pick<LessonEntry, "track" | "fixture">,
  trackTitle: string,
  letter: string,
): BreadcrumbItem[] {
  if (lesson.fixture) return [{ label: "Home", href: "/" }, { label: "Test fixture" }];
  return [
    { label: "Tracks", href: "/tracks" },
    { label: trackTitle, href: `/tracks/${lesson.track}` },
    { label: `Part ${letter}` },
  ];
}

/**
 * The not-found layout for a lesson id this build does not have (React escapes the id as text):
 * the browse routes' layout, with the app bar and its skip link (IN-09).
 */
function UnknownLesson({ id }: { id: string }) {
  return (
    <NotFoundLayout
      pageTitle="Page not found"
      heading={`No lesson called “${id}”`}
      body="This build has no lesson with that id. It may still be a draft, or the link has a typo."
      primary={{ label: "Browse the tracks", to: "/tracks" }}
    />
  );
}

/**
 * The route loader: reads where the learner left this lesson, whether Focus mode is on and whether
 * Captions are on before the first render, so the frame opens on the saved screen in the right mode with no flash
 * (06-RESEARCH Pitfall 5). It never rejects: a failed read is "no saved screen" and "focus off".
 */
export async function loader({ params }: LoaderFunctionArgs): Promise<{
  lesson: LessonEntry | null;
  meta: LessonMeta | null;
  saved: LessonProgressRow | null;
  focus: boolean;
  captions: boolean;
  cardsBefore: number;
  quickCheck: string | null;
}> {
  const lessonId = params.lessonId ?? "";
  // A lesson this build does not have has no spec loader (the not-found layout); a spec chunk that
  // fails to load rejects, and the router's error boundary handles it like a failed route chunk.
  const [lesson, meta, saved, focus, captions, cardsBefore] = await Promise.all([
    loadLesson(lessonId),
    loadLessonMeta(lessonId),
    getSavedLesson(lessonId),
    getSetting("focus"),
    getSetting("captions"),
    countLessonCards(lessonId),
  ]);
  const [quickCheck] = await Promise.all([
    saved || !lesson ? null : quickCheckFor(lessonId),
    // A screen that shows another lesson's step (the loop lesson's stage cards) names it on first paint.
    lesson ? loadLessonMetas(linkedLessonIds(lesson)) : undefined,
  ]);
  return { lesson: lesson ?? null, meta, saved, focus, captions, cardsBefore, quickCheck };
}

/** The other lessons a lesson's interactions point at through a `source` lesson id (loop-steps). */
export function linkedLessonIds(lesson: Pick<LessonEntry, "id" | "steps">): string[] {
  const ids = lesson.steps.flatMap((step) => {
    const source = step.interaction?.props.source;
    return typeof source === "string" && source !== lesson.id ? [source] : [];
  });
  return [...new Set(ids)];
}

/**
 * The lock-in screen to offer "Skip to the quick check" at (D-22), for a lesson with no saved
 * progress. The placement code loads only when the learner has placement answers or overrides, so
 * the common lesson visit reads one settings row and nothing more. Never throws.
 */
async function quickCheckFor(lessonId: string): Promise<string | null> {
  const lesson = findLesson(lessonId);
  if (!lesson) return null;
  try {
    const store = await getProgressStore();
    const value = (await store.settings.get("placement"))?.value as
      | { latest?: object; overrides?: object }
      | undefined;
    const any = (o?: object) => o !== undefined && o !== null && Object.keys(o).length > 0;
    if (!any(value?.latest) && !any(value?.overrides)) return null;
    return (await import("../../placement/offer.ts")).quickCheckStepFor(lesson);
  } catch {
    return null;
  }
}

/** How many review cards a lesson already has, so the complete view can say so (D-27). Never throws. */
async function countLessonCards(lessonId: string): Promise<number> {
  try {
    const store = await getProgressStore();
    return (await store.cards.toArray()).filter((card) => card.lessonId === lessonId).length;
  } catch {
    return 0;
  }
}

/**
 * Moving between screens only changes `?step=`; re-reading the saved row on each move would add a
 * storage read to every screen change, so the loader runs again only for another lesson.
 */
export function shouldRevalidate({
  currentParams,
  nextParams,
}: ShouldRevalidateFunctionArgs): boolean {
  return currentParams.lessonId !== nextParams.lessonId;
}

function KnownLesson({ lesson }: { lesson: LessonEntry }) {
  const { meta, saved, focus, captions, cardsBefore, quickCheck } = useLoaderData() as Awaited<
    ReturnType<typeof loader>
  >;
  const { trackTitle, letter } = lessonPlace(lesson);
  const next = nextInStudyOrder(lesson.id, order, lessons);
  return (
    <LessonFrame
      // A new lesson id starts a fresh frame: step state, done steps and the complete view reset.
      key={lesson.id}
      lesson={lesson}
      load={loadLessonMdx(lesson.id)}
      saved={saved}
      focus={focus}
      captions={captions}
      cardsBefore={cardsBefore}
      quickCheck={quickCheck}
      meta={meta}
      context={`${trackTitle}, part ${letter}`}
      breadcrumb={lessonBreadcrumb(lesson, trackTitle, letter)}
      trackTitle={trackTitle}
      letter={letter}
      chapterHref={`/tracks/${lesson.track}/${lesson.chapter}`}
      next={next ? { id: next.id, title: next.title } : null}
    />
  );
}

/** A lesson the eager list has: its full spec came with the route loader. */
function LoadedLesson({ id }: { id: string }) {
  const { lesson } = useLoaderData() as Awaited<ReturnType<typeof loader>>;
  if (!lesson || lesson.id !== id) return <UnknownLesson id={id} />;
  return <KnownLesson lesson={lesson} />;
}

export default function LessonPage() {
  const { lessonId = "" } = useParams();
  if (!findLesson(lessonId)) return <UnknownLesson id={lessonId} />;
  return <LoadedLesson id={lessonId} />;
}
