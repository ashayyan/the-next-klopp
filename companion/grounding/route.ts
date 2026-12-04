// Decline routing (ADR 0031, CONTEXT D-04): a question Libero cannot answer from the lessons is mapped
// to the nearest atom of the course map (docs/coverage/atoms.json), so the decline can say where it is
// taught or planned. Embedding similarity when vectors exist, else BM25 over the atom titles. Below
// the floor nothing is named: the question is outside the course.
import type { Atom } from "./corpus.ts";
import { dot } from "./embed.ts";

/**
 * Lowest cosine (EmbeddingGemma, normalised) that still names an atom. Set from the 2026-12-04 eval:
 * in-course questions scored 0.30 to 0.50 against their best atom, out-of-course ones 0.27 to 0.32.
 */
export const ROUTE_MIN_SIMILARITY = 0.33;

export interface Route {
  atom: Atom;
  /** True when every lesson of the atom already ships. */
  shipped: boolean;
  score: number;
  by: "vector" | "fts";
}

export const DECLINE_LEAD = "I don't know that from your lessons yet.";

export function declineText(route: Route | null): string {
  if (route === null) return `${DECLINE_LEAD} It isn't part of this course.`;
  const where = `Track ${route.atom.track}, '${route.atom.title}'`;
  return route.shipped
    ? `${DECLINE_LEAD} The nearest lessons are in ${where}.`
    : `${DECLINE_LEAD} It's planned in ${where}.`;
}

export function routeByVector(
  query: Float32Array,
  atoms: Atom[],
  vectors: Map<string, Float32Array>,
  shippedLessons: Set<string>,
): Route | null {
  let best: { atom: Atom; score: number } | null = null;
  for (const atom of atoms) {
    const v = vectors.get(atom.id);
    if (!v) continue;
    const score = dot(query, v);
    if (best === null || score > best.score) best = { atom, score };
  }
  if (best === null || best.score < ROUTE_MIN_SIMILARITY) return null;
  return { ...best, shipped: isShipped(best.atom, shippedLessons), by: "vector" };
}

export function routeByFts(
  hits: { id: string; score: number }[],
  atoms: Atom[],
  shippedLessons: Set<string>,
): Route | null {
  const top = hits[0];
  if (!top) return null;
  const atom = atoms.find((a) => a.id === top.id);
  if (!atom) return null;
  return { atom, score: top.score, shipped: isShipped(atom, shippedLessons), by: "fts" };
}

function isShipped(atom: Atom, shippedLessons: Set<string>): boolean {
  return atom.lessons.length > 0 && atom.lessons.every((l) => shippedLessons.has(l));
}
