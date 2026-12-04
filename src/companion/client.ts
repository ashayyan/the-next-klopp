// The browser side of the local companion service (ADR 0030, BUD-01). Three calls to
// http://127.0.0.1:47600: health (no token), pairing check and the streamed chat. Every request
// carries `targetAddressSpace: "loopback"`, so Chrome's Local Network Access prompt can appear when
// the page is the https deployment; from a localhost page only CORS applies. The token goes in the
// Authorization header only, never in a URL. Loaded only by the lazy companion panel.
// App tools (BUD-03): the chat stream may carry `tool_call` lines; the panel runs them on this
// page's store and answers each with sendToolResult (POST /chat/tool-result, same token).

/** The service address; vercel.json's connect-src names it, so it never changes at runtime. */
export const BUDDY_URL = "http://127.0.0.1:47600";

let buddyUrl = BUDDY_URL;

/**
 * Walker only (src/progress/walker-hooks.ts, `?tnk-buddy=<port>`, fixtures build): talk to a test
 * service on another loopback port, so a walker case sees the chat stream line by line (page.route
 * can only fulfil a whole response). The study and Vercel builds never call it, and their CSP allows
 * only port 47600 anyway.
 */
export function setBuddyPortForWalker(port: number | null): void {
  buddyUrl = port === null ? BUDDY_URL : `http://127.0.0.1:${port}`;
}

/** The service address in use (BUDDY_URL, or the walker's test service). */
export function buddyOrigin(): string {
  return buddyUrl;
}

export interface ChatTurn {
  role: "user" | "assistant";
  content: string;
}

export type CompanionFailure =
  /** Nothing answers on the port: the service is not running (or the browser blocked loopback). */
  | "offline"
  /** The service answered but refused the token. */
  | "unpaired"
  /** The service is up but the model (Ollama) is not answering or not pulled. */
  | "model-unavailable"
  | "model-missing"
  /** The service refused the request (origin, content type) or answered something unexpected. */
  | "refused"
  /** The conversation no longer fits the service's limits (413, 400): start fresh (WR-03). */
  | "too-long"
  /** The service's rate limit (429): wait, then send again. */
  | "busy";

export class CompanionError extends Error {
  readonly reason: CompanionFailure;
  constructor(reason: CompanionFailure) {
    super(reason);
    this.name = "CompanionError";
    this.reason = reason;
  }
}

type Fetch = typeof fetch;

/** Chrome's Local Network Access hint; other browsers ignore the unknown field. */
function init(extra: RequestInit): RequestInit {
  return {
    mode: "cors",
    credentials: "omit",
    ...extra,
    targetAddressSpace: "loopback",
  } as RequestInit;
}

async function call(path: string, options: RequestInit, fetchImpl: Fetch): Promise<Response> {
  try {
    return await fetchImpl(`${buddyUrl}${path}`, init(options));
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    throw new CompanionError("offline");
  }
}

function failureOf(status: number): CompanionError {
  if (status === 401) return new CompanionError("unpaired");
  if (status === 413 || status === 400) return new CompanionError("too-long");
  if (status === 429) return new CompanionError("busy");
  return new CompanionError("refused");
}

/**
 * The service's /chat limits (companion/server.ts): at most 40 turns of 4,000 characters, in a body
 * of at most 64 KB. The body size binds first (40 x 4,000 characters is far more than 64 KB), so
 * the panel keeps a margin under it.
 */
export const CHAT_LIMITS = { turns: 40, turnChars: 4000, bodyBytes: 60_000 } as const;

const bodyBytes = (messages: ChatTurn[]) =>
  new TextEncoder().encode(JSON.stringify({ messages })).length;

/**
 * The latest turns that fit the service's limits (WR-03): blank turns dropped, a long reply cut to
 * the turn limit, then the oldest turns dropped until the count and the encoded body fit. The last
 * turn (the learner's new message) is always kept.
 */
export function fitHistory(turns: readonly ChatTurn[], limits = CHAT_LIMITS): ChatTurn[] {
  const clean = turns
    .filter((t) => t.content.trim() !== "")
    .map(({ role, content }) => ({ role, content: content.slice(0, limits.turnChars) }));
  let start = Math.max(0, clean.length - limits.turns);
  while (start < clean.length - 1 && bodyBytes(clean.slice(start)) > limits.bodyBytes) start += 1;
  return clean.slice(start);
}

/** True when the service answers /health as Libero. */
export async function checkHealth(fetchImpl: Fetch = fetch): Promise<boolean> {
  try {
    const response = await call(
      "/health",
      { method: "GET", signal: AbortSignal.timeout(2500) },
      fetchImpl,
    );
    if (!response.ok) return false;
    const body = (await response.json()) as { ok?: unknown; name?: unknown };
    return body.ok === true && body.name === "libero";
  } catch {
    return false;
  }
}

export interface PairResult {
  model: string;
  modelReachable: boolean;
}

