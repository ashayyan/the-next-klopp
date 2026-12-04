// @vitest-environment node
// The browser client of the companion (ADR 0030, BUD-01): the loopback hint, the token only in the
// header, NDJSON streaming, Stop and the failure mapping. A fake fetch stands in for the service.
import { describe, expect, it } from "vitest";
import {
  BUDDY_URL,
  CHAT_LIMITS,
  CompanionError,
  checkHealth,
  checkPairing,
  fitHistory,
  parseCites,
  readNdjson,
  streamChat,
} from "./client.ts";

const TOKEN = "t".repeat(43);

function ndjsonResponse(lines: unknown[], { hang = false } = {}): Response {
  const enc = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      const text = lines.map((l) => `${JSON.stringify(l)}\n`).join("");
      // Split mid-line to prove the reader joins chunks.
      controller.enqueue(enc.encode(text.slice(0, 7)));
      controller.enqueue(enc.encode(text.slice(7)));
      if (!hang) controller.close();
    },
  });
  return new Response(body, { status: 200, headers: { "Content-Type": "application/x-ndjson" } });
}

interface Seen {
  url: string;
  init: RequestInit & { targetAddressSpace?: string };
}

function fakeFetch(reply: (seen: Seen) => Response | Promise<Response>) {
  const calls: Seen[] = [];
  const impl = (async (url: string, init: RequestInit) => {
    const seen = { url, init };
    calls.push(seen);
    if (init.signal?.aborted) throw new DOMException("aborted", "AbortError");
    return reply(seen);
  }) as unknown as typeof fetch;
  return { impl, calls };
}

describe("companion client", () => {
  it("talks to 127.0.0.1:47600 with the loopback hint and no credentials", async () => {
    const { impl, calls } = fakeFetch(() =>
      Response.json({ ok: true, name: "libero", version: "0.1.0" }),
    );
    expect(await checkHealth(impl)).toBe(true);
    expect(calls[0]?.url).toBe(`${BUDDY_URL}/health`);
    expect(BUDDY_URL).toBe("http://127.0.0.1:47600");
    expect(calls[0]?.init.targetAddressSpace).toBe("loopback");
    expect(calls[0]?.init.credentials).toBe("omit");
  });

  it("reports offline when nothing answers", async () => {
    const { impl } = fakeFetch(() => {
      throw new TypeError("Failed to fetch");
    });
    expect(await checkHealth(impl)).toBe(false);
    await expect(checkPairing(TOKEN, impl)).rejects.toMatchObject({ reason: "offline" });
  });

  it("sends the token in the Authorization header only, never the URL", async () => {
    const { impl, calls } = fakeFetch(() =>
      Response.json({ ok: true, model: "gemma4:12b", modelReachable: true }),
    );
    expect(await checkPairing(TOKEN, impl)).toEqual({ model: "gemma4:12b", modelReachable: true });
    expect(calls[0]?.url).not.toContain(TOKEN);
    const headers = (calls[0]?.init.headers ?? {}) as Record<string, string>;
    expect(headers.Authorization).toBe(`Bearer ${TOKEN}`);
  });

  it("maps 401 to unpaired", async () => {
    const { impl } = fakeFetch(() => Response.json({ ok: false, error: "token" }, { status: 401 }));
    await expect(checkPairing(TOKEN, impl)).rejects.toBeInstanceOf(CompanionError);
    await expect(checkPairing(TOKEN, impl)).rejects.toMatchObject({ reason: "unpaired" });
  });

  it("streams tokens in order and resolves done", async () => {
    const { impl, calls } = fakeFetch(() =>
      ndjsonResponse([
        { type: "token", text: "Hi, " },
        { type: "token", text: "I'm Libero." },
        { type: "done" },
      ]),
    );
    const got: string[] = [];
    const result = await streamChat({
      token: TOKEN,
      messages: [{ role: "user", content: "Hi" }],
      signal: new AbortController().signal,
      onToken: (t) => got.push(t),
      fetchImpl: impl,
    });
    expect(result).toBe("done");
    expect(got).toEqual(["Hi, ", "I'm Libero."]);
    expect(JSON.parse(String(calls[0]?.init.body))).toEqual({
      messages: [{ role: "user", content: "Hi" }],
    });
  });

  it("maps an error line to the model failure", async () => {
    const { impl } = fakeFetch(() => ndjsonResponse([{ type: "error", code: "model-missing" }]));
    await expect(
      streamChat({
        token: TOKEN,
        messages: [{ role: "user", content: "Hi" }],
        signal: new AbortController().signal,
        onToken: () => undefined,
        fetchImpl: impl,
      }),
    ).rejects.toMatchObject({ reason: "model-missing" });
  });

  it("resolves stopped when the signal aborts", async () => {
    const controller = new AbortController();
    controller.abort();
    const { impl } = fakeFetch(() => ndjsonResponse([]));
    expect(
      await streamChat({
        token: TOKEN,
        messages: [{ role: "user", content: "Hi" }],
        signal: controller.signal,
        onToken: () => undefined,
        fetchImpl: impl,
      }),
    ).toBe("stopped");
  });

  it("readNdjson joins split lines", async () => {
    const out: unknown[] = [];
    const response = ndjsonResponse([{ a: 1 }, { b: 2 }]);
    for await (const v of readNdjson(response.body as ReadableStream<Uint8Array>)) out.push(v);
    expect(out).toEqual([{ a: 1 }, { b: 2 }]);
  });
});

