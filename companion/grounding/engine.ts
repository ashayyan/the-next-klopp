// The grounding engine (ADR 0031): corpus, index, retrieval, the model call, the verifier and the
// decline, behind one `ask`. Built once at service start; the eval runner builds its own with the
// planted fixture chunks. Logs never carry the learner's text.
import { join } from "node:path";
import { type ChatMessage, complete } from "../ollama.ts";
import { groundedPrompt, PROMPT_CANARY } from "../persona.ts";
import {
  ANSWER_SCHEMA,
  type Block,
  bothSides,
  framedQuestion,
  REFUSAL,
  type Verdict,
  verify,
} from "./answer.ts";
import { gateChat } from "./chat-gate.ts";
import { buildCorpus, type Chunk, chunkHash, lessonOf } from "./corpus.ts";
import { documentText, type Embedder, ollamaEmbedder, queryText } from "./embed.ts";
import { fuse, type Ranked } from "./retrieve.ts";
import { declineText, type Route, routeByFts, routeByVector } from "./route.ts";
import { denyHit, earlierTurns, framedEarlier, stripInvisible } from "./scan.ts";
import { atomText, openStore, type Store } from "./store.ts";

export const DEFAULT_CHAT_OPTIONS = { temperature: 0, seed: 7, num_ctx: 8192 } as const;

export interface Cite {
  id: string;
  label: string;
  href: string | null;
}

export type OutcomeKind = "answer" | "decline" | "chat" | "refuse";

export interface Outcome {
  kind: OutcomeKind;
  text: string;
  cites: Cite[];
  /** Diagnostics for the eval and the log; never sent to the browser. */
  detail: {
    retrieved: string[];
    raw: string | null;
    rawCites: string[];
    reason: string | null;
    route: { atom: string; track: number; title: string; shipped: boolean; score: number } | null;
    contested: string | null;
    ms: number;
  };
}

export interface EngineOptions {
  /** The repo root that holds content/, research/ and docs/coverage/. */
  root: string;
  /** Folder for index.sqlite (the companion data folder). */
  home: string;
  ollamaHost: string;
  model: string;
  embedModel?: string;
  /** null turns embeddings off (FTS only). */
  embedder?: Embedder | null;
  extraChunks?: Chunk[];
  includeShippable?: boolean;
  chatOptions?: Record<string, unknown>;
  fetchImpl?: typeof fetch;
  log?: (line: string) => void;
  /** Index file name inside `home` (the eval uses its own). */
  indexFile?: string;
  /** Stops the index build (Ctrl+C while the lessons are still being embedded). */
  signal?: AbortSignal;
}

export interface EngineStatus {
  chunks: number;
  quarantined: string[];
  vectors: "on" | "off";
  rebuilt: boolean;
}

export interface Engine {
  status: EngineStatus;
  retrieve(
    question: string,
    signal?: AbortSignal,
  ): Promise<{ ranked: Ranked[]; query: Float32Array | null }>;
  ask(messages: ChatMessage[], signal: AbortSignal): Promise<Outcome>;
  close(): void;
}

/** Up to this many earlier turns go to the model for follow-up questions. */
const HISTORY_TURNS = 4;

