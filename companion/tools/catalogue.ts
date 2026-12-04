// The lessons Libero may name or open (BUD-03, CONTEXT D-02): the shipped, non-fixture lessons of
// content/lesson-manifest.json, the same set the grounding index holds. Titles and step headings in
// every tool reply come from here, never from the page, so a reply can only name a real lesson.
import { readFileSync } from "node:fs";
import { join } from "node:path";

export interface CatalogueLesson {
  id: string;
  title: string;
  /** Track id, e.g. "t01-the-game". */
  track: string;
  chapter: string;
  steps: { id: string; heading: string }[];
}

export interface Catalogue {
  lessons: CatalogueLesson[];
  byId: Map<string, CatalogueLesson>;
}

interface ManifestLesson {
  id: string;
  title: string;
  status: string;
  fixture: boolean;
  track: string;
  chapter: string;
  steps: { id: string; heading?: string | null }[];
}

const KEBAB = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** Build a catalogue from lesson entries (tests pass their own). */
export function catalogueOf(lessons: CatalogueLesson[]): Catalogue {
  const clean = lessons.filter((l) => KEBAB.test(l.id));
  return { lessons: clean, byId: new Map(clean.map((l) => [l.id, l])) };
}

/** Read the shipped lessons from the repo at `root`. */
export function loadCatalogue(root: string): Catalogue {
  const manifest = JSON.parse(
    readFileSync(join(root, "content", "lesson-manifest.json"), "utf8"),
  ) as { lessons: ManifestLesson[] };
  return catalogueOf(
    manifest.lessons
      .filter((l) => !l.fixture && l.status === "shipped")
      .map((l) => ({
        id: l.id,
        title: l.title,
        track: l.track,
        chapter: l.chapter,
        steps: l.steps.map((s) => ({ id: s.id, heading: s.heading?.trim() || s.id })),
      })),
  );
}

/** "t01-the-game" gives "Track 1"; anything else gives null. */
export function trackLabel(track: string): string | null {
  const match = /^t(\d{2})-/.exec(track);
  return match ? `Track ${Number(match[1])}` : null;
}

/** The step heading of a lesson step, or null when the catalogue does not have it. */
export function stepHeading(catalogue: Catalogue, lessonId: string, stepId: string): string | null {
  return catalogue.byId.get(lessonId)?.steps.find((s) => s.id === stepId)?.heading ?? null;
}
