// Embeddings from Ollama `POST /api/embed` (ADR 0031, CONTEXT D-02). EmbeddingGemma expects task
// prefixes: queries as `task: search result | query: …`, documents as `title: … | text: …`
// (Google's EmbeddingGemma model card). Vectors are L2-normalised here, so cosine is a dot product.

export const DEFAULT_EMBED_MODEL = "embeddinggemma:300m";
/** EmbeddingGemma's context is 2K tokens; long chunks are cut well below it. */
const MAX_INPUT_CHARS = 3000;

export function queryText(question: string): string {
  return `task: search result | query: ${question}`.slice(0, MAX_INPUT_CHARS);
}

export function documentText(title: string, text: string): string {
  return `title: ${title} | text: ${text}`.slice(0, MAX_INPUT_CHARS);
}

export function normalise(vector: number[]): Float32Array {
  let sum = 0;
  for (const v of vector) sum += v * v;
  const norm = Math.sqrt(sum) || 1;
  const out = new Float32Array(vector.length);
  for (let i = 0; i < vector.length; i += 1) out[i] = (vector[i] ?? 0) / norm;
  return out;
}

export function dot(a: Float32Array, b: Float32Array): number {
  const n = Math.min(a.length, b.length);
  let sum = 0;
  for (let i = 0; i < n; i += 1) sum += (a[i] ?? 0) * (b[i] ?? 0);
  return sum;
}

export interface Embedder {
  model: string;
  embed(inputs: string[], signal?: AbortSignal): Promise<Float32Array[]>;
}

/** An embedder over Ollama; throws when Ollama or the model is missing. */
export function ollamaEmbedder(
  host: string,
  model = DEFAULT_EMBED_MODEL,
  fetchImpl: typeof fetch = fetch,
): Embedder {
  return {
    model,
    async embed(inputs, signal) {
      const out: Float32Array[] = [];
      // Small batches keep one request well under Ollama's limits and time-outs.
      for (let i = 0; i < inputs.length; i += 16) {
        const batch = inputs.slice(i, i + 16);
        const response = await fetchImpl(`${host}/api/embed`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ model, input: batch, truncate: true, keep_alive: "10m" }),
          signal: signal ?? AbortSignal.timeout(120_000),
        });
        if (!response.ok) {
          await response.body?.cancel().catch(() => undefined);
          throw new Error(`embed: Ollama answered ${response.status}`);
        }
        const body = (await response.json()) as { embeddings?: number[][] };
        if (!Array.isArray(body.embeddings) || body.embeddings.length !== batch.length) {
          throw new Error("embed: unexpected response");
        }
        for (const vector of body.embeddings) out.push(normalise(vector));
      }
      return out;
    },
  };
}