/** Check a token with the service. Throws CompanionError ("unpaired" for a wrong token). */
export async function checkPairing(token: string, fetchImpl: Fetch = fetch): Promise<PairResult> {
  const response = await call(
    "/pair/check",
    {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: "{}",
      signal: AbortSignal.timeout(5000),
    },
    fetchImpl,
  );
  if (!response.ok) throw failureOf(response.status);
  const body = (await response.json()) as { model?: unknown; modelReachable?: unknown };
  return { model: String(body.model ?? ""), modelReachable: body.modelReachable === true };
}

/** Read an NDJSON stream into values, lines may split across chunks. */
export async function* readNdjson(stream: ReadableStream<Uint8Array>): AsyncGenerator<unknown> {
  const reader = stream.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      let newline = buffer.indexOf("\n");
      while (newline !== -1) {
        const line = buffer.slice(0, newline).trim();
        buffer = buffer.slice(newline + 1);
        if (line !== "") yield JSON.parse(line);
        newline = buffer.indexOf("\n");
      }
    }
    const rest = (buffer + decoder.decode()).trim();
    if (rest !== "") yield JSON.parse(rest);
  } finally {
    reader.releaseLock();
  }
}

/** One citation of a grounded answer (ADR 0031): a lesson step, mission, glossary term or source. */
export interface Cite {
  id: string;
  label: string;
  /** In-app route (`/learn/…`, `/watch-gym/…`) or an https source URL; null when it opens nothing. */
  href: string | null;
}

const IN_APP_HREF = /^\/(learn|watch-gym)\/[a-z0-9-]+(\?step=[a-z0-9-]+)?$/;
const CITE_ID = /^[LGWS]:[a-z0-9-]+(#[a-z0-9-]+)?$/;

/**
 * The citations of a `cites` line, checked: known id shapes only, labels capped, and a link only
 * when it is an in-app lesson or mission route or an https URL (T-24-07). At most eight.
 */
export function parseCites(items: unknown): Cite[] {
  if (!Array.isArray(items)) return [];
  const cites: Cite[] = [];
  for (const item of items.slice(0, 8)) {
    if (typeof item !== "object" || item === null) continue;
    const { id, label, href } = item as Record<string, unknown>;
    if (typeof id !== "string" || !CITE_ID.test(id)) continue;
    if (typeof label !== "string" || label.trim() === "") continue;
    let safe: string | null = null;
    if (typeof href === "string") {
      if (IN_APP_HREF.test(href)) safe = href;
      else if (/^https:\/\//.test(href)) {
        try {
          safe = new URL(href).protocol === "https:" ? href : null;
        } catch {
          safe = null;
        }
      }
    }
    cites.push({ id, label: label.slice(0, 120), href: safe });
  }
  return cites;
}

export interface StreamChatOptions {
  token: string;
  messages: ChatTurn[];
  signal: AbortSignal;
  onToken: (text: string) => void;
  /** The verified citations of a grounded answer, sent once before `done`. */
  onCites?: (cites: Cite[]) => void;
  /** A `tool_call` line, unchecked (src/companion/tools.ts parseToolCall checks it). */
  onToolCall?: (line: unknown) => void;
  fetchImpl?: Fetch;
}

/**
 * Answer one tool call of the open chat. Resolves true when the service took it; false when it
 * did not (the call timed out, the chat ended, the service is gone). Never throws.
 */
export async function sendToolResult(
  token: string,
  callId: string,
  result: unknown,
  fetchImpl: Fetch = fetch,
): Promise<boolean> {
  try {
    const response = await call(
      "/chat/tool-result",
      {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ callId, result }),
        signal: AbortSignal.timeout(5000),
      },
      fetchImpl,
    );
    await response.body?.cancel().catch(() => undefined);
    return response.ok;
  } catch {
    return false;
  }
}

/**
 * Stream one reply. Resolves "done" when the reply finished, "stopped" when the signal aborted it
 * (Stop) or the service ended it early; throws CompanionError for every other outcome.
 */
export async function streamChat(options: StreamChatOptions): Promise<"done" | "stopped"> {
  let response: Response;
  try {
    response = await call(
      "/chat",
      {
        method: "POST",
        headers: { Authorization: `Bearer ${options.token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ messages: options.messages }),
        signal: options.signal,
      },
      options.fetchImpl ?? fetch,
    );
  } catch (error) {
    if (options.signal.aborted) return "stopped";
    throw error;
  }
  if (!response.ok || response.body === null) throw failureOf(response.status);
  try {
    for await (const value of readNdjson(response.body)) {
      const line = value as { type?: unknown; text?: unknown; code?: unknown; items?: unknown };
      if (line.type === "token" && typeof line.text === "string") options.onToken(line.text);
      else if (line.type === "cites") options.onCites?.(parseCites(line.items));
      else if (line.type === "tool_call") options.onToolCall?.(line);
      else if (line.type === "done") return "done";
      else if (line.type === "error") {
        throw new CompanionError(
          line.code === "model-missing" ? "model-missing" : "model-unavailable",
        );
      }
    }
  } catch (error) {
    if (options.signal.aborted) return "stopped";
    if (error instanceof CompanionError) throw error;
    throw new CompanionError("offline");
  }
  return "stopped";
}
