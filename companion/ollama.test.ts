// NDJSON parsing and the Ollama stream, against the mock model (ADR 0030, CONTEXT D-02, D-08).
import { afterEach, describe, expect, it } from "vitest";
import { ModelError, modelInstalled, modelReachable, ndjsonLines, streamChat } from "./ollama.ts";
import { MOCK_TOKENS, type MockOllama, startMockOllama } from "./test/mock-ollama.ts";

const enc = new TextEncoder();
async function* chunks(...parts: string[]): AsyncGenerator<Uint8Array> {
  for (const part of parts) yield enc.encode(part);
}
async function collect<T>(gen: AsyncIterable<T>): Promise<T[]> {
  const out: T[] = [];
  for await (const value of gen) out.push(value);
  return out;
}

describe("ndjsonLines", () => {
  it("joins lines split across chunks and skips blank lines", async () => {
    const values = await collect(ndjsonLines(chunks('{"a":1}\n{"b"', ":2}\n\n", '{"c":3}')));
    expect(values).toEqual([{ a: 1 }, { b: 2 }, { c: 3 }]);
  });

  it("decodes a multi-byte character split across chunks", async () => {
    const bytes = enc.encode('{"t":"é"}\n');
    const values = await collect(
      ndjsonLines(
        (async function* () {
          yield bytes.slice(0, 7);
          yield bytes.slice(7);
        })(),
      ),
    );
    expect(values).toEqual([{ t: "é" }]);
  });

  it("throws on a line that is not JSON", async () => {
    await expect(collect(ndjsonLines(chunks("nope\n")))).rejects.toThrow();
  });
});

let mock: MockOllama | null = null;
afterEach(async () => {
  await mock?.close();
  mock = null;
});

describe("streamChat against the mock model", () => {
  it("yields the pieces in order and sends stream: true with the model", async () => {
    mock = await startMockOllama({ delayMs: 1 });
    const pieces = await collect(
      streamChat({
        host: mock.url,
        model: "gemma4:12b",
        messages: [{ role: "user", content: "Hi" }],
        signal: new AbortController().signal,
      }),
    );
    expect(pieces).toEqual(MOCK_TOKENS);
    expect(mock.requests[0]?.model).toBe("gemma4:12b");
    expect(mock.requests[0]?.stream).toBe(true);
    expect(mock.requests[0]?.think).toBe(false);
  });

  it("asks once more without think when the model refuses the thinking switch", async () => {
    mock = await startMockOllama({ delayMs: 1, refuseThink: true });
    const pieces = await collect(
      streamChat({
        host: mock.url,
        model: "plain:1b",
        messages: [{ role: "user", content: "Hi" }],
        signal: new AbortController().signal,
      }),
    );
    expect(pieces).toEqual(MOCK_TOKENS);
    expect(mock.requests.map((r) => "think" in r)).toEqual([true, false]);
  });

  it("stops the upstream request when the signal aborts", async () => {
    mock = await startMockOllama({ delayMs: 1, hang: true });
    const controller = new AbortController();
    const seen: string[] = [];
    await expect(
      (async () => {
        for await (const piece of streamChat({
          host: mock?.url ?? "",
          model: "m",
          messages: [{ role: "user", content: "Hi" }],
          signal: controller.signal,
        })) {
          seen.push(piece);
          if (seen.length === 2) controller.abort();
        }
      })(),
    ).rejects.toMatchObject({ name: "AbortError" });
    await expect.poll(() => mock?.aborts(), { timeout: 2000 }).toBe(1);
  });

  it("maps a 404 to model-missing and an unreachable host to model-unavailable", async () => {
    mock = await startMockOllama({ status: 404 });
    const run = (host: string) =>
      collect(
        streamChat({
          host,
          model: "m",
          messages: [{ role: "user", content: "Hi" }],
          signal: new AbortController().signal,
        }),
      );
    await expect(run(mock.url)).rejects.toMatchObject({ code: "model-missing" });
    await expect(run("http://127.0.0.1:9")).rejects.toBeInstanceOf(ModelError);
    await expect(run("http://127.0.0.1:9")).rejects.toMatchObject({ code: "model-unavailable" });
  });

  it("reports reachability and the installed model", async () => {
    mock = await startMockOllama();
    expect(await modelReachable(mock.url)).toBe(true);
    expect(await modelInstalled(mock.url, "gemma4:12b")).toBe(true);
    expect(await modelInstalled(mock.url, "other:1b")).toBe(false);
    expect(await modelReachable("http://127.0.0.1:9", 500)).toBe(false);
    expect(await modelInstalled("http://127.0.0.1:9", "gemma4:12b")).toBeNull();
  });
});