describe("citations (ADR 0031)", () => {
  it("hands the cites line to onCites before done", async () => {
    const { impl } = fakeFetch(() =>
      ndjsonResponse([
        { type: "token", text: "Eleven metres." },
        {
          type: "cites",
          items: [
            {
              id: "L:pitch-markings#reveal-penalty-mark",
              label: "Pitch markings · The mark",
              href: "/learn/pitch-markings?step=reveal-penalty-mark",
            },
          ],
        },
        { type: "done" },
      ]),
    );
    const seen: unknown[] = [];
    const result = await streamChat({
      token: TOKEN,
      messages: [{ role: "user", content: "Penalty mark?" }],
      signal: new AbortController().signal,
      onToken: () => undefined,
      onCites: (cites) => seen.push(cites),
      fetchImpl: impl,
    });
    expect(result).toBe("done");
    expect(seen).toEqual([
      [
        {
          id: "L:pitch-markings#reveal-penalty-mark",
          label: "Pitch markings · The mark",
          href: "/learn/pitch-markings?step=reveal-penalty-mark",
        },
      ],
    ]);
  });

  it("keeps only safe links: in-app lesson and mission routes or https", () => {
    const cites = parseCites([
      { id: "L:a#b", label: "Lesson", href: "/learn/a?step=b" },
      { id: "W:wg1-x", label: "Mission", href: "/watch-gym/wg1-x" },
      { id: "S:src-x", label: "Source", href: "https://example.org/page" },
      { id: "S:src-y", label: "Insecure", href: "http://example.org" },
      { id: "G:term", label: "Script", href: "javascript:alert(1)" },
      { id: "G:other", label: "Elsewhere", href: "/progress" },
      { id: "L:a#b", label: "Protocol-relative", href: "//evil.example/learn/a" },
    ]);
    expect(cites.map((c) => c.href)).toEqual([
      "/learn/a?step=b",
      "/watch-gym/wg1-x",
      "https://example.org/page",
      null,
      null,
      null,
      null,
    ]);
  });

  it("drops malformed items and caps the list at eight", () => {
    expect(parseCites("nope")).toEqual([]);
    expect(parseCites([{ id: "bad id", label: "x" }, { id: "L:a#b", label: "" }, null])).toEqual(
      [],
    );
    const many = Array.from({ length: 12 }, (_, i) => ({
      id: `G:t${i}`,
      label: `T${i}`,
      href: null,
    }));
    expect(parseCites(many)).toHaveLength(8);
  });
});

describe("history that fits the service (WR-03)", () => {
  const bytes = (messages: unknown) =>
    new TextEncoder().encode(JSON.stringify({ messages })).length;

  it("keeps a long Arabic conversation under the service's 64 KB body limit", () => {
    const turns = Array.from({ length: 39 }, (_, i) => ({
      role: i % 2 === 0 ? ("user" as const) : ("assistant" as const),
      content: "ب".repeat(4000),
    }));
    turns.push({ role: "user", content: "ما هو التسلل؟" });
    const sent = fitHistory(turns);
    expect(bytes(sent)).toBeLessThanOrEqual(CHAT_LIMITS.bodyBytes);
    expect(bytes(sent)).toBeLessThan(64 * 1024);
    expect(sent.at(-1)).toEqual({ role: "user", content: "ما هو التسلل؟" });
    expect(sent.length).toBeGreaterThan(1);
  });

  it("cuts a long reply to the per-turn limit and never sends more than 40 turns", () => {
    const long = { role: "assistant" as const, content: "x".repeat(6000) };
    const sent = fitHistory([
      { role: "user", content: "plan" },
      long,
      { role: "user", content: "and?" },
    ]);
    expect(sent[1]?.content).toHaveLength(CHAT_LIMITS.turnChars);
    const many = Array.from({ length: 60 }, () => ({ role: "user" as const, content: "a" }));
    expect(fitHistory(many)).toHaveLength(40);
  });

  it("maps 413 and 400 to too-long and 429 to busy, never to a plain refusal", async () => {
    for (const [status, reason] of [
      [413, "too-long"],
      [400, "too-long"],
      [429, "busy"],
      [403, "refused"],
    ] as const) {
      const { impl } = fakeFetch(() => Response.json({ ok: false }, { status }));
      await expect(
        streamChat({
          token: TOKEN,
          messages: [{ role: "user", content: "Hi" }],
          signal: new AbortController().signal,
          onToken: () => undefined,
          fetchImpl: impl,
        }),
      ).rejects.toMatchObject({ reason });
    }
  });
});
