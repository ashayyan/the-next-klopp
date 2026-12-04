// The companion's corpus (ADR 0031, CONTEXT D-01): only what the app teaches. One chunk per lesson
// step of a shipped, non-fixture lesson (`L:<lessonId>#<stepId>`), one per glossary term (`G:<id>`),
// one per shipped Watch Gym mission (`W:<id>`) and one per active registry source (`S:<id>`, title
// and publisher only). Drafts and fixtures never enter. A chunk whose text hits the injection deny
// list is quarantined (reported, never indexed). Read from the repo at service start.
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { type ContestedSide, mdxSteps } from "./mdx-text.ts";
import { denyHit, stripInvisible } from "./scan.ts";

export type ChunkKind = "lesson" | "glossary" | "mission" | "source";

export interface Chunk {
  id: string;
  kind: ChunkKind;
  /** Short label for the citation chip. */
  label: string;
  /** Where the chip goes: an in-app route, an https source URL, or null. */
  href: string | null;
  /** Context line shown to the model above the text (lesson and step heading). */
  title: string;
  text: string;
  sources: string[];
  contested: ContestedSide[] | null;
  /** The track a lesson or mission belongs to (e.g. "t01-the-game"). */
  track: string | null;
}

export interface Atom {
  id: string;
  track: number;
  title: string;
  trackTitle: string;
  chapterTitle: string;
  concepts: string[];
  lessons: string[];
}

export interface Corpus {
  chunks: Chunk[];
  atoms: Atom[];
  /** Chunk ids refused by the deny list, with the pattern that hit. */
  quarantined: { id: string; pattern: string }[];
  /** sha256 over every chunk: the index is rebuilt when it changes. */
  hash: string;
}

export interface CorpusOptions {
  /** Index lessons with status "shippable" too (never fixtures). Off by default. */
  includeShippable?: boolean;
  /** Extra chunks (the eval's planted fixture lesson); never used by the service. */
  extra?: Chunk[];
}

interface ManifestLesson {
  id: string;
  title: string;
  status: string;
  fixture: boolean;
  dir: string;
  route: string;
  track: string;
  steps: { id: string; stage: string; heading: string }[];
}

interface Interaction {
  id: string;
  props: Record<string, unknown>;
}

interface LessonJson {
  id: string;
  title: string;
  concepts: string[];
  steps: { id: string; stage: string; interaction?: Interaction }[];
  quiz: QuizItem[];
}

interface QuizItem {
  id: string;
  question?: string;
  options?: { id: string; label: string }[];
  answer?: unknown;
  explanation?: string;
}

function readJson<T>(file: string): T {
  return JSON.parse(readFileSync(file, "utf8")) as T;
}

const str = (v: unknown): string => (typeof v === "string" ? v : "");

/** The words a step's interaction teaches: prompts, reveal text, the correct option, phase text. */
export function interactionText(interaction: Interaction | undefined, quiz: QuizItem[]): string {
  if (!interaction) return "";
  const p = interaction.props;
  const parts: string[] = [];
  const itemId = str(p.itemId);
  if (itemId !== "") {
    const item = quiz.find((q) => q.id === itemId);
    if (item) parts.push(...quizText(item));
  }
  parts.push(str(p.prompt), str(p.question));
  // Only the correct option: wrong options are distractors, not facts.
  if (Array.isArray(p.options) && typeof p.answer === "string") {
    const right = (p.options as { id: string; label: string }[]).find((o) => o.id === p.answer);
    if (right) parts.push(`Answer: ${right.label}.`);
  }
  parts.push(str(p.revealText));
  if (Array.isArray(p.items) && Array.isArray(p.correctOrder)) {
    const items = p.items as { id: string; label: string }[];
    const order = (p.correctOrder as string[])
      .map((id) => items.find((i) => i.id === id)?.label ?? "")
      .filter((l) => l !== "");
    if (order.length > 0) parts.push(`In order: ${order.join(", then ")}.`);
  }
  for (const key of ["phases", "stages"]) {
    const list = p[key];
    if (Array.isArray(list)) {
      for (const entry of list as Record<string, unknown>[]) {
        parts.push(str(entry.name), str(entry.text), str(entry.line));
      }
    }
  }
  return parts
    .map((s) => s.trim())
    .filter((s) => s !== "")
    .join(" ");
}

