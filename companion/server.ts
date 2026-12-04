// The companion HTTP service (ADR 0030, BUD-01). Three routes on loopback:
//   GET  /health      no token; {ok, name, version} and nothing else
//   POST /pair/check  token; {ok, model, modelReachable}
//   POST /chat        token; NDJSON stream of {"type":"token","text"} lines, then (grounded answers)
//                     one {"type":"cites","items"} line, then {"type":"done"} or {"type":"error","code"}
//                     With app tools (BUD-03) the stream may carry {"type":"tool_call",...} lines.
//   POST /chat/tool-result  token; the page's answer to one tool_call of the open chat
//   POST /memory/*    token; the memory card's calls (ADR 0034), answered by companion/memory/
// With a memory (ADR 0034) a memory command ("What do you remember about me?", "Forget this note") is
// answered from the notes without a model call, the notes go to the model as quoted data only and
// only on the plain, non-football path (never into a grounded answer: engine.ts AskExtra), and
// a finished reply may start the background review.
// With a grounding engine (ADR 0031) a reply is checked by the citation verifier before any word is
// sent. Without one (the index is still building, or its build failed) no reply goes out unchecked
// either (WR-02): a deny-list message gets the refusal and a football question the fixed "still
// reading your lessons" line, both without a model call; any other reply is read in full first and
// shown only when the chat gate (leak check, football words, classifier pass) clears it.
// Every request passes the guard first: Host (DNS rebinding), Origin allowlist (CORS echoes only an
// allowed origin, with Vary: Origin, never *), no credential in the URL, a per-origin token bucket,
// then the bearer token for everything but /health. A client that closes the connection aborts the
// upstream model request; a new chat aborts the one before it. The token is never logged.
import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import { BUDDY_NAME, BUDDY_VERSION } from "./config.ts";
import { hasFootballWords, REFUSAL } from "./grounding/answer.ts";
import { gateChat } from "./grounding/chat-gate.ts";
import type { Engine } from "./grounding/engine.ts";
import { denyHit, earlierTurns, framedEarlier, stripInvisible } from "./grounding/scan.ts";
import {
  bearerToken,
  credentialInQuery,
  hostAllowed,
  originAllowed,
  RateLimiter,
  tokensEqual,
} from "./guard.ts";
import type { Memory } from "./memory/service.ts";
import { type ChatMessage, ModelError, modelReachable, streamChat } from "./ollama.ts";
import { corePrompt, PROMPT_CANARY } from "./persona.ts";
import { askWithTools } from "./tools/agent.ts";
import type { Catalogue } from "./tools/catalogue.ts";
import { ACT_TIMEOUT_MS, CALL_ID, READ_TIMEOUT_MS, ToolRelay } from "./tools/relay.ts";
import { sendVoiceFile, type VoiceDirs } from "./voice/route.ts";

/** What a football question gets while the lesson index is still being built (WR-02). */
export const INDEX_BUILDING_LINE =
  "I'm still reading your lessons, so I can't answer football questions yet. Ask me again in a minute.";
/** What a football question gets when the lesson index could not be built (WR-02). */
export const INDEX_FAILED_LINE =
  "I couldn't read your lessons this time, so I can't answer football questions. Restart npm run buddy.";
/** Earlier turns the plain path passes on, as quoted data. */
const PLAIN_HISTORY_TURNS = 8;
/** The plain path reads at most this much of a reply before checking it. */
const MAX_PLAIN_REPLY_CHARS = 4000;

/**
 * Largest request body, in bytes (T-17-05). This is the binding limit: 40 turns of 4,000 characters
 * would be far larger, so the per-turn limits only stop a single runaway turn. The panel trims its
 * history to fit under it (src/companion/client.ts fitHistory, WR-03); a body over it gets 413
 * "too-large" and a body that breaks a turn rule 400 "bad-chat", which the panel turns into "start
 * fresh" rather than a retry that can never pass.
 */
