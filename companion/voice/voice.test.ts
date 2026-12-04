// The voice files on the service side (BUD-04, ADR 0033): the static route's guard (only listed
// names, no traversal, Origin and Host checks, content types, cache headers, a missing file), the
// ready index, and the downloads (hash checked before a file is kept; the tarball reader).
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import type { Server } from "node:http";
import { request } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { DEFAULT_ORIGINS } from "../config.ts";
import { newToken } from "../home.ts";
import { createCompanionServer, listenLoopback } from "../server.ts";
import { downloadChecked, ensureVoices, tarEntry, VoiceDownloadError } from "./fetch.ts";
import { RUNTIME_FILES, VOICE_FILES, type VoiceFile } from "./manifest.ts";
import { voiceIndex, voiceTarget } from "./route.ts";

let dir = "";
let server: Server;
let port = 0;
const dirs = () => ({ voices: join(dir, "voices"), runtime: join(dir, "runtime") });

beforeAll(async () => {
  dir = mkdtempSync(join(tmpdir(), "voice-test-"));
  mkdirSync(dirs().voices, { recursive: true });
  mkdirSync(dirs().runtime, { recursive: true });
  writeFileSync(join(dirs().voices, "tokenizer.json"), '{"model":{"vocab":{}}}');
  writeFileSync(
    join(dirs().runtime, "ort-wasm-simd-threaded.asyncify.wasm"),
    Buffer.from([0, 97, 115, 109]),
  );
  writeFileSync(join(dir, "token"), "secret");
  server = createCompanionServer({
    port: 0,
    token: newToken(),
    origins: DEFAULT_ORIGINS,
    ollamaHost: "http://127.0.0.1:9",
    model: "gemma4:12b",
    voiceDirs: dirs(),
  });
  port = await listenLoopback(server, 0);
});

afterAll(async () => {
  server.closeAllConnections();
  await new Promise((r) => server.close(r));
  rmSync(dir, { recursive: true, force: true });
});

function get(
  path: string,
  {
    origin = "http://localhost:4176",
    host,
    headers: extra = {},
  }: { origin?: string | null; host?: string; headers?: Record<string, string> } = {},
): Promise<{ status: number; headers: Record<string, unknown>; body: string }> {
  return new Promise((resolve, reject) => {
    const headers: Record<string, string> = { Host: host ?? `127.0.0.1:${port}`, ...extra };
    if (origin) headers.Origin = origin;
    const req = request({ host: "127.0.0.1", port, method: "GET", path, headers }, (res) => {
      const parts: Buffer[] = [];
      res.on("data", (c: Buffer) => parts.push(c));
      res.on("end", () =>
        resolve({
          status: res.statusCode ?? 0,
          headers: res.headers,
          body: Buffer.concat(parts).toString("utf8"),
        }),
      );
    });
    req.on("error", reject);
    req.end();
  });
}