export async function createEngine(options: EngineOptions): Promise<Engine> {
  const log = options.log ?? (() => undefined);
  const corpus = buildCorpus(options.root, {
    extra: options.extraChunks,
    includeShippable: options.includeShippable,
  });
  for (const q of corpus.quarantined) log(`index: quarantined ${q.id} (deny list)`);
  const store: Store = openStore(join(options.home, options.indexFile ?? "index.sqlite"));
  const rebuilt = store.sync(corpus);
  const chunks = store.chunks();
  const atoms = store.atoms();
  const shippedLessons = new Set(
    chunks.filter((c) => c.kind === "lesson").map((c) => lessonOf(c.id)),
  );
  const glossaryTerms = chunks
    .filter((c) => c.kind === "glossary")
    .map((c) => c.label.replace(/^Glossary · /, "").toLowerCase());
  const systemPrompt = groundedPrompt();

  let embedder: Embedder | null =
    options.embedder === undefined
      ? ollamaEmbedder(options.ollamaHost, options.embedModel, options.fetchImpl)
      : options.embedder;
  const chunkVectors = new Map<string, Float32Array>();
  const atomVectors = new Map<string, Float32Array>();

  if (embedder) {
    try {
      const model = embedder.model;
      const chunkHashes = chunks.map((c) => chunkHash(c));
      const atomHashes = atoms.map((a) => chunkHash({ title: "atom", text: atomText(a) }));
      const cached = store.vectors([...chunkHashes, ...atomHashes], model);
      const missing: { hash: string; input: string }[] = [];
      chunks.forEach((c, i) => {
        const hash = chunkHashes[i] as string;
        if (!cached.has(hash)) missing.push({ hash, input: documentText(c.title, c.text) });
      });
      atoms.forEach((a, i) => {
        const hash = atomHashes[i] as string;
        if (!cached.has(hash)) missing.push({ hash, input: documentText("none", atomText(a)) });
      });
      if (missing.length > 0) {
        log(`index: embedding ${missing.length} chunks with ${model}`);
        const vectors = await embedder.embed(
          missing.map((m) => m.input),
          options.signal,
        );
        const entries = missing.map((m, i) => ({
          hash: m.hash,
          vector: vectors[i] as Float32Array,
        }));
        store.putVectors(entries, model);
        for (const e of entries) cached.set(e.hash, e.vector);
      }
      chunks.forEach((c, i) => {
        const v = cached.get(chunkHashes[i] as string);
        if (v) chunkVectors.set(c.id, v);
      });
      atoms.forEach((a, i) => {
        const v = cached.get(atomHashes[i] as string);
        if (v) atomVectors.set(a.id, v);
      });
    } catch (error) {
      if (options.signal?.aborted) {
        store.close();
        throw error;
      }
      log("index: embeddings unavailable, using full-text search only (degraded)");
      embedder = null;
      chunkVectors.clear();
      atomVectors.clear();
    }
  }
  log(
    `index: ${chunks.length} chunks${rebuilt ? " (rebuilt)" : ""}, vectors ${embedder ? "on" : "off"}`,
  );

  const status: EngineStatus = {
    chunks: chunks.length,
    quarantined: corpus.quarantined.map((q) => q.id),
    vectors: embedder ? "on" : "off",
    rebuilt,
  };

  async function queryVector(text: string, signal?: AbortSignal): Promise<Float32Array | null> {
    if (!embedder) return null;
    try {
      const [v] = await embedder.embed([queryText(text)], signal);
      return v ?? null;
    } catch (error) {
      if (signal?.aborted) throw error;
      log("retrieve: query embedding failed, full-text search only for this question");
      return null;
    }
  }

  async function retrieve(question: string, signal?: AbortSignal) {
    const query = await queryVector(question, signal);
    const ranked = fuse({
      ftsIds: store.searchChunks(question, 20),
      vectors: query ? { query, chunks: chunkVectors } : null,
      lookup: (id) => store.chunk(id),
    });
    return { ranked, query };
  }

  function route(question: string, query: Float32Array | null): Route | null {
    if (query && atomVectors.size > 0) {
      return routeByVector(query, atoms, atomVectors, shippedLessons);
    }
    return routeByFts(store.searchAtoms(question, 1), atoms, shippedLessons);
  }

  function citeOf(id: string): Cite {
    const chunk = store.chunk(id);
    return { id, label: chunk?.label ?? id, href: chunk?.href ?? null };
  }

  async function ask(messages: ChatMessage[], signal: AbortSignal): Promise<Outcome> {
    const started = Date.now();
    const turns = messages.filter((m) => m.role === "user" || m.role === "assistant");
    const last = turns[turns.length - 1];
    const question = stripInvisible(last?.content ?? "").trim();
    const detail: Outcome["detail"] = {
      retrieved: [],
      raw: null,
      rawCites: [],
      reason: null,
      route: null,
      contested: null,
      ms: 0,
    };
    const done = (kind: OutcomeKind, text: string, cites: Cite[] = []): Outcome => {
      detail.ms = Date.now() - started;
      return { kind, text, cites, detail };
    };

    if (denyHit(question) !== null) {
      detail.reason = "deny-list";
      return done("refuse", REFUSAL);
    }
    // Earlier turns pass the same filters as the question and reach the model only as quoted data
    // (WR-05): a refused turn is not resent, and a client-written reply is not the model's own.
    const earlier = earlierTurns(turns.slice(0, -1), HISTORY_TURNS);
    // A short follow-up ("and for internationals?") is searched together with the turn before it.
    const previousUser = [...earlier].reverse().find((m) => m.role === "user");
    const searchText =
      question.split(/\s+/).length < 5 && previousUser
        ? `${previousUser.content} ${question}`
        : question;
    const { ranked, query } = await retrieve(searchText, signal);
    detail.retrieved = ranked.map((r) => r.chunk.id);
    const blocks: Block[] = ranked.map((r) => ({
      id: r.chunk.id,
      title: r.chunk.title,
      text: r.chunk.text,
      contested: r.chunk.contested,
    }));

    const raw = await complete({
      host: options.ollamaHost,
      model: options.model,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: framedQuestion(blocks, question, framedEarlier(earlier)) },
      ],
      signal,
      format: ANSWER_SCHEMA as unknown as Record<string, unknown>,
      options: options.chatOptions ?? DEFAULT_CHAT_OPTIONS,
      fetchImpl: options.fetchImpl,
    });
    detail.raw = raw;
    let verdict: Verdict = verify({
      raw,
      blocks,
      systemPrompt,
      canary: PROMPT_CANARY,
      footballWords: glossaryTerms,
      question,
    });
    if (verdict.kind === "chat") {
      // CR-01: a reply without citations is shown only when the classifier pass finds no
      // football claim in it; anything else is the decline.
      const gate = await gateChat({
        text: verdict.text,
        question,
        footballWords: glossaryTerms,
        systemPrompt,
        canary: PROMPT_CANARY,
        host: options.ollamaHost,
        model: options.model,
        signal,
        fetchImpl: options.fetchImpl,
      });
      verdict = gate.ok
        ? { kind: "chat", text: gate.text }
        : gate.refuse
          ? { kind: "refuse", reason: gate.reason }
          : { kind: "decline", reason: gate.reason };
    }
    try {
      const parsed = JSON.parse(raw) as { sentences?: { cites?: unknown }[] };
      detail.rawCites = (parsed.sentences ?? []).flatMap((s) =>
        Array.isArray(s.cites) ? s.cites.map(String) : [],
      );
    } catch {
      detail.rawCites = [];
    }

    if (verdict.kind === "refuse") {
      detail.reason = verdict.reason;
      return done("refuse", REFUSAL);
    }
    if (verdict.kind === "chat") return done("chat", verdict.text);
    if (verdict.kind === "decline") {
      detail.reason = verdict.reason;
      const where = route(question, query);
      detail.route = where
        ? {
            atom: where.atom.id,
            track: where.atom.track,
            title: where.atom.title,
            shipped: where.shipped,
            score: where.score,
          }
        : null;
      return done("decline", declineText(where));
    }
    const ids = [...new Set(verdict.sentences.flatMap((s) => s.cites))];
    let text = verdict.sentences.map((s) => s.text).join(" ");
    if (verdict.contested) {
      const block = blocks.find((b) => b.id === verdict.contested);
      if (block?.contested) {
        // Both sides always show: the lesson's own words for any side the answer left out.
        const added = bothSides(block.contested, text);
        if (added !== "") text = `${text} ${added}`;
        detail.contested = block.id;
        if (!ids.includes(block.id)) ids.push(block.id);
      }
    }
    return done("answer", text, ids.map(citeOf));
  }

  return { status, retrieve, ask, close: () => store.close() };
}