export const MAX_BODY_BYTES = 64 * 1024;
export const MAX_MESSAGES = 40;
export const MAX_MESSAGE_CHARS = 4000;
/**
 * Largest tool result body, in bytes (T-28-04, WR-03). Sized from the limits, in bytes: ten notes of
 * 1,000 Arabic characters are about 21 KB and 200 lessons about 24 KB, so this is the chat body
 * limit. The page also trims its answer to fit and marks it `truncated` (src/companion/tools.ts).
 */
export const MAX_TOOL_RESULT_BYTES = MAX_BODY_BYTES;

export interface CompanionServerOptions {
  /** The port the Host check expects; 0 in tests (the bound port is read back on `listening`). */
  port: number;
  token: string;
  origins: readonly string[];
  ollamaHost: string;
  model: string;
  /** One line per event; never receives the token or message text. */
  log?: (line: string) => void;
  /** Bucket size and refill per second of the per-origin rate limit. */
  rate?: { capacity: number; perSecond: number };
  /** Replaces the persona file (tests). */
  systemPrompt?: string;
  /** The grounding engine once its index is built; null or absent means the plain persona path. */
  engine?: () => Engine | null;
  /** Why there is no engine yet: the index is still building (default) or its build failed. */
  indexState?: () => "building" | "failed";
  /** The shipped lessons the app tools may name; absent turns the tools off (BUD-03). */
  catalogue?: Catalogue | null;
  /** How long a read and an action wait for the page (tests shorten them). */
  toolTimeouts?: { readMs: number; actMs: number };
  /** Where the voice files live (BUD-04, ADR 0033); absent turns /voice/* off. */
  voiceDirs?: VoiceDirs | null;
  /** The learner's memory (ADR 0034); absent means no memory routes and no commands. */
  memory?: Memory;
}

type Json = Record<string, unknown>;

class HttpError extends Error {
  readonly status: number;
  readonly code: string;
  constructor(status: number, code: string) {
    super(code);
    this.status = status;
    this.code = code;
  }
}

function sendJson(res: ServerResponse, status: number, body: Json): void {
  if (res.headersSent) {
    res.end();
    return;
  }
  const text = JSON.stringify(body);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(text),
  });
  res.end(text);
}

/** Past this size an oversize body is not even drained: the connection is dropped. */
const DRAIN_LIMIT = 1024 * 1024;

/**
 * Read the whole body up to MAX_BODY_BYTES. A larger body is never buffered: up to 1 MB it is read
 * and thrown away so the client gets a clean 413; beyond that the connection is dropped.
 */
function readBody(req: IncomingMessage, limit = MAX_BODY_BYTES): Promise<string> {
  const declared = Number(req.headers["content-length"] ?? "0");
  if (Number.isFinite(declared) && declared > DRAIN_LIMIT) {
    req.destroy();
    return Promise.reject(new HttpError(413, "too-large"));
  }
  return new Promise((resolve, reject) => {
    const parts: Buffer[] = [];
    let size = 0;
    req.on("data", (chunk: Buffer) => {
      size += chunk.length;
      if (size > DRAIN_LIMIT) {
        req.destroy();
        reject(new HttpError(413, "too-large"));
        return;
      }
      if (size <= limit) parts.push(chunk);
    });
    req.on("end", () => {
      if (size > limit) reject(new HttpError(413, "too-large"));
      else resolve(Buffer.concat(parts).toString("utf8"));
    });
    req.on("error", reject);
  });
}

/** The chat history of a /chat body, or null when it breaks a rule (roles, sizes, last turn). */
export function parseChatBody(text: string): ChatMessage[] | null {
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return null;
  }
  if (typeof body !== "object" || body === null || Array.isArray(body)) return null;
  const keys = Object.keys(body);
  if (keys.length !== 1 || keys[0] !== "messages") return null;
  const list = (body as { messages: unknown }).messages;
  if (!Array.isArray(list) || list.length === 0 || list.length > MAX_MESSAGES) return null;
  const messages: ChatMessage[] = [];
  for (const item of list) {
    if (typeof item !== "object" || item === null) return null;
    const entry = item as Record<string, unknown>;
    if (Object.keys(entry).some((k) => k !== "role" && k !== "content")) return null;
    // Only the learner's and the companion's turns; the system prompt is the service's (T-17-06).
    if (entry.role !== "user" && entry.role !== "assistant") return null;
    if (typeof entry.content !== "string") return null;
    // A turn of only zero-width or bidi characters is blank too (IN-08).
    if (stripInvisible(entry.content).trim() === "" || entry.content.length > MAX_MESSAGE_CHARS) {
      return null;
    }
    messages.push({ role: entry.role, content: entry.content });
  }
  if (messages[messages.length - 1]?.role !== "user") return null;
  return messages;
}

