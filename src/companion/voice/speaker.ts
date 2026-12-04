// Libero's voice on the page (BUD-04, CONTEXT D-04). Loaded only when the learner turns voice on (its
// own lazy chunk; the worker is another). Sentences go to the TTS worker as they complete; audio is
// played in order through one AudioContext, created inside the learner's tap (browsers allow audio
// only after a gesture). `stop()` silences at once and drops queued sentences: the panel calls it on
// Stop, on "Stop speaking", when the panel closes and when a new reply starts (the barge-in seam for
// voice in). Timing goes to performance marks: `libero-first-audio` measures from the reply's start
// to its first sound; `libero-reply-audio` carries the seconds spoken and the device.
import { buddyOrigin } from "../client.ts";

export type VoiceState = "loading" | "ready" | "speaking" | "unavailable";

export interface SpeakerOptions {
  voice?: string;
  /** "wasm" skips WebGPU (tests, and the live check of the fallback). */
  device?: "auto" | "wasm";
  onState?: (state: VoiceState, detail?: string) => void;
}

let stub = false;
/** Walker only (src/progress/walker-hooks.ts, `?tnk-voice=stub`): a silent synth, no worker or model. */
export function setVoiceStubForWalker(on: boolean): void {
  stub = on;
}

/** Where the service serves the voice files. */
export const voiceBase = (): string => `${buddyOrigin()}/voice/`;

interface Audio {
  type: "audio";
  id: number;
  samples: Float32Array;
  sampleRate: number;
  /** How long the worker took to make it. */
  ms?: number;
}

export class Speaker {
  readonly ctx: AudioContext;
  private worker: Worker | null = null;
  private state: VoiceState = "loading";
  private device = "none";
  private nextId = 1;
  private generation = 0;
  /** Sentence id -> the generation it was asked in (audio from an older one is dropped). */
  private asked = new Map<number, number>();
  private waiting: string[] = [];
  private sources = new Set<AudioBufferSourceNode>();
  private playAt = 0;
  private replyStarted = false;
  private firstHeard = false;
  private replySeconds = 0;
  private readonly options: SpeakerOptions;

