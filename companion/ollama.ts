// The model side of the companion (ADR 0030, CONTEXT D-02): Ollama's `POST /api/chat`, streamed as
// NDJSON, read line by line and yielded as text pieces. An AbortSignal stops the upstream request,
// which is how Stop (and later barge-in) ends a reply. Dependency-free: global fetch only.

export type ChatRole = "system" | "user" | "assistant";

export interface ChatMessage {
  role: ChatRole;
  content: string;
}

export type ModelErrorCode = "model-unavailable" | "model-missing" | "model-error";

/** A failure of the model side, with a code the browser can turn into a calm line. */
export class ModelError extends Error {
  readonly code: ModelErrorCode;
  constructor(code: ModelErrorCode, message: string) {
    super(message);
    this.name = "ModelError";
    this.code = code;
  }
}

/** Longest single NDJSON line accepted from the model (a runaway line is an error, not a memory leak). */
const MAX_LINE = 1024 * 1024;

/**
 * Parse an NDJSON byte stream into values. Lines may arrive split across chunks; blank lines are
 * skipped; a line that is not JSON is an error.
 */
export async function* ndjsonLines(body: AsyncIterable<Uint8Array>): AsyncGenerator<unknown> {
  const decoder = new TextDecoder();
  let buffer = "";
  for await (const chunk of body) {
    buffer += decoder.decode(chunk, { stream: true });
    let newline = buffer.indexOf("\n");
    while (newline !== -1) {
      const line = buffer.slice(0, newline).trim();
      buffer = buffer.slice(newline + 1);
      if (line !== "") yield JSON.parse(line);
      newline = buffer.indexOf("\n");
    }
    if (buffer.length > MAX_LINE) throw new ModelError("model-error", "NDJSON line too long");
  }
  const rest = (buffer + decoder.decode()).trim();
  if (rest !== "") yield JSON.parse(rest);
}

function isAbort(error: unknown): boolean {
  return error instanceof Error && (error.name === "AbortError" || error.name === "TimeoutError");
}

export interface StreamChatOptions {
  host: string;
  model: string;
  messages: ChatMessage[];
  signal: AbortSignal;
  /** How long the model stays loaded after the reply (Ollama `keep_alive`). */
  keepAlive?: string;
  fetchImpl?: typeof fetch;
}

interface OllamaChunk {
  message?: { content?: unknown };
  done?: unknown;
  error?: unknown;
}

/**
 * Stream one reply as text pieces. Throws ModelError when Ollama cannot be reached, does not have
 * the model or reports an error; an abort ends the generator quietly with an AbortError.
 */
export async function* streamChat(options: StreamChatOptions): AsyncGenerator<string> {
  const doFetch = options.fetchImpl ?? fetch;
  const request = (think: boolean) =>
    doFetch(`${options.host}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: options.model,
        messages: options.messages,
        stream: true,
        // No hidden reasoning before the reply: on gemma4:12b it moved the first word from about
        // 0.1 s to 4-18 s (measured 2026-12-04), and the learner sees nothing while it runs.
        ...(think ? {} : { think: false }),
        keep_alive: options.keepAlive ?? "10m",
      }),
      signal: options.signal,
    });
  let response: Response;
  try {
    response = await request(false);
    // A model without the thinking switch may refuse the field: ask once more without it.
    if (response.status === 400) {
      const text = await response.text().catch(() => "");
      response = /think/i.test(text) ? await request(true) : new Response(text, { status: 400 });
    }
  } catch (error) {
    if (isAbort(error)) throw error;
    throw new ModelError("model-unavailable", "Ollama could not be reached");
  }
  if (!response.ok || response.body === null) {
    // Ollama answers 404 with "model ... not found" when the model is not pulled.
    await response.body?.cancel().catch(() => undefined);
    throw new ModelError(
      response.status === 404 ? "model-missing" : "model-error",
      `Ollama answered ${response.status}`,
    );
  }
  for await (const value of ndjsonLines(response.body as unknown as AsyncIterable<Uint8Array>)) {
    const chunk = value as OllamaChunk;
    if (typeof chunk.error === "string") throw new ModelError("model-error", chunk.error);
    const content = chunk.message?.content;
    if (typeof content === "string" && content !== "") yield content;
    if (chunk.done === true) return;
  }
}

export interface CompleteOptions {
  host: string;
  model: string;
  messages: ChatMessage[];
  signal: AbortSignal;
  /** A JSON schema the reply must follow (Ollama structured outputs). */
  format: Record<string, unknown>;
  /** Sampling options (temperature, seed, num_ctx). */
  options?: Record<string, unknown>;
  keepAlive?: string;
  fetchImpl?: typeof fetch;
}

/**
 * One whole reply, not streamed, constrained to a JSON schema (ADR 0031): grounded answers are
 * checked before the learner sees a word, so there is nothing to stream until the verifier is done.
 * Same error and abort behaviour as streamChat.
 */
export async function complete(options: CompleteOptions): Promise<string> {
  const doFetch = options.fetchImpl ?? fetch;
  const request = (think: boolean) =>
    doFetch(`${options.host}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: options.model,
        messages: options.messages,
        stream: false,
        format: options.format,
        ...(think ? {} : { think: false }),
        options: options.options,
        keep_alive: options.keepAlive ?? "10m",
      }),
      signal: options.signal,
    });
  let response: Response;
  try {
    response = await request(false);
    if (response.status === 400) {
      const text = await response.text().catch(() => "");
      response = /think/i.test(text) ? await request(true) : new Response(text, { status: 400 });
    }
  } catch (error) {
    if (isAbort(error)) throw error;
    throw new ModelError("model-unavailable", "Ollama could not be reached");
  }
  if (!response.ok) {
    await response.body?.cancel().catch(() => undefined);
    throw new ModelError(
      response.status === 404 ? "model-missing" : "model-error",
      `Ollama answered ${response.status}`,
    );
  }
  let body: OllamaChunk;
  try {
    body = (await response.json()) as OllamaChunk;
  } catch (error) {
    if (isAbort(error)) throw error;
    throw new ModelError("model-error", "Ollama sent a reply that is not JSON");
  }
  if (typeof body.error === "string") throw new ModelError("model-error", body.error);
  const content = body.message?.content;
  return typeof content === "string" ? content : "";
}

/** True when Ollama answers `/api/version` within `timeoutMs`. */
export async function modelReachable(
  host: string,
  timeoutMs = 1500,
  fetchImpl: typeof fetch = fetch,
): Promise<boolean> {
  try {
    const response = await fetchImpl(`${host}/api/version`, {
      signal: AbortSignal.timeout(timeoutMs),
    });
    await response.body?.cancel().catch(() => undefined);
    return response.ok;
  } catch {
    return false;
  }
}

/** True when `/api/tags` lists the model (with or without the `:latest` tag); null when Ollama is down. */
export async function modelInstalled(
  host: string,
  model: string,
  fetchImpl: typeof fetch = fetch,
): Promise<boolean | null> {
  try {
    const response = await fetchImpl(`${host}/api/tags`, { signal: AbortSignal.timeout(3000) });
    if (!response.ok) return null;
    const body = (await response.json()) as { models?: { name?: unknown }[] };
    const names = (body.models ?? []).map((m) => String(m.name ?? ""));
    const wanted = model.includes(":") ? model : `${model}:latest`;
    return names.includes(wanted) || names.includes(model);
  } catch {
    return null;
  }
}
