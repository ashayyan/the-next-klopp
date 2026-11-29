// @vitest-environment node
// The dev and preview feedback endpoint (06-04, T-06-18..T-06-21): driven with fake requests and
// responses against a temp folder. No server, no network.
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import type { IncomingMessage, ServerResponse } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Readable } from "node:stream";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  FEEDBACK_PATH,
  feedbackDir,
  feedbackHandler,
  feedbackPlugin,
  MAX_BODY_BYTES,
  MAX_FILE_BYTES,
  monthFile,
} from "./plugin.ts";

const PORT = 4174;
const NOW = new Date("2026-12-10T09:00:00.000Z");

const record = {
  createdAt: "2026-12-10T09:00:00.000Z",
  route: "/learn/fx-pitch-tools",
  lessonId: "fx-pitch-tools",
  stepId: "see-the-pitch",
  stage: "see",
  focus: false,
  theme: "system",
  viewportWidth: 1280,
  appVersion: "0.0.0",
  note: "The grid lines confuse me.",
};

interface Call {
  method?: string;
  address?: string;
  host?: string;
  origin?: string;
  type?: string | null;
  body?: string;
  length?: number;
}

let dir: string;
let logs: string[];

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "tnk-feedback-test-"));
  logs = [];
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

/** Run the handler on a fake request; resolves with the status and whether `next` was called. */
async function call(options: Call = {}) {
  const body = options.body ?? JSON.stringify(record);
  const req = Object.assign(Readable.from([Buffer.from(body)]), {
    method: options.method ?? "POST",
    headers: {
      host: options.host ?? `localhost:${PORT}`,
      ...(options.origin === undefined ? {} : { origin: options.origin }),
      ...(options.type === null ? {} : { "content-type": options.type ?? "application/json" }),
      ...(options.length === undefined ? {} : { "content-length": String(options.length) }),
    },
    socket: { remoteAddress: options.address ?? "127.0.0.1" },
  }) as unknown as IncomingMessage;
  let status = 0;
  let nextCalled = false;
  const finished = new Promise<void>((resolve) => {
    const res = {
      statusCode: 0,
      writableEnded: false,
      end(this: { statusCode: number; writableEnded: boolean }) {
        status = this.statusCode;
        this.writableEnded = true;
        resolve();
      },
    } as unknown as ServerResponse;
    const handler = feedbackHandler({
      dir,
      port: () => PORT,
      now: () => NOW,
      log: (line) => logs.push(line),
    });
    handler(req, res, () => {
      nextCalled = true;
      resolve();
    });
  });
  await finished;
  return { status, nextCalled, destroyed: req.destroyed };
}

const files = () => (existsSync(dir) ? readdirSync(dir) : []);
const month = () => join(dir, "2026-12.jsonl");

describe("feedback endpoint: accepted", () => {
  it("appends one line and answers 204 for a loopback POST with no Origin", async () => {
    const result = await call();
    expect(result.status).toBe(204);
    expect(files()).toEqual(["2026-12.jsonl"]);
    const lines = readFileSync(month(), "utf8").split("\n").filter(Boolean);
    expect(lines).toHaveLength(1);
    expect(JSON.parse(lines[0] ?? "")).toEqual(record);
    expect(logs).toEqual([
      "feedback: saved a note from /learn/fx-pitch-tools (step see-the-pitch) to feedback/2026-12.jsonl.",
    ]);
  });

  it("logs a shell page note without a step", async () => {
    const { stepId: _s, lessonId: _l, stage: _g, ...shell } = record;
    await call({ body: JSON.stringify({ ...shell, route: "/tracks" }) });
    expect(logs).toEqual(["feedback: saved a note from /tracks to feedback/2026-12.jsonl."]);
  });

  it.each(["::1", "::ffff:127.0.0.1"])("accepts the loopback address %s", async (address) => {
    expect((await call({ address })).status).toBe(204);
  });

  it("accepts Host 127.0.0.1, a same-host Origin and a charset on the content type", async () => {
    const result = await call({
      host: `127.0.0.1:${PORT}`,
      origin: `http://127.0.0.1:${PORT}`,
      type: "application/json; charset=utf-8",
    });
    expect(result.status).toBe(204);
  });

  it("keeps a note with a newline on one escaped line", async () => {
    await call({ body: JSON.stringify({ ...record, note: "line one\nline two" }) });
    const text = readFileSync(month(), "utf8");
    expect(text.split("\n").filter(Boolean)).toHaveLength(1);
    expect(text).toContain("line one\\nline two");
  });

  it("builds the file name from the server clock, never from the request", async () => {
    await call({
      body: JSON.stringify({
        ...record,
        route: "../../evil",
        createdAt: "1999-01-01T00:00:00.000Z",
      }),
    });
    expect(files()).toEqual(["2026-12.jsonl"]);
    expect(monthFile(dir, "../x")).toBeNull();
    expect(monthFile(dir, "2026-12")).toBe(month());
  });

  it("creates the folder when it is missing", async () => {
    rmSync(dir, { recursive: true, force: true });
    expect((await call()).status).toBe(204);
    expect(existsSync(month())).toBe(true);
  });
});