  /** Call inside the learner's tap: it opens the AudioContext. */
  constructor(options: SpeakerOptions = {}) {
    this.options = options;
    const Ctx =
      globalThis.AudioContext ??
      (globalThis as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.ctx = new Ctx();
    void this.ctx.resume().catch(() => undefined);
  }

  private set(state: VoiceState, detail?: string): void {
    this.state = state;
    this.options.onState?.(state, detail);
  }

  /** Load the voice. Resolves when it can speak; the state says why when it cannot. */
  async start(): Promise<void> {
    this.set("loading");
    if (stub) {
      this.device = "stub";
      this.set("ready", this.device);

      this.flushWaiting();
      return;
    }
    try {
      const index = (await (
        await fetch(`${voiceBase()}index.json`, {
          credentials: "omit",
          // The deployed https page reaches the loopback service the way client.ts does (IN-01).
          targetAddressSpace: "loopback",
        } as RequestInit)
      ).json()) as {
        ready?: unknown;
        model?: unknown;
        webgpuModel?: unknown;
      };
      if (index.ready !== true || typeof index.model !== "string") {
        this.set("unavailable", "voices-missing");
        return;
      }
      const worker = new Worker(new URL("./tts.worker.ts", import.meta.url), { type: "module" });
      this.worker = worker;
      const ready = await new Promise<{ device: string }>((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error("timeout")), 180_000);
        worker.onmessage = (
          event: MessageEvent<{ type: string; device?: string; reason?: string }>,
        ) => {
          if (event.data.type === "ready") {
            clearTimeout(timer);
            resolve({ device: String(event.data.device) });
          } else if (event.data.type === "failed") {
            clearTimeout(timer);
            reject(new Error(event.data.reason ?? "failed"));
          }
        };
        worker.onerror = () => {
          clearTimeout(timer);
          reject(new Error("worker"));
        };
        worker.postMessage({
          type: "init",
          base: voiceBase(),

          model: index.model,
          webgpuModel: typeof index.webgpuModel === "string" ? index.webgpuModel : null,

          voice: this.options.voice ?? "af_heart",
          device: this.options.device ?? "auto",
        });
      });
      this.device = ready.device;
      worker.onmessage = (event: MessageEvent<Audio | { type: string }>) => {
        if (event.data.type === "audio") {
          const audio = event.data as Audio;
          performance.mark("libero-synth", {
            detail: { ms: audio.ms ?? null, seconds: audio.samples.length / audio.sampleRate },
          });
          this.play(audio);
        } else if (event.data.type === "error") {
          // This sentence is lost; the others still play, and the state must not wait for it (WR-05).
          this.asked.delete((event.data as { id?: number }).id ?? -1);
          this.settle();
        }
      };
      // A worker that dies later drops what it still owed; never leave "speaking" waiting for it.
      worker.onerror = () => {
        this.asked.clear();
        this.settle();
      };
      this.set("ready", ready.device);
      this.flushWaiting();
    } catch (error) {
      this.worker?.terminate();
      this.worker = null;
      this.set("unavailable", error instanceof Error ? error.message : "failed");
    }
  }

  /** The device the voice runs on: "webgpu", "wasm", "stub" or "none". */
  get runsOn(): string {
    return this.device;
  }

  get current(): VoiceState {
    return this.state;
  }

  /** A new reply starts: earlier speech stops, and its first-audio clock starts. */
  beginReply(): void {
    this.stop();
    this.replyStarted = true;
    this.firstHeard = false;
    this.replySeconds = 0;
    performance.clearMarks("libero-reply-start");
    performance.mark("libero-reply-start");
  }

  /** Speak one sentence (in order after the ones before it). */
  say(sentence: string): void {
    if (sentence.trim() === "" || this.state === "unavailable") return;
    if (this.state === "loading") {
      this.waiting.push(sentence);
      return;
    }
    const id = this.nextId++;
    this.asked.set(id, this.generation);
    if (stub) {
      setTimeout(
        () =>
          this.play({ type: "audio", id, samples: new Float32Array(28_800), sampleRate: 24_000 }),
        20,
      );
      return;
    }
    this.worker?.postMessage({
      type: "speak",
      id,
      text: sentence,
      voice: this.options.voice ?? "af_heart",
    });
  }

  private flushWaiting(): void {
    const waiting = this.waiting;
    this.waiting = [];
    for (const sentence of waiting) this.say(sentence);
  }

  private play(audio: Audio): void {
    const generation = this.asked.get(audio.id);
    this.asked.delete(audio.id);
    if (generation !== this.generation) return;
    // No samples (an emoji-only sentence) means no sound, and createBuffer would throw on it.
    if (audio.samples.length === 0) {
      this.settle();
      return;
    }
    const buffer = this.ctx.createBuffer(1, audio.samples.length, audio.sampleRate);
    buffer.copyToChannel(audio.samples as Float32Array<ArrayBuffer>, 0);
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(this.ctx.destination);
    const at = Math.max(this.ctx.currentTime + 0.02, this.playAt);
    source.start(at);
    this.playAt = at + buffer.duration;
    this.replySeconds += buffer.duration;
    this.sources.add(source);
    if (this.replyStarted && !this.firstHeard) {
      this.firstHeard = true;
      const wait = Math.max(0, (at - this.ctx.currentTime) * 1000);
      setTimeout(() => {
        try {
          performance.clearMeasures("libero-first-audio");
          performance.measure("libero-first-audio", "libero-reply-start");
        } catch {
          // The start mark was cleared by a newer reply.
        }
      }, wait);
    }
    this.set("speaking", this.device);
    source.onended = () => {
      this.sources.delete(source);
      this.settle();
    };
  }

  /** Back to "ready" when nothing plays and nothing is still being made. */
  private settle(): void {
    if (this.sources.size > 0 || this.asked.size > 0 || this.state === "unavailable") return;
    if (this.replyStarted && this.replySeconds > 0) {
      performance.mark("libero-reply-audio", {
        detail: { seconds: Math.round(this.replySeconds * 100) / 100, device: this.device },
      });
      this.replyStarted = false;
    }
    if (this.state === "speaking") this.set("ready", this.device);
  }

  /** Silence now: queued sentences are dropped and playing audio stops. */
  stop(): void {
    this.generation += 1;
    this.asked.clear();
    this.waiting = [];
    this.worker?.postMessage({ type: "clear" });
    for (const source of this.sources) {
      source.onended = null;
      try {
        source.stop();
      } catch {
        // Already stopped.
      }
    }
    this.sources.clear();
    this.playAt = 0;
    if (this.state === "speaking") this.set("ready", this.device);
  }

  /** Free the worker and the audio device. */
  dispose(): void {
    this.stop();
    this.worker?.terminate();
    this.worker = null;
    void this.ctx.close().catch(() => undefined);
  }
}
