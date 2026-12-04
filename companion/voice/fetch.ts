// Download and check the voice files (BUD-04, ADR 0033, T-32-02). Each file streams into a `.part`
// file while it is hashed; only a file whose sha256 (and, for the npm tarball, sha512) matches the
// manifest is renamed into place. A file already present with the right hash is kept. Dependency-free:
// global fetch, node:crypto, node:zlib and a minimal tar reader for the one dictionary file.
import { createHash } from "node:crypto";
import {
  createReadStream,
  createWriteStream,
  existsSync,
  mkdirSync,
  renameSync,
  rmSync,
} from "node:fs";
import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { gunzipSync } from "node:zlib";
import { HEADTTS_TARBALL, VOICE_FILES, type VoiceFile } from "./manifest.ts";

export class VoiceDownloadError extends Error {}

/** The sha256 of a file, hex. */
export async function sha256File(path: string): Promise<string> {
  const hash = createHash("sha256");
  await pipeline(createReadStream(path), hash);
  return hash.digest("hex");
}

/** True when the file exists and has the manifest's hash. */
export async function fileReady(
  dir: string,
  file: Pick<VoiceFile, "name" | "sha256">,
): Promise<boolean> {
  const path = join(dir, file.name);
  if (!existsSync(path)) return false;
  return (await sha256File(path)) === file.sha256;
}

/** Stream `url` into `dest` through a `.part` file; refuse it unless its sha256 is `sha256`. */
export async function downloadChecked(
  url: string,
  dest: string,
  sha256: string,
  fetchImpl: typeof fetch = fetch,
  onBytes?: (n: number) => void,
): Promise<void> {
  const response = await fetchImpl(url, { redirect: "follow" });
  if (!response.ok || response.body === null) {
    throw new VoiceDownloadError(`download failed (${response.status}) for ${url}`);
  }
  const part = `${dest}.part`;
  const hash = createHash("sha256");
  const out = createWriteStream(part);
  try {
    const body = Readable.fromWeb(
      response.body as unknown as import("node:stream/web").ReadableStream,
    );
    body.on("data", (chunk: Buffer) => {
      hash.update(chunk);
      onBytes?.(chunk.length);
    });
    await pipeline(body, out);
  } catch (error) {
    rmSync(part, { force: true });
    throw error;
  }
  const got = hash.digest("hex");
  if (got !== sha256) {
    rmSync(part, { force: true });
    throw new VoiceDownloadError(`sha256 mismatch for ${url}: got ${got}`);
  }
  renameSync(part, dest);
}

/** One file out of a tar archive (ustar, as npm writes), or null. */
export function tarEntry(tar: Buffer, wanted: string): Buffer | null {
  let offset = 0;
  while (offset + 512 <= tar.length) {
    const header = tar.subarray(offset, offset + 512);
    if (header.every((b) => b === 0)) return null;
    const name = header.subarray(0, 100).toString("utf8").replace(/\0.*$/s, "");
    const prefix = header.subarray(345, 500).toString("utf8").replace(/\0.*$/s, "");
    const size = Number.parseInt(
      header.subarray(124, 136).toString("utf8").replace(/\0.*$/s, "").trim() || "0",
      8,
    );
    const full = prefix ? `${prefix}/${name}` : name;
    const start = offset + 512;
    if (full === wanted) return tar.subarray(start, start + size);
    offset = start + Math.ceil(size / 512) * 512;
  }
  return null;
}

/** Fetch the HeadTTS tarball, check its sha512, and return one file of it. */
export async function fromTarball(path: string, fetchImpl: typeof fetch = fetch): Promise<Buffer> {
  const response = await fetchImpl(HEADTTS_TARBALL.url);
  if (!response.ok)
    throw new VoiceDownloadError(`download failed (${response.status}) for the HeadTTS tarball`);
  const tgz = Buffer.from(await response.arrayBuffer());
  const sha512 = createHash("sha512").update(tgz).digest("base64");
  if (sha512 !== HEADTTS_TARBALL.sha512) {
    throw new VoiceDownloadError("sha512 mismatch for the HeadTTS tarball");
  }
  const entry = tarEntry(gunzipSync(tgz), path);
  if (entry === null) throw new VoiceDownloadError(`${path} is not in the HeadTTS tarball`);
  return entry;
}

export interface EnsureOptions {
  fetchImpl?: typeof fetch;
  log?: (line: string) => void;
  files?: readonly VoiceFile[];
  /** Also fetch the optional files (the fp32 model for WebGPU; `buddy:voices` does unless --small). */
  withOptional?: boolean;
}

/** Make every manifest file present and checked in `dir`. Returns the names it downloaded. */
export async function ensureVoices(dir: string, options: EnsureOptions = {}): Promise<string[]> {
  const log = options.log ?? (() => undefined);
  mkdirSync(dir, { recursive: true });
  const fetched: string[] = [];
  for (const file of options.files ?? VOICE_FILES) {
    if (file.optional && !options.withOptional) continue;

    if (await fileReady(dir, file)) {
      log(`ok       ${file.name}`);
      continue;
    }
    const dest = join(dir, file.name);
    if ("url" in file.source) {
      log(`fetching ${file.name} (${(file.bytes / 1e6).toFixed(1)} MB)`);
      await downloadChecked(file.source.url, dest, file.sha256, options.fetchImpl);
    } else if ("tarball" in file.source) {
      log(`fetching ${file.name} from the HeadTTS 1.4.0 package`);
      const data = await fromTarball(file.source.path, options.fetchImpl);
      const sha = createHash("sha256").update(data).digest("hex");
      if (sha !== file.sha256) throw new VoiceDownloadError(`sha256 mismatch for ${file.name}`);
      await writeFile(`${dest}.part`, data);
      renameSync(`${dest}.part`, dest);
    } else {
      continue;
    }
    fetched.push(file.name);
    log(`checked  ${file.name}`);
  }
  return fetched;
}
