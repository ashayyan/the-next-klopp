// A stand-in for Ollama (ADR 0030, CONTEXT D-02), so tests, the walker and CI never need the real
// model. It answers `/api/version`, `/api/tags` and a streamed `/api/chat` in Ollama's NDJSON shape,
// records every chat request, can hang after its tokens (for Stop and abort tests) and counts the
// requests a client closed before the end.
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
}

export interface MockOllama {
  url: string;
  port: number;
  /** The parsed body of every /api/chat request. */
  requests: {
    model: string;
    messages: { role: string; content: string }[];
    think?: boolean;
    stream?: boolean;
  }[];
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
    ...mode,
  };
  const requests: MockOllama["requests"] = [];
  let aborted = 0;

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
