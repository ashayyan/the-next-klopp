// Libero's text-to-speech worker (BUD-04, ADR 0033): Kokoro-82M through onnxruntime-web, WebGPU
// first and WASM when WebGPU is missing or fails. Its code and the runtime's JS glue come from the
// app build (same origin); the 28 MB runtime wasm and the model, tokenizer, voices and dictionary
// come from the companion service on loopback (`base`, e.g. http://127.0.0.1:47600/voice/). Nothing
// is fetched from a CDN. The phoneme front end is HeadTTS 1.4.0 (vendored, MIT); the inference step
// follows HeadTTS's worker-tts.mjs, without transformers.js.
//
// Messages in:  {type:"init", base, model, webgpuModel?, voice, device:"auto"|"wasm"}
//               {type:"speak", id, text, voice?, speed?}
// Messages out: {type:"ready", device, loadMs} | {type:"failed", reason}
//               {type:"audio", id, samples, sampleRate, ms} | {type:"error", id, reason}
import type * as Ort from "onnxruntime-web";
import glueUrl from "onnxruntime-web/ort-wasm-simd-threaded.asyncify.mjs?url";
// The extern-wasm build: unlike the package's default bundle it does not name the wasm with
// `new URL(..., import.meta.url)`, so the build does not copy 28 MB into dist (asset cap 5 MB).
// @ts-expect-error: this build file ships without its own type declarations (types come from Ort).
import * as ortModule from "../../../node_modules/onnxruntime-web/dist/ort.webgpu.min.mjs";
import { Language } from "./headtts/language-en-us.mjs";
import { insertSilences } from "./headtts/utils.mjs";
import {
  phonemeIds,
  pronunciationLines,
  SAMPLE_RATE,
  silenceTimes,
  styleRow,
  vocabOf,
} from "./kokoro.ts";

const ort = ortModule as typeof Ort;

/** As HeadTTS: Kokoro's LSTM nodes run on the CPU under WebGPU. */
const FORCE_CPU_NODES = [
  "/encoder/text_encoder/lstm/LSTM",
  "/encoder/predictor/text_encoder/lstms.0/LSTM",
  "/encoder/predictor/text_encoder/lstms.2/LSTM",
  "/encoder/predictor/text_encoder/lstms.4/LSTM",
  "/encoder/predictor/lstm/LSTM",
  "/encoder/shared/LSTM",
];

interface InitMessage {
  type: "init";
  base: string;
  model: string;
  /** The model to try on WebGPU (fp32), when the service has it; else `model`. */
  webgpuModel?: string | null;
  voice: string;
  device: "auto" | "wasm";
}
interface SpeakMessage {
  type: "speak";
  id: number;
  text: string;
  voice?: string;
  speed?: number;
}

let session: Ort.InferenceSession | null = null;
let base = "";
let vocab = new Map<string, number>();
const language = new Language();
const voices = new Map<string, Float32Array>();
const queue: SpeakMessage[] = [];
let busy = false;

const post = (message: unknown, transfer: Transferable[] = []) =>
  (self as unknown as Worker).postMessage(message, transfer);

async function fetchOk(name: string): Promise<Response> {
  const response = await fetch(`${base}${name}`, {
    credentials: "omit",
    targetAddressSpace: "loopback",
  } as RequestInit);
  if (!response.ok) throw new Error(`${name}: ${response.status}`);
  return response;
}

async function voiceData(name: string): Promise<Float32Array> {
  const known = voices.get(name);
  if (known) return known;
  if (!/^[a-z]{2}_[a-z]+$/.test(name)) throw new Error("bad voice name");
  const data = new Float32Array(await (await fetchOk(`${name}.bin`)).arrayBuffer());
  voices.set(name, data);
  return data;
}