describe("/voice/* route", () => {
  it("serves a listed file with its type and CORS for the allowed origin", async () => {
    const reply = await get("/voice/tokenizer.json");
    expect(reply.status).toBe(200);
    expect(reply.headers["content-type"]).toBe("application/json; charset=utf-8");
    // Unversioned URLs are revalidated, never "immutable" (WR-01): a 304 keeps it cheap.
    expect(String(reply.headers["cache-control"])).not.toContain("immutable");
    expect(reply.headers["cache-control"]).toBe("no-cache");
    const etag = String(reply.headers.etag);
    expect(etag).toMatch(/^"[0-9a-f-]+"$/);
    const again = await get("/voice/tokenizer.json", { headers: { "If-None-Match": etag } });
    expect(again.status).toBe(304);
    expect(again.body).toBe("");
    expect(reply.headers["access-control-allow-origin"]).toBe("http://localhost:4176");
    const wasm = await get("/voice/ort-wasm-simd-threaded.asyncify.wasm");
    expect(wasm.headers["content-type"]).toBe("application/wasm");
  });

  it("never reaches a file outside the list", async () => {
    for (const path of [
      "/voice/token",
      "/voice/../token",
      "/voice/..%2Ftoken",
      "/voice/%2e%2e/token",
      "/voice/voices/../../token",
      "/voice/C:%5Cwindows%5Cwin.ini",
      "/voice/",
      "/voice/model_quantized.onnx.part",
    ]) {
      const reply = await get(path);
      expect([404, 400], path).toContain(reply.status);
      expect(reply.body, path).not.toContain("secret");
    }
  });

  it("keeps the Host and Origin checks; no token is needed", async () => {
    expect((await get("/voice/tokenizer.json", { origin: "https://evil.example" })).status).toBe(
      403,
    );
    expect((await get("/voice/tokenizer.json", { host: "evil.example:47600" })).status).toBe(403);
    expect((await get("/voice/tokenizer.json", { origin: null })).status).toBe(200);
  });

  it("says a file is missing, and which, until buddy:voices ran", async () => {
    const missing = await get("/voice/af_heart.bin");
    expect(missing.status).toBe(404);
    expect(JSON.parse(missing.body)).toEqual({ ok: false, error: "voice-missing" });
    const index = JSON.parse((await get("/voice/index.json")).body) as {
      ready: boolean;
      missing: string[];
    };
    expect(index.ready).toBe(false);
    expect(index.missing).toContain("model_quantized.onnx");
  });

  it("survives a file it cannot read (a folder in its place) and keeps serving (WR-02)", async () => {
    mkdirSync(join(dirs().voices, "en-us.txt"));
    const broken = await get("/voice/en-us.txt");
    expect([404, 500]).toContain(broken.status);
    expect((await get("/voice/tokenizer.json")).status).toBe(200);
    rmSync(join(dirs().voices, "en-us.txt"), { recursive: true, force: true });
  });

  it("needs only the voice it plays (bf_emma is optional, WR-09)", () => {
    const emma = VOICE_FILES.find((f) => f.name.startsWith("bf_emma"));
    expect(emma?.optional).toBe(true);
    expect(VOICE_FILES.find((f) => f.name.startsWith("af_heart"))?.optional).not.toBe(true);
  });

  it("maps only manifest names to paths inside the two folders", () => {
    for (const f of [...VOICE_FILES, ...RUNTIME_FILES]) {
      const target = voiceTarget(f.name, dirs());
      expect(target?.path.startsWith(dir)).toBe(true);
    }
    expect(voiceTarget("../token", dirs())).toBeNull();
    expect(voiceIndex(dirs()).voices).toEqual(["af_heart", "bf_emma"]);
  });
});

describe("downloads", () => {
  const body = Buffer.from("kokoro bytes");
  const sha = createHash("sha256").update(body).digest("hex");
  const fakeFetch = (async () => new Response(body)) as typeof fetch;

  it("keeps a file only when its sha256 matches; a mismatch leaves nothing behind", async () => {
    const target = join(dir, "dl");
    mkdirSync(target, { recursive: true });
    await downloadChecked("https://x.example/a", join(target, "a.bin"), sha, fakeFetch);
    expect(existsSync(join(target, "a.bin"))).toBe(true);
    await expect(
      downloadChecked("https://x.example/b", join(target, "b.bin"), "0".repeat(64), fakeFetch),
    ).rejects.toBeInstanceOf(VoiceDownloadError);
    expect(readdirSync(target).sort()).toEqual(["a.bin"]);
  });

  it("skips files already present and checked, and fetches the rest", async () => {
    const target = join(dir, "ensure");
    const files: VoiceFile[] = [
      {
        name: "x.bin",
        kind: "voice",
        bytes: body.length,
        sha256: sha,
        source: { url: "https://x.example/x" },
        contentType: "application/octet-stream",
      },
    ];
    expect(await ensureVoices(target, { files, fetchImpl: fakeFetch })).toEqual(["x.bin"]);
    expect(await ensureVoices(target, { files, fetchImpl: fakeFetch })).toEqual([]);
    const optional: VoiceFile[] = files.map((f) => ({ ...f, name: "big.onnx", optional: true }));
    expect(await ensureVoices(target, { files: optional, fetchImpl: fakeFetch })).toEqual([]);
    expect(
      await ensureVoices(target, { files: optional, fetchImpl: fakeFetch, withOptional: true }),
    ).toEqual(["big.onnx"]);
  });

  it("reads one file out of an npm-style tarball", () => {
    const header = (name: string, size: number) => {
      const h = Buffer.alloc(512);
      h.write(name, 0, "utf8");
      h.write(`${size.toString(8).padStart(11, "0")}\0`, 124, "utf8");
      return h;
    };
    const data = Buffer.from("KLOPP\tklˈɔp\n");
    const tar = Buffer.concat([
      header("package/README.md", 3),
      Buffer.concat([Buffer.from("abc"), Buffer.alloc(509)]),
      header("package/dictionaries/en-us.txt", data.length),
      Buffer.concat([data, Buffer.alloc(512 - data.length)]),
      Buffer.alloc(1024),
    ]);
    expect(tarEntry(tar, "package/dictionaries/en-us.txt")?.toString("utf8")).toBe(
      "KLOPP\tklˈɔp\n",
    );
    expect(tarEntry(tar, "package/missing.txt")).toBeNull();
    expect(gzipSync(tar).length).toBeGreaterThan(0);
  });
});
