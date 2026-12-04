// The router's model call (BUD-03): Ollama `POST /api/chat` with `tools`, not streamed, at
// temperature 0. Only the tool calls are used; the reply's own text is never shown. Same error and
// abort behaviour as companion/ollama.ts (ModelError codes, AbortError passes through).
import { ModelError } from "../ollama.ts";

export interface RouterMessage {
  role: "system" | "user" | "assistant" | "tool";
  content: string;
  tool_calls?: { function: { name: string; arguments: Record<string, unknown> } }[];
  tool_name?: string;
}

export interface RawToolCall {
  name: string;
  arguments: unknown;
}

export interface RouteOptions {
  host: string;
  model: string;
  messages: RouterMessage[];
  tools: Record<string, unknown>[];
  signal: AbortSignal;
  fetchImpl?: typeof fetch;
}

/** The same context size as the answer call: Ollama reloads the model when num_ctx changes. */
export const ROUTER_OPTIONS = { temperature: 0, seed: 7, num_ctx: 8192 } as const;

const isAbort = (error: unknown) =>
  error instanceof Error && (error.name === "AbortError" || error.name === "TimeoutError");

/** The tool calls the model chose (empty when it chose none). */
export async function chooseTools(options: RouteOptions): Promise<RawToolCall[]> {
  const doFetch = options.fetchImpl ?? fetch;
  const request = (think: boolean) =>
    doFetch(`${options.host}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: options.model,
        messages: options.messages,
        tools: options.tools,
        stream: false,
        ...(think ? {} : { think: false }),
        options: ROUTER_OPTIONS,
        keep_alive: "10m",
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
  let body: { message?: { tool_calls?: unknown }; error?: unknown };
  try {
    body = (await response.json()) as typeof body;
  } catch (error) {
    if (isAbort(error)) throw error;
    throw new ModelError("model-error", "Ollama sent a reply that is not JSON");
  }
  if (typeof body.error === "string") throw new ModelError("model-error", body.error);
  const calls = body.message?.tool_calls;
  if (!Array.isArray(calls)) return [];
  const out: RawToolCall[] = [];
  for (const call of calls.slice(0, 4)) {
    const fn = (call as { function?: { name?: unknown; arguments?: unknown } })?.function;
    if (typeof fn?.name === "string") out.push({ name: fn.name, arguments: fn.arguments ?? {} });
  }
  return out;
}