function quizText(item: QuizItem): string[] {
  const parts = [str(item.question)];
  if (Array.isArray(item.options) && typeof item.answer === "string") {
    const right = item.options.find((o) => o.id === item.answer);
    if (right) parts.push(`Answer: ${right.label}.`);
  }
  parts.push(str(item.explanation));
  return parts;
}

function lessonChunks(root: string, includeShippable: boolean): Chunk[] {
  const manifest = readJson<{ lessons: ManifestLesson[] }>(
    join(root, "content", "lesson-manifest.json"),
  );
  const chunks: Chunk[] = [];
  for (const lesson of manifest.lessons) {
    if (lesson.fixture) continue;
    if (lesson.status !== "shipped" && !(includeShippable && lesson.status === "shippable")) {
      continue;
    }
    const dir = join(root, lesson.dir);
    const spec = readJson<LessonJson>(join(dir, "lesson.json"));
    const steps = mdxSteps(readFileSync(join(dir, "lesson.mdx"), "utf8"));
    for (const step of spec.steps) {
      const mdx = steps.find((s) => s.id === step.id);
      const heading =
        mdx?.heading || lesson.steps.find((s) => s.id === step.id)?.heading || step.id;
      const text = [mdx?.text ?? "", interactionText(step.interaction, spec.quiz)]
        .filter((t) => t !== "")
        .join(" ");
      if (text.trim() === "") continue;
      chunks.push({
        id: `L:${lesson.id}#${step.id}`,
        kind: "lesson",
        label: `${lesson.title} · ${heading}`,
        href: `/learn/${lesson.id}?step=${encodeURIComponent(step.id)}`,
        title: `Lesson "${lesson.title}", step "${heading}"`,
        text,
        sources: mdx?.sources ?? [],
        contested: mdx?.contested ?? null,
        track: lesson.track,
      });
    }
  }
  return chunks;
}

interface GlossaryEntry {
  id: string;
  term: string;
  definition: string;
  sources?: string[];
  concept?: string;
}

function glossaryChunks(root: string, conceptLesson: Map<string, string>): Chunk[] {
  const glossary = readJson<{ entries: GlossaryEntry[] }>(join(root, "content", "glossary.json"));
  return glossary.entries.map((entry) => {
    const lesson = entry.concept ? conceptLesson.get(entry.concept) : undefined;
    return {
      id: `G:${entry.id}`,
      kind: "glossary" as const,
      label: `Glossary · ${entry.term}`,
      href: lesson ? `/learn/${lesson}` : null,
      title: `Glossary term "${entry.term}"`,
      text: `${entry.term}: ${entry.definition}`,
      sources: entry.sources ?? [],
      contested: null,
      track: null,
    };
  });
}

interface Mission {
  id: string;
  status: string;
  title: string;
  league?: string;
  mission?: string[];
  questions?: { prompt?: string; revealText?: string; sources?: string[] }[];
}

function missionChunks(root: string): Chunk[] {
  const base = join(root, "content", "watch-gym");
  if (!existsSync(base)) return [];
  const chunks: Chunk[] = [];
  for (const level of readdirSync(base).sort()) {
    const levelDir = join(base, level);
    for (const id of readdirSync(levelDir).sort()) {
      const file = join(levelDir, id, "mission.json");
      if (!existsSync(file)) continue;
      const mission = readJson<Mission>(file);
      if (mission.status !== "shipped") continue;
      const questions = mission.questions ?? [];
      const text = [
        ...(mission.mission ?? []),
        ...questions.flatMap((q) => [str(q.prompt), str(q.revealText)]),
      ]
        .filter((t) => t !== "")
        .join(" ");
      chunks.push({
        id: `W:${mission.id}`,
        kind: "mission",
        label: `Watch Gym · ${mission.title}`,
        href: `/watch-gym/${mission.id}`,
        title: `Watch Gym mission "${mission.title}" (${mission.league ?? "Premier League"} clip)`,
        text,
        sources: [...new Set(questions.flatMap((q) => q.sources ?? []))],
        contested: null,
        track: "t04-watch-gym",
      });
    }
  }
  return chunks;
}

