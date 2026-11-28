// `/learn/:lessonId`: the lesson frame (src/content/runtime/LessonFrame.tsx) around the lesson's
// MDX, which loads lazily as its own chunk. The title, rail and nav come from the eager lesson
// list. Loading, error and unknown-id states follow in 05-07.
import type { MDXContent } from "mdx/types";
import { useParams } from "react-router";
import { findLesson, type LessonEntry, loaders, trackById } from "../../content/lessons.ts";
import { LessonFrame } from "../../content/runtime/LessonFrame.tsx";

const mdxCache = new Map<string, Promise<{ default: MDXContent }>>();

/** One promise per lesson id, so a re-render never starts a second fetch. */
function loadLessonMdx(id: string): Promise<{ default: MDXContent }> {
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

export default function LessonPage() {
  const { lessonId = "" } = useParams();
  const lesson = findLesson(lessonId);

  if (!lesson) {
    return (
      <main id="content" className="p-8">
        <h1 className="text-display">{`No lesson called “${lessonId}”`}</h1>
        <p className="mt-4 text-body">
          This build has no lesson with that id. It may still be a draft, or the link has a typo.
        </p>
      </main>
    );
  }

  const { trackTitle, letter } = lessonPlace(lesson);
  return (
    <LessonFrame
      // A new lesson id starts a fresh frame: step state, done steps and the complete view reset.
      key={lesson.id}
      lesson={lesson}
      load={loadLessonMdx(lesson.id)}
      context={`${trackTitle}, part ${letter}`}
    />
  );
}
