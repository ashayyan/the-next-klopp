// Hybrid retrieval (ADR 0031, CONTEXT D-02): FTS5 BM25 and embedding cosine, each ranked to depth
// 30, fused by reciprocal rank (k = 60), top 6. Without vectors it is FTS alone (degraded, logged by
// the engine). Registry sources are capped so they never crowd out the lesson steps that teach.
// A question in the learner's own words ("the long side line") may share no word with the step that
// answers it ("touchline"), so the engine can add ranked lists for an expanded query (course terms
// the model names for the question): more candidates enter the fusion, the top 6 stays the cut.
import type { Chunk } from "./corpus.ts";
import { dot } from "./embed.ts";

export const TOP_K = 6;
export const DEPTH = 30;
const RRF_K = 60;
/** At most this many `S:` chunks in the final set. */
const MAX_SOURCES = 1;

export interface Ranked {
  chunk: Chunk;
  score: number;
  ftsRank: number | null;
  vecRank: number | null;
  /** Cosine with the question, when vectors exist. */
  similarity: number | null;
}

export interface RetrieveInput {
  ftsIds: string[];
  /** The question vector and every chunk vector by id; null when embeddings are unavailable. */
  vectors: { query: Float32Array; chunks: Map<string, Float32Array> } | null;
  lookup: (id: string) => Chunk | undefined;
  k?: number;
  /** More ranked id lists (full-text search over the expanded query). */
  extraFts?: string[][];
  /** More query vectors (the expanded query), ranked against the same chunk vectors. */
  extraQueries?: Float32Array[];
}

export function fuse({
  ftsIds,
  vectors,
  lookup,
  k = TOP_K,
  extraFts = [],
  extraQueries = [],
}: RetrieveInput): Ranked[] {
  const fts = ftsIds.slice(0, DEPTH);
  const similarity = new Map<string, number>();
  let vec: string[] = [];
  const extraVec: string[][] = [];
  if (vectors) {
    for (const [id, v] of vectors.chunks) similarity.set(id, dot(vectors.query, v));
    vec = [...similarity.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, DEPTH)
      .map(([id]) => id);
    for (const query of extraQueries) {
      extraVec.push(
        [...vectors.chunks.entries()]
          .map(([id, v]) => [id, dot(query, v)] as const)
          .sort((a, b) => b[1] - a[1])
          .slice(0, DEPTH)
          .map(([id]) => id),
      );
    }
  }
  const lists = [fts, vec, ...extraFts.map((l) => l.slice(0, DEPTH)), ...extraVec].filter(
    (l) => l.length > 0,
  );
  const scores = new Map<string, number>();
  for (const list of lists) {
    list.forEach((id, i) => {
      scores.set(id, (scores.get(id) ?? 0) + 1 / (RRF_K + i + 1));
    });
  }
  const order = [...scores.entries()].sort((a, b) => b[1] - a[1]).map(([id]) => id);
  // The best hit of every list keeps a place: reciprocal rank favours what several lists agree on,
  // and without this the expanded query's own best step ("throw-in" for "the long side line")
  // loses to steps the plain question already matched. The rest fill by fused score.
  const heads = new Set(lists.map((l) => l[0] as string));
  const ranked: Ranked[] = [];
  let sources = 0;
  const take = (id: string): void => {
    if (ranked.length >= k || ranked.some((r) => r.chunk.id === id)) return;
    const chunk = lookup(id);
    if (!chunk) return;
    if (chunk.kind === "source") {
      if (sources >= MAX_SOURCES) return;
      sources += 1;
    }
    const f = fts.indexOf(id);
    const v = vec.indexOf(id);
    ranked.push({
      chunk,
      score: scores.get(id) ?? 0,
      ftsRank: f === -1 ? null : f + 1,
      vecRank: v === -1 ? null : v + 1,
      similarity: similarity.get(id) ?? null,
    });
  };
  for (const id of order) if (heads.has(id)) take(id);
  for (const id of order) take(id);
  ranked.sort((a, b) => b.score - a.score);
  return ranked;
}