describe("feedbackDir (WR-C04)", () => {
  it("uses the named folder, and <root>/feedback for an unset, empty or blank one", () => {
    const root = join(tmpdir(), "tnk-root");
    const fallback = join(root, "feedback");
    expect(feedbackDir(root, "/some/walker/dir")).toBe("/some/walker/dir");
    expect(feedbackDir(root, undefined)).toBe(fallback);
    expect(feedbackDir(root, "")).toBe(fallback);
    expect(feedbackDir(root, "   ")).toBe(fallback);
  });
});

describe("feedback endpoint: refused", () => {
  it("answers 403 for a remote address and says why", async () => {
    const result = await call({ address: "192.168.1.5" });
    expect(result.status).toBe(403);
    expect(logs).toEqual([
      "feedback: refused a note from 192.168.1.5: only this computer can write notes.",
    ]);
    expect(files()).toEqual([]);
  });

  it("answers 403 for a rebinding Host", async () => {
    expect((await call({ host: `evil.example:${PORT}` })).status).toBe(403);
    expect((await call({ host: "localhost:5173" })).status).toBe(403);
    expect((await call({ host: "localhost" })).status).toBe(403);
    expect(files()).toEqual([]);
  });

  it("answers 403 for a foreign Origin", async () => {
    expect((await call({ origin: "http://evil.example" })).status).toBe(403);
    expect((await call({ origin: `https://localhost:${PORT}` })).status).toBe(403);
    expect(files()).toEqual([]);
  });

  it("answers 415 unless the content type is application/json", async () => {
    expect((await call({ type: "text/plain" })).status).toBe(415);
    expect((await call({ type: "application/x-www-form-urlencoded" })).status).toBe(415);
    expect((await call({ type: null })).status).toBe(415);
    expect(files()).toEqual([]);
  });

  it("answers 413 and destroys the request for a body over 16 KB", async () => {
    const big = JSON.stringify({ ...record, route: "x".repeat(MAX_BODY_BYTES + 1) });
    const result = await call({ body: big });
    expect(result.status).toBe(413);
    expect(result.destroyed).toBe(true);
    expect(files()).toEqual([]);
  });

  it("answers 413 from the declared length without reading", async () => {
    const result = await call({ length: MAX_BODY_BYTES + 1 });
    expect(result.status).toBe(413);
    expect(files()).toEqual([]);
  });

  it("answers 400 for a note of 1,001 characters, bad JSON, or a field not in the record", async () => {
    const note = "a".repeat(1001);
    expect((await call({ body: JSON.stringify({ ...record, note }) })).status).toBe(400);
    expect((await call({ body: "{not json" })).status).toBe(400);
    expect((await call({ body: JSON.stringify({ ...record, email: "a@b.c" }) })).status).toBe(400);
    expect((await call({ body: JSON.stringify({ ...record, theme: "pink" }) })).status).toBe(400);
    expect(files()).toEqual([]);
  });

  it("accepts a note of exactly 1,000 characters", async () => {
    const note = "a".repeat(1000);
    expect((await call({ body: JSON.stringify({ ...record, note }) })).status).toBe(204);
  });

  it("answers 413 and does not grow a month file at 5 MB", async () => {
    mkdirSync(dir, { recursive: true });
    writeFileSync(month(), Buffer.alloc(MAX_FILE_BYTES, "x"));
    const result = await call();
    expect(result.status).toBe(413);
    expect(readFileSync(month()).length).toBe(MAX_FILE_BYTES);
  });

  it("keeps control characters of the address out of the log line", async () => {
    await call({ address: "10.0.0.1\nfeedback: saved a note" });
    expect(logs).toHaveLength(1);
    expect(logs[0]).not.toContain("\n");
  });
});

describe("feedback endpoint: other requests", () => {
  it.each(["GET", "HEAD", "OPTIONS", "PUT"])(
    "lets %s fall through to the next middleware",
    async (method) => {
      const result = await call({ method });
      expect(result.nextCalled).toBe(true);
      expect(result.status).toBe(0);
      expect(files()).toEqual([]);
    },
  );
});

describe("feedback plugin", () => {
  it("hooks the dev server and the preview server, and not the build", () => {
    const plugin = feedbackPlugin({ dir });
    expect(plugin.name).toBe("tnk-feedback");
    expect(plugin.configureServer).toBeTypeOf("function");
    expect(plugin.configurePreviewServer).toBeTypeOf("function");
    // Server hooks never run in `vite build`; no build hook may exist either.
    expect(plugin.apply).toBeUndefined();
    expect(plugin.transform).toBeUndefined();
    expect(plugin.generateBundle).toBeUndefined();
  });

  it("mounts the handler at /__tnk/feedback", () => {
    const mounted: string[] = [];
    const plugin = feedbackPlugin({ dir });
    const hook = plugin.configurePreviewServer as unknown as (server: unknown) => void;
    hook({
      middlewares: { use: (path: string) => mounted.push(path) },
      httpServer: { address: () => ({ port: PORT }) },
      config: { root: dir, logger: { info: () => {} } },
    });
    expect(mounted).toEqual([FEEDBACK_PATH]);
  });
});