/** The callId and result of a /chat/tool-result body, or null when it is not that shape. */
export function parseToolResultBody(text: string): { callId: string; result: unknown } | null {
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return null;
  }
  if (typeof body !== "object" || body === null || Array.isArray(body)) return null;
  const keys = Object.keys(body);
  if (keys.length !== 2 || !keys.includes("callId") || !keys.includes("result")) return null;
  const { callId, result } = body as { callId: unknown; result: unknown };
  if (typeof callId !== "string" || !CALL_ID.test(callId)) return null;
  return { callId, result };
}

export function createCompanionServer(options: CompanionServerOptions): Server {
  const allowed = new Set(options.origins);
  const log = options.log ?? (() => undefined);
  const limiter = new RateLimiter(options.rate?.capacity ?? 20, options.rate?.perSecond ?? 0.5);
  let port = options.port;
  let active: AbortController | null = null;
  const relay = new ToolRelay();
  const toolTimeouts = options.toolTimeouts ?? { readMs: READ_TIMEOUT_MS, actMs: ACT_TIMEOUT_MS };

  async function toolResult(req: IncomingMessage, res: ServerResponse): Promise<void> {
    const type = String(req.headers["content-type"] ?? "");
    if (!/^application\/json\b/i.test(type)) throw new HttpError(415, "json-only");
    const body = parseToolResultBody(await readBody(req, MAX_TOOL_RESULT_BYTES));
    if (body === null) throw new HttpError(400, "bad-result");
    const delivered = relay.deliver(body.callId, req.headers.origin ?? null, body.result);
    if (delivered === "origin") throw new HttpError(403, "origin");
    if (delivered === "unknown") throw new HttpError(404, "no-call");
    sendJson(res, 200, { ok: true });
  }

  async function chat(req: IncomingMessage, res: ServerResponse): Promise<void> {
    const type = String(req.headers["content-type"] ?? "");
    if (!/^application\/json\b/i.test(type)) throw new HttpError(415, "json-only");
    const messages = parseChatBody(await readBody(req));
    if (messages === null) throw new HttpError(400, "bad-chat");

    // One reply at a time: a new chat stops the one before it (Stop, and later barge-in).
    active?.abort();
    const controller = new AbortController();
    active = controller;
    res.on("close", () => {
      if (!res.writableFinished) controller.abort();
      if (active === controller) active = null;
    });

    res.writeHead(200, { "Content-Type": "application/x-ndjson; charset=utf-8" });
    res.flushHeaders();
    const write = (line: Json) => {
      if (!res.destroyed) res.write(`${JSON.stringify(line)}\n`);
    };
    const started = Date.now();
    let pieces = 0;
    const engine = options.engine?.() ?? null;
    const catalogue = options.catalogue ?? null;
    const origin = req.headers.origin ?? null;
    const memory = options.memory;
    try {
      const remembered = memory ? await memory.command(messages) : null;
      if (remembered !== null) {
        for (const piece of remembered.match(/\S+\s*/g) ?? []) {
          if (controller.signal.aborted) break;
          pieces += 1;
          write({ type: "token", text: piece });
        }
        if (controller.signal.aborted) throw new DOMException("stopped", "AbortError");
        write({ type: "done" });
        log(`chat: memory command in ${Date.now() - started} ms`);
        return;
      }
      const notes = memory?.promptNotes() ?? "";
      if (engine) {
        // With the app tools, a message about the learner's own study may run a tool on the page
        // first (BUD-03); every other message is the engine's, unchanged. The notes pass through
        // and the engine never puts them in a grounded prompt (AskExtra).
        const outcome = catalogue
          ? await askWithTools(
              engine,
              messages,
              controller.signal,
              {
                catalogue,
                host: options.ollamaHost,
                model: options.model,
                origin,
                invoke: (name, args, confirm) =>
                  relay.call(
                    write,
                    { name, args, confirm },
                    origin,
                    controller.signal,
                    confirm ? toolTimeouts.actMs : toolTimeouts.readMs,
                  ),
              },
              { notes },
            )
          : await engine.ask(messages, controller.signal, { notes });
        // Words go out one by one so the panel keeps its live feel; the text is already verified.
        for (const piece of outcome.text.match(/\S+\s*/g) ?? []) {
          if (controller.signal.aborted) break;
          pieces += 1;
          write({ type: "token", text: piece });
        }
        if (controller.signal.aborted) throw new DOMException("stopped", "AbortError");
        if (outcome.cites.length > 0) write({ type: "cites", items: outcome.cites });
        write({ type: "done" });
        memory?.afterReply(messages);
        log(
          `chat: ${outcome.kind}${outcome.detail.reason ? ` (${outcome.detail.reason})` : ""}, ${outcome.cites.length} cites in ${Date.now() - started} ms`,
        );
        return;
      }
      // The plain path (no lesson index yet): nothing unchecked reaches the learner (WR-02).
      const systemPrompt = options.systemPrompt ?? corePrompt();
      const notReady =
        (options.indexState?.() ?? "building") === "failed"
          ? INDEX_FAILED_LINE
          : INDEX_BUILDING_LINE;
      const question = stripInvisible(messages[messages.length - 1]?.content ?? "").trim();
      let text: string;
      let outcome: string;
      if (denyHit(question) !== null) {
        text = REFUSAL;
        outcome = "refuse (deny-list)";
      } else if (hasFootballWords(question)) {
        text = notReady;
        outcome = "not ready (football question)";
      } else {
        // Earlier turns pass the same filters and go as quoted data, not as the model's own turns
        // (WR-05).
        const earlier = framedEarlier(earlierTurns(messages.slice(0, -1), PLAIN_HISTORY_TURNS));
        const context = [notes, earlier].filter((part) => part !== "").join("\n\n");
        const userContent =
          context === ""
            ? question
            : `${context}

The learner's message:
${question}`;
        let reply = "";
        for await (const piece of streamChat({
          host: options.ollamaHost,
          model: options.model,
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userContent },
          ],
          signal: controller.signal,
        })) {
          reply += piece;
          if (reply.length > MAX_PLAIN_REPLY_CHARS) break;
        }
        const gate = await gateChat({
          text: reply,
          question,
          systemPrompt,
          canary: PROMPT_CANARY,
          host: options.ollamaHost,
          model: options.model,
          signal: controller.signal,
        });
        text = gate.ok ? gate.text : gate.refuse ? REFUSAL : notReady;
        outcome = gate.ok ? "chat" : `not shown (${gate.reason})`;
      }
      for (const piece of text.match(/\S+\s*/g) ?? []) {
        if (controller.signal.aborted) break;
        pieces += 1;
        write({ type: "token", text: piece });
      }
      if (controller.signal.aborted) throw new DOMException("stopped", "AbortError");
      write({ type: "done" });
      memory?.afterReply(messages);
      log(`chat: plain path, ${outcome}, ${pieces} pieces in ${Date.now() - started} ms`);
    } catch (error) {
      if (controller.signal.aborted) {
        log(`chat: stopped after ${pieces} pieces`);
      } else {
        const code = error instanceof ModelError ? error.code : "model-error";
        write({ type: "error", code });
        log(`chat: ${code}`);
      }
    } finally {
      if (!res.destroyed) res.end();
    }
  }

  async function handle(req: IncomingMessage, res: ServerResponse): Promise<void> {
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Vary", "Origin");

    if (!hostAllowed(req.headers.host, port)) throw new HttpError(403, "host");
    const origin = req.headers.origin;
    if (origin !== undefined) {
      if (!originAllowed(origin, allowed)) throw new HttpError(403, "origin");
      res.setHeader("Access-Control-Allow-Origin", origin);
    }
    const url = new URL(req.url ?? "/", "http://127.0.0.1");
    if (credentialInQuery(url.searchParams)) throw new HttpError(400, "token-in-url");

    if (req.method === "OPTIONS") {
      res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
      res.setHeader("Access-Control-Allow-Headers", "Authorization, Content-Type");
      res.setHeader("Access-Control-Max-Age", "600");
      if (req.headers["access-control-request-private-network"] === "true") {
        res.setHeader("Access-Control-Allow-Private-Network", "true");
      }
      res.writeHead(204);
      res.end();
      return;
    }

    // Voice files (ADR 0033): public model files, no token, only names from the manifest.
    if (url.pathname.startsWith("/voice/")) {
      if (req.method !== "GET") throw new HttpError(405, "method");
      const name = url.pathname.slice("/voice/".length);
      if (
        !options.voiceDirs ||
        !sendVoiceFile(res, name, options.voiceDirs, req.headers["if-none-match"])
      ) {
        throw new HttpError(404, "not-found");
      }
      return;
    }

    if (url.pathname === "/health") {
      if (req.method !== "GET") throw new HttpError(405, "method");
      sendJson(res, 200, { ok: true, name: BUDDY_NAME, version: BUDDY_VERSION });
      return;
    }
    const memoryPath = options.memory !== undefined && url.pathname.startsWith("/memory/");
    if (
      url.pathname !== "/chat" &&
      url.pathname !== "/pair/check" &&
      url.pathname !== "/chat/tool-result" &&
      !memoryPath
    ) {
      throw new HttpError(404, "not-found");
    }
    if (req.method !== "POST") throw new HttpError(405, "method");
    if (!limiter.take(origin ?? "local")) {
      res.setHeader("Retry-After", "5");
      throw new HttpError(429, "rate");
    }
    const token = bearerToken(req.headers.authorization);
    if (token === null || !tokensEqual(token, options.token)) {
      log(`refused: bad or missing token from ${origin ?? "a local client"}`);
      throw new HttpError(401, "token");
    }

    if (memoryPath && options.memory) {
      const type = String(req.headers["content-type"] ?? "");
      if (!/^application\/json\b/i.test(type)) throw new HttpError(415, "json-only");
      let body: unknown;
      try {
        body = JSON.parse((await readBody(req)) || "{}");
      } catch {
        throw new HttpError(400, "bad-request");
      }
      const reply = await options.memory.route(url.pathname, body);
      sendJson(res, reply.status, reply.body);
      return;
    }
    if (url.pathname === "/pair/check") {
      await readBody(req);
      sendJson(res, 200, {
        ok: true,
        name: BUDDY_NAME,
        model: options.model,
        modelReachable: await modelReachable(options.ollamaHost),
      });
      return;
    }
    if (url.pathname === "/chat/tool-result") {
      await toolResult(req, res);
      return;
    }
    await chat(req, res);
  }

  const server = createServer((req, res) => {
    handle(req, res).catch((error: unknown) => {
      if (error instanceof HttpError) {
        if (error.status === 413) res.setHeader("Connection", "close");
        sendJson(res, error.status, { ok: false, error: error.code });
        return;
      }
      log("error: unexpected failure while handling a request");
      sendJson(res, 500, { ok: false, error: "internal" });
    });
  });
  server.on("listening", () => {
    port = (server.address() as AddressInfo).port;
  });
  return server;
}

/** Listen on 127.0.0.1 (never another interface); resolves with the bound port. */
export function listenLoopback(server: Server, port: number): Promise<number> {
  return new Promise((resolve, reject) => {
    const onError = (error: Error) => reject(error);
    server.once("error", onError);
    server.listen(port, "127.0.0.1", () => {
      server.off("error", onError);
      resolve((server.address() as AddressInfo).port);
    });
  });
}
