// `/learn/:lessonId`: the lesson frame (src/content/runtime/LessonFrame.tsx) around the lesson's
// MDX, which loads lazily as its own chunk. The title, rail, breadcrumb and nav come from the eager
// lesson list. While the chunk loads and if it fails, the frame shows the 05-UI-SPEC lines; an
// unknown lesson id shows the not-found layout below.
import { useRef } from "react";
import { useParams } from "react-router";
import {
  findLesson,
  type LessonEntry,
  lessons,
  loaders,
  order,
  trackById,
} from "../../content/lessons.ts";
import { nextInStudyOrder } from "../../content/order.ts";
import { LessonFrame } from "../../content/runtime/LessonFrame.tsx";
import type { LessonModule } from "../../content/runtime/load.ts";
import type { BreadcrumbItem } from "../../ui/shell/Breadcrumb.tsx";
import { StatusPanel } from "../../ui/shell/StatusPanel.tsx";
import { usePageTitle } from "../../ui/shell/usePageTitle.ts";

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

/** The not-found layout for a lesson id this build does not have (React escapes the id as text). */
function UnknownLesson({ id }: { id: string }) {
  const heading = useRef<HTMLHeadingElement>(null);
  usePageTitle("Page not found", { heading });
  return (
    <main id="content" className="mx-auto w-full max-w-360 px-4 py-8 md:px-6 xl:px-8 xl:py-12">
      <StatusPanel
        headingLevel={1}
        headingRef={heading}
        heading={`No lesson called “${id}”`}
        body="This build has no lesson with that id. It may still be a draft, or the link has a typo."
        primary={{ label: "Browse the tracks", to: "/tracks" }}
      />
    </main>
  );
}

export default function LessonPage() {
  const { lessonId = "" } = useParams();
  const lesson = findLesson(lessonId);

  if (!lesson) return <UnknownLesson id={lessonId} />;

  const { trackTitle, letter } = lessonPlace(lesson);
  const next = nextInStudyOrder(lesson.id, order, lessons);
  return (
    <LessonFrame
      // A new lesson id starts a fresh frame: step state, done steps and the complete view reset.
      key={lesson.id}
      lesson={lesson}
      load={loadLessonMdx(lesson.id)}
      context={`${trackTitle}, part ${letter}`}
      breadcrumb={lessonBreadcrumb(lesson, trackTitle, letter)}
      trackTitle={trackTitle}
      letter={letter}
      chapterHref={`/tracks/${lesson.track}/${lesson.chapter}`}
      next={next ? { id: next.id, title: next.title } : null}
    />
  );
}
