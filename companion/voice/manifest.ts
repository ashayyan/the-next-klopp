// The voice files Libero may serve (BUD-04, ADR 0033, CONTEXT D-02). Every file is pinned: Kokoro-82M
// (Apache-2.0) from Hugging Face at a fixed revision with its LFS sha256, the en-us pronouncing
// dictionary from the pinned @met4citizen/headtts 1.4.0 npm tarball (MIT; CMUdict-derived) with the
// tarball's sha512 and the file's own sha256, and the onnxruntime-web wasm from the app's own
// node_modules (pinned in package.json). `npm run buddy:voices` downloads the first group into
// <BUDDY_HOME>/voices/; the service serves only names listed here (no request path ever reaches the
// file system). Nothing here enters the repo or the Vercel build.

/** Hugging Face revision of onnx-community/Kokoro-82M-v1.0-ONNX-timestamped, read 2026-12-04. */
export const KOKORO_REVISION = "dd4401a9add81ac692d20e240d22ec9dda82cc29";
const KOKORO = `https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX-timestamped/resolve/${KOKORO_REVISION}`;

/** The HeadTTS npm tarball the dictionary comes from. */
export const HEADTTS_TARBALL = {
  url: "https://registry.npmjs.org/@met4citizen/headtts/-/headtts-1.4.0.tgz",
  sha512:
    "qAz+aCFEnK4zFU3909WQPo75nEhYM7FpvtRqP/SVzfD9arBk2u+2bX6lx1KaendYw83kYdo+ACG3JpDvwkkPOQ==",
} as const;

export type VoiceFileKind =
  | "model"
  | "model-webgpu"
  | "tokenizer"
  | "voice"
  | "dictionary"
  | "runtime";

export interface VoiceFile {
  /** The name under /voice/ and in the voices folder. */
  name: string;
  kind: VoiceFileKind;
  bytes: number;
  sha256: string;
  /** Where buddy:voices gets it: a URL, or a file inside the HeadTTS tarball. */
  source: { url: string } | { tarball: "headtts"; path: string } | { runtime: string };
  contentType: string;
  /** Not required for voice to be ready, and fetched only with the big-files option. */
  optional?: boolean;
}

export const VOICE_FILES: readonly VoiceFile[] = [
  {
    name: "model_quantized.onnx",
    kind: "model",
    bytes: 92_361_055,
    sha256: "c0c02b3299fd97c34ea92a98e6d41eaa1a739c8f77bf685aac34bd7b34c1132c",
    source: { url: `${KOKORO}/onnx/model_quantized.onnx` },
    contentType: "application/octet-stream",
  },
  {
    // fp32, HeadTTS's WebGPU default: on WebGPU it speaks 4.5 s in 0.3 s, where q8 (nodes left on
    // the CPU) takes 4 s (measured 2026-12-04, RX 7900 XT, Chrome).
    name: "model.onnx",
    kind: "model-webgpu",
    bytes: 325_532_171,
    sha256: "651ea8291843a92276a4a003581a215cb07d15e47dde6fcfb1b768f9a1682054",
    source: { url: `${KOKORO}/onnx/model.onnx` },
    contentType: "application/octet-stream",
    optional: true,
  },
  {
    name: "tokenizer.json",

    kind: "tokenizer",
    bytes: 3_497,
    sha256: "77a02c8e164413299b4b4c403b14f8e0e1c1b727db4d46a09d6327b861060a34",
    source: { url: `${KOKORO}/tokenizer.json` },
    contentType: "application/json; charset=utf-8",
  },
  {
    name: "af_heart.bin",
    kind: "voice",
    bytes: 522_240,
    sha256: "d583ccff3cdca2f7fae535cb998ac07e9fcb90f09737b9a41fa2734ec44a8f0b",
    source: { url: `${KOKORO}/voices/af_heart.bin` },
    contentType: "application/octet-stream",
  },
  {
    name: "bf_emma.bin",
    kind: "voice",
    bytes: 522_240,
    sha256: "669fe0647f9dd04fcab92f1439a40eeb4c8b4ab1f82e4996fe3d918ce4a63b73",
    source: { url: `${KOKORO}/voices/bf_emma.bin` },
    contentType: "application/octet-stream",
    // Nothing plays it until a voice picker exists (WR-09): not downloaded or required by default.
    optional: true,
  },
  {
    name: "en-us.txt",
    kind: "dictionary",
    bytes: 2_792_055,
    sha256: "5edf7f0e8e8c49fdf5fa1d27481980d9a83edf2c9a89de5898a1a88eb215cd2e",
    source: { tarball: "headtts", path: "package/dictionaries/en-us.txt" },
    contentType: "text/plain; charset=utf-8",
  },
];

/** The onnxruntime-web wasm the worker compiles, served from node_modules (not downloaded). */
export const RUNTIME_FILES: readonly { name: string; contentType: string }[] = [
  { name: "ort-wasm-simd-threaded.asyncify.wasm", contentType: "application/wasm" },
];

/** The voice ids Libero offers (CONTEXT D-03): af_heart (grade A) by default, bf_emma (B-). */
export const VOICES = ["af_heart", "bf_emma"] as const;
export const DEFAULT_VOICE = "af_heart";
