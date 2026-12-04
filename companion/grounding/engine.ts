// The grounding engine (ADR 0031): corpus, index, retrieval, the model call, the verifier and the
// decline, behind one `ask`. Built once at service start; the eval runner builds its own with the
// planted fixture chunks. Logs never carry the learner's text.
import { join } from "node:path";
import { type ChatMessage, complete } from "../ollama.ts";
import { groundedPrompt, PROMPT_CANARY } from "../persona.ts";
import {
  answerSchema,
  type Block,
  bothSides,
  coversClaim,
  framedQuestion,
  REFUSAL,
  type Verdict,
  verify,
} from "./answer.ts";
import { gateChat } from "./chat-gate.ts";
import { buildCorpus, type Chunk, chunkHash, lessonOf } from "./corpus.ts";
import { documentText, type Embedder, ollamaEmbedder, queryText } from "./embed.ts";
import { expandQuery } from "./expand.ts";
import { DEPTH, fuse, type Ranked } from "./retrieve.ts";
import { declineText, type Route, routeByFts, routeByVector } from "./route.ts";
import { denyHit, earlierTurns, framedEarlier, stripInvisible } from "./scan.ts";
import { atomText, openStore, type Store } from "./store.ts";

export const DEFAULT_CHAT_OPTIONS = { temperature: 0, seed: 7, num_ctx: 8192 } as const;

export interface Cite {
  id: string;
  label: string;
  href: string | null;
}

/** "tool": an app-awareness reply written from tool results (companion/tools/agent.ts, BUD-03). */
export type OutcomeKind = "answer" | "decline" | "chat" | "refuse" | "tool";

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
    /** Search terms the model named for the question (query expansion), if any. */
    expanded?: string[];
    /** True when a reply citing outside the retrieved set was asked for once more. */
    retried?: boolean;
    /** The app tools a "tool" reply ran, with each result's status (never the data). */
    tools?: { name: string; status: string }[];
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

export interface AskExtra {
  /**
   * The learner's notes (ADR 0034). Accepted and deliberately never used: learner notes never
   * enter a grounded answer's prompt. With notes beside the lesson blocks the model's contested
   * answers fell below the support verifier (the Phase 40 `--notes` eval: contested both sides
   * 60 %), so notes may shape only the plain, non-football path (server.ts). The server and
   * `buddy:eval --notes` still pass them, so the real-use condition stays tested.
   */
  notes?: string;
}

export interface Engine {
  status: EngineStatus;
  retrieve(
    question: string,
    signal?: AbortSignal,
    terms?: readonly string[],
  ): Promise<{ ranked: Ranked[]; query: Float32Array | null }>;
  /** `extra.notes` is never placed in the prompt (see AskExtra). */
  ask(messages: ChatMessage[], signal: AbortSignal, extra?: AskExtra): Promise<Outcome>;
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

  async function retrieve(question: string, signal?: AbortSignal, terms: readonly string[] = []) {
    const query = await queryVector(question, signal);
    const expanded = terms.join(", ");
    const termVector = expanded !== "" && query ? await queryVector(expanded, signal) : null;
    const ranked = fuse({
      ftsIds: store.searchChunks(question, DEPTH),
      vectors: query ? { query, chunks: chunkVectors } : null,
      lookup: (id) => store.chunk(id),
      extraFts: expanded !== "" ? [store.searchChunks(expanded, DEPTH)] : [],
      extraQueries: termVector ? [termVector] : [],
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

  async function ask(
    messages: ChatMessage[],
    signal: AbortSignal,
    _extra: AskExtra = {},
  ): Promise<Outcome> {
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
    // The model names course terms for the question; they only widen the search.
    const terms = await expandQuery(searchText, {
      host: options.ollamaHost,
      model: options.model,
      signal,
      courseTerms: glossaryTerms,
      fetchImpl: options.fetchImpl,
    });
    detail.expanded = terms;
    const { ranked, query } = await retrieve(searchText, signal, terms);
    detail.retrieved = ranked.map((r) => r.chunk.id);
    const blocks: Block[] = ranked.map((r) => ({
      id: r.chunk.id,
      title: r.chunk.title,
      text: r.chunk.text,
      contested: r.chunk.contested,
    }));

    const ids = blocks.map((b) => b.id);
    const conversation: ChatMessage[] = [
      { role: "system", content: systemPrompt },
      {
        role: "user",
        // Learner notes never enter this prompt (AskExtra): only earlier turns, as quoted data.
        content: framedQuestion(blocks, question, framedEarlier(earlier)),
      },
    ];
    const reply = (messages: ChatMessage[]) =>
      complete({
        host: options.ollamaHost,
        model: options.model,
        messages,
        signal,
        // Cited ids are an enum of the retrieved set: the model cannot spell another one.
        format: answerSchema(ids),
        options: options.chatOptions ?? DEFAULT_CHAT_OPTIONS,
        fetchImpl: options.fetchImpl,
      });
    const check = (text: string) =>
      verify({
        raw: text,
        blocks,
        systemPrompt,
        canary: PROMPT_CANARY,
        footballWords: glossaryTerms,
        question,
      });
    let raw = await reply(conversation);
    let verdict: Verdict = check(raw);
    if (verdict.kind === "decline" && verdict.reason === "foreign-cite" && ids.length > 0) {
      // One constrained retry: the model is told which ids it may use; a second miss declines.
      detail.retried = true;
      raw = await reply([
        ...conversation,
        { role: "assistant", content: raw },
        {
          role: "user",
          content: `Your reply cited an id that is not one of the blocks. Cite only these ids, copied exactly: ${ids.join(", ")}. Reply again with the JSON object only, or decline.`,
        },
      ]);
      verdict = check(raw);
    }
    detail.raw = raw;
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
    const cited = [...new Set(verdict.sentences.flatMap((s) => s.cites))];
    let text = verdict.sentences.map((s) => s.text).join(" ");
    // Both sides always show (T-24-05, IN-05): every retrieved contested block the answer cites, or
    // one side of which the answer states in its own words while citing another step, adds the
    // lesson's own words for each side the answer left out, and its chip.
    const said = text;
    const contested = blocks.filter(
      (b) =>
        b.contested !== null &&
        b.contested.length >= 2 &&
        (cited.includes(b.id) || b.contested.some((side) => coversClaim(said, side.claim))),
    );
    for (const block of contested) {
      const added = bothSides(block.contested ?? [], text);
      if (added !== "") text = `${text} ${added}`;
      if (!cited.includes(block.id)) cited.push(block.id);
    }
    detail.contested = contested[0]?.id ?? null;
    return done("answer", text, cited.map(citeOf));
  }

  return { status, retrieve, ask, close: () => store.close() };
}
