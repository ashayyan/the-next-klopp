// A stand-in for Ollama (ADR 0030, CONTEXT D-02), so tests, the walker and CI never need the real
// model. It answers `/api/version`, `/api/tags`, a streamed `/api/chat` in Ollama's NDJSON shape, a
// non-streamed `/api/chat` (structured outputs, ADR 0031) from a `respond` function, and
// `/api/embed` with deterministic bag-of-words vectors; a request with `tools` gets the tool calls of
// `respondTools` (BUD-03). It records every chat request, can hang after its tokens (for Stop and
// abort tests) and counts the requests a client closed before the end.

//   node companion/test/mock-ollama.ts [port]   runs it by hand (default port 11435)
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { pathToFileURL } from "node:url";

export interface MockOllamaMode {
  /** The pieces of every reply, in order. */
  tokens: string[];
  /** Pause before each piece, in ms. */
  delayMs: number;
  /** Keep the stream open after the last piece and never send `done`. */
  hang: boolean;
  /** Answer /api/chat with this status and an error body instead of a stream. */
  status: number;
  /** Refuse a request that carries `think` with 400, like a model without the thinking switch. */
  refuseThink: boolean;
  /** The content of a non-streamed reply (`stream: false`), from the request. */
  respond: (request: MockChatRequest) => string;
  /** Answer /api/embed with this status instead of vectors. */
  embedStatus: number;
  /**
   * The tool calls of a non-streamed request that offers `tools` (the app-tools router, BUD-03);
   * an empty list answers with the text "NONE", like a model that picked no tool.
   */
  respondTools: (request: MockChatRequest) => { name: string; arguments: unknown }[];
}

export interface MockChatRequest {
  model: string;
  messages: { role: string; content: string }[];
  think?: boolean;
  stream?: boolean;
  format?: unknown;
  tools?: { function: { name: string } }[];
}

/** Dimensions of the mock embedding. */
export const MOCK_DIMS = 64;

/** Deterministic bag-of-words vector: each lower-case word adds 1 to a hashed slot. */
export function mockVector(text: string): number[] {
  const v = new Array<number>(MOCK_DIMS).fill(0);
  for (const word of text.toLowerCase().match(/[a-z0-9]+/g) ?? []) {
    let h = 2166136261;
    for (let i = 0; i < word.length; i += 1) h = Math.imul(h ^ word.charCodeAt(i), 16777619);
    const slot = (h >>> 0) % MOCK_DIMS;
    v[slot] = (v[slot] ?? 0) + 1;
  }
  return v;
}

export interface MockOllama {
  url: string;
  port: number;
  /** The parsed body of every /api/chat request. */
  requests: MockChatRequest[];
  /** How many /api/embed requests arrived. */
  embedCalls(): number;
  /** How many chat streams the client closed before the end. */
  aborts(): number;
  setMode(mode: Partial<MockOllamaMode>): void;
  close(): Promise<void>;
}

export const MOCK_TOKENS = ["Hi, ", "I'm ", "Libero, ", "your ", "study ", "buddy."];

export async function startMockOllama(
  mode: Partial<MockOllamaMode> = {},
  port = 0,
): Promise<MockOllama> {
  let current: MockOllamaMode = {
    tokens: MOCK_TOKENS,
    delayMs: 5,
    hang: false,
    status: 200,
    refuseThink: false,
    respond: () => JSON.stringify({ mode: "decline", sentences: [] }),
    embedStatus: 200,
    respondTools: () => [],
    ...mode,
  };
  const requests: MockOllama["requests"] = [];
  let aborted = 0;
  let embeds = 0;

  const server: Server = createServer((req, res) => {
    const path = new URL(req.url ?? "/", "http://127.0.0.1").pathname;
    if (req.method === "GET" && path === "/api/version") {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ version: "0.0.0-mock" }));
      return;
    }
    if (req.method === "GET" && path === "/api/tags") {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ models: [{ name: "gemma4:12b" }] }));
      return;
    }
    if (req.method === "POST" && path === "/api/embed") {
      const parts: Buffer[] = [];
      req.on("data", (chunk: Buffer) => parts.push(chunk));
      req.on("end", () => {
        embeds += 1;
        if (current.embedStatus !== 200) {
          res.writeHead(current.embedStatus, { "Content-Type": "application/json" });
          res.end(JSON.stringify({ error: `mock status ${current.embedStatus}` }));
          return;
        }
        const body = JSON.parse(Buffer.concat(parts).toString("utf8")) as { input: string[] };
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ embeddings: body.input.map(mockVector) }));
      });
      return;
    }
    if (req.method !== "POST" || path !== "/api/chat") {
      res.writeHead(404);
      res.end();
      return;
    }
    const parts: Buffer[] = [];
    req.on("data", (chunk: Buffer) => parts.push(chunk));
    req.on("end", () => {
      const body = JSON.parse(Buffer.concat(parts).toString("utf8")) as MockOllama["requests"][0];
      requests.push(body);
      const { tokens, delayMs, hang, status, refuseThink } = current;
      if (refuseThink && "think" in body) {
        res.writeHead(400, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ error: `"${body.model}" does not support thinking` }));
        return;
      }
      if (status !== 200) {
        res.writeHead(status, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ error: `mock status ${status}` }));
        return;
      }
      if (body.stream === false && Array.isArray(body.tools)) {
        const calls = current.respondTools(body);
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(
          JSON.stringify({
            model: body.model,
            message: {
              role: "assistant",
              content: calls.length === 0 ? "NONE" : "",
              ...(calls.length === 0
                ? {}
                : {
                    tool_calls: calls.map((c, i) => ({
                      id: `call_${i}`,
                      function: { index: i, name: c.name, arguments: c.arguments },
                    })),
                  }),
            },
            done: true,
          }),
        );
        return;
      }
      if (body.stream === false) {
        res.writeHead(200, { "Content-Type": "application/json" });

        res.end(
          JSON.stringify({
            model: body.model,
            message: { role: "assistant", content: current.respond(body) },
            done: true,
          }),
        );
        return;
      }
      let finished = false;
      let closed = false;
      res.on("close", () => {
        closed = true;
        if (!finished) aborted += 1;
      });
      res.writeHead(200, { "Content-Type": "application/x-ndjson" });
      const line = (value: unknown) => res.write(`${JSON.stringify(value)}\n`);
      const created_at = new Date(0).toISOString();
      (async () => {
        for (const content of tokens) {
          await new Promise((r) => setTimeout(r, delayMs));
          if (closed) return;
          line({
            model: body.model,
            created_at,
            message: { role: "assistant", content },
            done: false,
          });
        }
        if (hang || closed) return;
        line({
          model: body.model,
          created_at,
          message: { role: "assistant", content: "" },
          done: true,
          done_reason: "stop",
        });
        finished = true;
        res.end();
      })();
    });
  });

  await new Promise<void>((resolve) => server.listen(port, "127.0.0.1", resolve));
  const bound = (server.address() as AddressInfo).port;
  return {
    url: `http://127.0.0.1:${bound}`,
    port: bound,
    requests,
    aborts: () => aborted,
    embedCalls: () => embeds,
    setMode(next) {
      current = { ...current, ...next };
    },
    close: () =>
      new Promise<void>((resolve) => {
        server.closeAllConnections();
        server.close(() => resolve());
      }),
  };
}

const entry = process.argv[1];
if (entry !== undefined && import.meta.url === pathToFileURL(entry).href) {
  const port = Number(process.argv[2] ?? 11435);
  startMockOllama({ delayMs: 60 }, port).then((mock) => {
    process.stdout.write(`mock-ollama listening on ${mock.url}\n`);
  });
}