interface Source {
  id: string;
  title: string;
  url: string;
  publisher: string;
  status?: string;
}

function sourceChunks(root: string): Chunk[] {
  const registry = readJson<Source[]>(join(root, "research", "SOURCE_REGISTRY.json"));
  return registry
    .filter((s) => (s.status ?? "active") === "active")
    .map((s) => ({
      id: `S:${s.id}`,
      kind: "source" as const,
      label: `Source · ${s.publisher}`,
      href: /^https:\/\//.test(s.url) ? s.url : null,
      title: `Source in the course's registry`,
      text: `${s.title}. Publisher: ${s.publisher}.`,
      sources: [s.id],
      contested: null,
      track: null,
    }));
}

interface AtomJson {
  id: string;
  track: number;
  title: string;
  trackTitle: string;
  chapterTitle: string;
  concepts?: string[];
  deliverables?: { lessons?: string[] };
}

export function loadAtoms(root: string): Atom[] {
  const file = readJson<{ atoms: AtomJson[] }>(join(root, "docs", "coverage", "atoms.json"));
  return file.atoms.map((a) => ({
    id: a.id,
    track: a.track,
    title: a.title,
    trackTitle: a.trackTitle,
    chapterTitle: a.chapterTitle,
    concepts: a.concepts ?? [],
    lessons: a.deliverables?.lessons ?? [],
  }));
}

/** Shipped lesson ids, keyed by every concept they teach (for glossary chips). */
function conceptLessons(chunks: Chunk[], root: string): Map<string, string> {
  const map = new Map<string, string>();
  const lessons = new Set(chunks.filter((c) => c.kind === "lesson").map((c) => lessonOf(c.id)));
  const manifest = readJson<{ lessons: ManifestLesson[] }>(
    join(root, "content", "lesson-manifest.json"),
  );
  for (const lesson of manifest.lessons) {
    if (!lessons.has(lesson.id)) continue;
    const spec = readJson<LessonJson>(join(root, lesson.dir, "lesson.json"));
    for (const concept of spec.concepts) if (!map.has(concept)) map.set(concept, lesson.id);
  }
  return map;
}

/** `L:referee-team#see-var` gives `referee-team`. */
export function lessonOf(id: string): string {
  return id.slice(2).split("#")[0] ?? "";
}

export function chunkHash(chunk: Pick<Chunk, "title" | "text">): string {
  return createHash("sha256").update(`${chunk.title}\n${chunk.text}`).digest("hex").slice(0, 32);
}

export function buildCorpus(root: string, options: CorpusOptions = {}): Corpus {
  const lessons = lessonChunks(root, options.includeShippable === true);
  const all = [
    ...lessons,
    ...missionChunks(root),
    ...glossaryChunks(root, conceptLessons(lessons, root)),
    ...sourceChunks(root),
    ...(options.extra ?? []),
  ];
  const chunks: Chunk[] = [];
  const quarantined: Corpus["quarantined"] = [];
  for (const chunk of all) {
    const clean = {
      ...chunk,
      text: stripInvisible(chunk.text),
      title: stripInvisible(chunk.title),
      // The contested claims are appended to answers verbatim, so they are cleaned too (IN-05).
      contested:
        chunk.contested?.map((side) => ({ ...side, claim: stripInvisible(side.claim) })) ?? null,
    };
    const hit = denyHit(`${clean.title} ${clean.text}`);
    if (hit !== null) quarantined.push({ id: chunk.id, pattern: hit });
    else chunks.push(clean);
  }
  const hash = createHash("sha256");
  for (const chunk of chunks) hash.update(`${chunk.id}\u0000${chunkHash(chunk)}\u0000`);
  return { chunks, atoms: loadAtoms(root), quarantined, hash: hash.digest("hex").slice(0, 32) };
}
