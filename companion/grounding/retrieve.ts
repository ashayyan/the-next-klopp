// Hybrid retrieval (ADR 0031, CONTEXT D-02): FTS5 BM25 and embedding cosine, each ranked to depth
// 20, fused by reciprocal rank (k = 60), top 6. Without vectors it is FTS alone (degraded, logged by
// the engine). Registry sources are capped so they never crowd out the lesson steps that teach.
import type { Chunk } from "./corpus.ts";
import { dot } from "./embed.ts";

export const TOP_K = 6;
const DEPTH = 20;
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
}

export function fuse({ ftsIds, vectors, lookup, k = TOP_K }: RetrieveInput): Ranked[] {
  const fts = ftsIds.slice(0, DEPTH);
  const similarity = new Map<string, number>();
  let vec: string[] = [];
  if (vectors) {
    for (const [id, v] of vectors.chunks) similarity.set(id, dot(vectors.query, v));
    vec = [...similarity.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, DEPTH)
      .map(([id]) => id);
  }
  const scores = new Map<string, number>();
  for (const list of [fts, vec]) {
    list.forEach((id, i) => {
      scores.set(id, (scores.get(id) ?? 0) + 1 / (RRF_K + i + 1));
    });
  }
  const ranked: Ranked[] = [];
  let sources = 0;
  for (const [id, score] of [...scores.entries()].sort((a, b) => b[1] - a[1])) {
    const chunk = lookup(id);
    if (!chunk) continue;
    if (chunk.kind === "source") {
      if (sources >= MAX_SOURCES) continue;
      sources += 1;
    }
    const f = fts.indexOf(id);
    const v = vec.indexOf(id);
    ranked.push({
      chunk,
      score,
      ftsRank: f === -1 ? null : f + 1,
      vecRank: v === -1 ? null : v + 1,
      similarity: similarity.get(id) ?? null,
    });
    if (ranked.length >= k) break;
  }
  return ranked;
}
