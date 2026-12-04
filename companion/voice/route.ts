// The voice files route (BUD-04, ADR 0033, T-32-01): `GET /voice/<name>` with no token, after the
// service's Host and Origin checks. The name is looked up in a fixed list (the manifest and the one
// runtime wasm); the request path never builds a file path, so `..`, encoded slashes or absolute
// paths can only miss. The URLs carry no version (the runtime wasm comes from node_modules), so a
// file is revalidated (`no-cache` plus an ETag of size and modified time, 304 when unchanged) and
// never cached as immutable (WR-01); a file that cannot be read ends that response, not the service.
// `GET /voice/index.json` says which files are ready, for the panel.
import { createReadStream, existsSync, statSync } from "node:fs";
import type { ServerResponse } from "node:http";
import { join } from "node:path";
import { DEFAULT_VOICE, RUNTIME_FILES, VOICE_FILES, VOICES } from "./manifest.ts";

export interface VoiceDirs {
  /** <BUDDY_HOME>/voices */
  voices: string;
  /** node_modules/onnxruntime-web/dist of the app */
  runtime: string;
}

export interface VoiceTarget {
  path: string;
  contentType: string;
}

/** The file behind `/voice/<name>`, or null when the name is not served. */
export function voiceTarget(name: string, dirs: VoiceDirs): VoiceTarget | null {
  const file = VOICE_FILES.find((f) => f.name === name);
  if (file) return { path: join(dirs.voices, file.name), contentType: file.contentType };
  const runtime = RUNTIME_FILES.find((f) => f.name === name);
  if (runtime) return { path: join(dirs.runtime, runtime.name), contentType: runtime.contentType };
  return null;
}

/** What /voice/index.json says: ready when every file is present (sizes match). */
export function voiceIndex(dirs: VoiceDirs): Record<string, unknown> {
  const missing: string[] = [];
  for (const f of VOICE_FILES) {
    if (f.optional) continue;
    const path = join(dirs.voices, f.name);
    if (!existsSync(path) || statSync(path).size !== f.bytes) missing.push(f.name);
  }
  for (const f of RUNTIME_FILES) {
    if (!existsSync(join(dirs.runtime, f.name))) missing.push(f.name);
  }
  return {
    ready: missing.length === 0,
    missing,
    model: VOICE_FILES.find((f) => f.kind === "model")?.name ?? null,
    // The fp32 model for WebGPU, when it was downloaded (complete).
    webgpuModel:
      VOICE_FILES.filter((f) => f.kind === "model-webgpu")
        .map((f) => ({ f, path: join(dirs.voices, f.name) }))
        .find(({ f, path }) => existsSync(path) && statSync(path).size === f.bytes)?.f.name ?? null,

    runtime: RUNTIME_FILES[0]?.name ?? null,
    voices: VOICES,
    defaultVoice: DEFAULT_VOICE,
  };
}

/** Send one voice file; 404 `voice-missing` when it is not there. Returns false for an unknown name. */
export function sendVoiceFile(
  res: ServerResponse,
  name: string,
  dirs: VoiceDirs,
  ifNoneMatch?: string,
): boolean {
  if (name === "index.json") {
    const text = JSON.stringify(voiceIndex(dirs));
    res.writeHead(200, {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Length": Buffer.byteLength(text),
      "Cache-Control": "no-store",
    });
    res.end(text);
    return true;
  }
  const target = voiceTarget(name, dirs);
  if (target === null) return false;
  const stat = statOf(target.path);
  if (stat === null) {
    const text = JSON.stringify({ ok: false, error: "voice-missing" });
    res.writeHead(404, { "Content-Type": "application/json; charset=utf-8" });
    res.end(text);
    return true;
  }
  const etag = `"${stat.size.toString(16)}-${Math.floor(stat.mtimeMs).toString(16)}"`;
  if (ifNoneMatch === etag) {
    res.writeHead(304, { ETag: etag, "Cache-Control": "no-cache" });
    res.end();
    return true;
  }
  const stream = createReadStream(target.path);
  // An unreadable file (permissions, a lock, removed since the check) must not stop the service.
  stream.on("error", () => {
    if (!res.headersSent) {
      res.writeHead(404, { "Content-Type": "application/json; charset=utf-8" });
      res.end(JSON.stringify({ ok: false, error: "voice-missing" }));
    } else {
      res.destroy();
    }
  });
  stream.once("open", () => {
    res.writeHead(200, {
      "Content-Type": target.contentType,
      "Content-Length": stat.size,
      "Cache-Control": "no-cache",
      ETag: etag,
    });
    stream.pipe(res);
  });
  res.on("close", () => stream.destroy());
  return true;
}

/** Size and modified time of a regular file, or null (missing, a folder, unreadable). */
function statOf(path: string): { size: number; mtimeMs: number } | null {
  try {
    const stat = statSync(path);
    return stat.isFile() ? { size: stat.size, mtimeMs: stat.mtimeMs } : null;
  } catch {
    return null;
  }
}