async function run(text: string, voice: string, speed: number): Promise<Float32Array> {
  if (!session) throw new Error("not ready");
  const { phonemes, silences } = language.generate(text);
  const ids = phonemeIds(phonemes, vocab);
  const style = styleRow(await voiceData(voice), ids.length);
  const feeds: Record<string, Ort.Tensor> = {
    input_ids: new ort.Tensor("int64", BigInt64Array.from(ids.map((n) => BigInt(n))), [
      1,
      ids.length,
    ]),
    style: new ort.Tensor("float32", style, [1, style.length]),
    speed: new ort.Tensor("float32", new Float32Array([speed]), [1]),
  };
  const outputs = await session.run(feeds);
  const waveform = (outputs.waveform ?? Object.values(outputs)[0]) as Ort.Tensor;
  const durations = outputs.durations as Ort.Tensor | undefined;
  let samples = waveform.data as Float32Array;
  if (durations && silences.length > 0) {
    samples = insertSilences(
      samples,
      SAMPLE_RATE,
      silenceTimes(durations.data as ArrayLike<number>, silences),
    );
  }
  return samples;
}

async function create(model: Uint8Array, device: "webgpu" | "wasm"): Promise<Ort.InferenceSession> {
  const created = await ort.InferenceSession.create(model, {
    executionProviders:
      device === "webgpu" ? [{ name: "webgpu", forceCpuNodeNames: FORCE_CPU_NODES }] : ["wasm"],
  });
  session = created;
  // A short warm-up proves the session really runs on this device (WebGPU can fail only here).
  await run("Ready.", "af_heart", 1);
  return created;
}

async function init(message: InitMessage): Promise<void> {
  const started = performance.now();
  base = message.base;
  ort.env.wasm.numThreads = 1; // no cross-origin isolation, so no wasm threads
  ort.env.wasm.proxy = false;
  ort.env.wasm.wasmPaths = {
    mjs: new URL(glueUrl, self.location.href).href,
    wasm: `${base}ort-wasm-simd-threaded.asyncify.wasm`,
  } as unknown as Ort.Env.WasmPrefixOrFilePaths;
  const [tokenizer] = await Promise.all([
    fetchOk("tokenizer.json").then((r) => r.json()),
    language.loadDictionary(`${base}en-us.txt`),
    voiceData(message.voice),
    voiceData("af_heart"),
  ]);
  vocab = vocabOf(tokenizer);
  for (const line of pronunciationLines()) language.addToDictionary(line);
  const modelBytes = async (name: string) =>
    new Uint8Array(await (await fetchOk(name)).arrayBuffer());
  const gpu = (navigator as Navigator & { gpu?: unknown }).gpu;
  let device: "webgpu" | "wasm" = "wasm";
  let reason = "";
  let model = "";
  if (message.device === "auto" && gpu) {
    try {
      model = message.webgpuModel ?? message.model;
      await create(await modelBytes(model), "webgpu");
      device = "webgpu";
    } catch (error) {
      session = null;
      reason = error instanceof Error ? error.message : String(error);
    }
  }
  if (device === "wasm") {
    model = message.model;
    await create(await modelBytes(model), "wasm");
  }
  post({
    type: "ready",
    device,
    model,
    loadMs: Math.round(performance.now() - started),

    ...(reason ? { webgpuError: reason.slice(0, 200) } : {}),
  });
}

async function drain(): Promise<void> {
  if (busy) return;
  busy = true;
  while (queue.length > 0) {
    const item = queue.shift() as SpeakMessage;
    const started = performance.now();
    try {
      const samples = await run(item.text, item.voice ?? "af_heart", item.speed ?? 1);
      const copy = new Float32Array(samples);
      post(
        {
          type: "audio",
          id: item.id,
          samples: copy,
          sampleRate: SAMPLE_RATE,
          ms: Math.round(performance.now() - started),
        },
        [copy.buffer],
      );
    } catch (error) {
      post({
        type: "error",
        id: item.id,
        reason: error instanceof Error ? error.message : String(error),
      });
    }
  }
  busy = false;
}

self.onmessage = (event: MessageEvent<InitMessage | SpeakMessage | { type: "clear" }>) => {
  const message = event.data;
  if (message.type === "init") {
    init(message).catch((error: unknown) =>
      post({ type: "failed", reason: error instanceof Error ? error.message : String(error) }),
    );
  } else if (message.type === "speak") {
    queue.push(message);
    void drain();
  } else if (message.type === "clear") {
    queue.length = 0;
  }
};
