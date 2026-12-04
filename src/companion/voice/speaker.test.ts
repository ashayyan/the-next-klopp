// @vitest-environment node
// The speaker's recovery paths (BUD-04, WR-04, WR-05): a sentence the worker cannot make, or one that
// makes no sound, must not leave the panel stuck on "speaking", and a voice that cannot start must
// leave the panel usable. A fake Worker, AudioContext and fetch stand in for the browser.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { tryWake } from "./prefs.ts";
import { Speaker, type VoiceState } from "./speaker.ts";

interface FakeSource {
  onended: (() => void) | null;
  start: () => void;
  stop: () => void;
  connect: () => void;
  buffer: { duration: number } | null;
}

let sources: FakeSource[] = [];
let workers: FakeWorker[] = [];
/** What the fake worker answers to each `speak`, by sentence. */
let answer: (text: string, id: number) => unknown = () => null;

class FakeWorker {
  onmessage: ((event: { data: unknown }) => void) | null = null;
  onerror: (() => void) | null = null;
  constructor() {
    workers.push(this);
  }
  postMessage(message: { type: string; id?: number; text?: string }) {
    if (message.type === "init") {
      queueMicrotask(() => this.onmessage?.({ data: { type: "ready", device: "wasm" } }));
    } else if (message.type === "speak") {
      const reply = answer(message.text ?? "", message.id ?? 0);
      if (reply !== null) queueMicrotask(() => this.onmessage?.({ data: reply }));
    }
  }
  terminate() {}
}

class FakeContext {
  currentTime = 0;
  destination = {};
  resume = async () => undefined;
  close = async () => undefined;
  createBuffer(_c: number, length: number, rate: number) {
    if (length === 0) throw new Error("NotSupportedError");
    return { duration: length / rate, copyToChannel: () => undefined };
  }
  createBufferSource(): FakeSource {
    const source: FakeSource = {
      onended: null,
      start: () => undefined,
      stop: () => undefined,
      connect: () => undefined,
      buffer: null,
    };
    sources.push(source);
    return source;
  }
}

const audio = (id: number, samples = 24_000) => ({
  type: "audio",
  id,
  samples: new Float32Array(samples),
  sampleRate: 24_000,
});

const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

beforeEach(() => {
  sources = [];
  workers = [];
  answer = () => null;
  vi.stubGlobal("AudioContext", FakeContext);
  vi.stubGlobal("Worker", FakeWorker);
  vi.stubGlobal(
    "fetch",
    async () =>
      new Response(JSON.stringify({ ready: true, model: "model.onnx", webgpuModel: null })),
  );
});
afterEach(() => vi.unstubAllGlobals());

async function started() {
  const states: VoiceState[] = [];
  const speaker = new Speaker({ onState: (s) => states.push(s) });
  await speaker.start();
  return { speaker, states };
}

describe("speaker recovery", () => {
  it("goes back to ready when one sentence fails and the others finish (WR-05)", async () => {
    const { speaker } = await started();
    answer = (text, id) => (text === "Bad." ? { type: "error", id } : audio(id));
    speaker.beginReply();
    speaker.say("Good.");
    speaker.say("Bad.");
    await tick();
    expect(speaker.current).toBe("speaking");
    for (const source of sources) source.onended?.();
    expect(speaker.current).toBe("ready");
  });

  it("goes back to ready when every sentence fails", async () => {
    const { speaker } = await started();
    answer = (_text, id) => ({ type: "error", id });
    speaker.say("Bad.");
    await tick();
    expect(speaker.current).toBe("ready");
  });

  it("an empty waveform makes no sound and does not break the queue", async () => {
    const { speaker } = await started();
    answer = (_text, id) => audio(id, 0);
    speaker.say("...");
    await tick();
    expect(speaker.current).toBe("ready");
    answer = (_text, id) => audio(id);
    speaker.say("Fine.");
    await tick();
    expect(speaker.current).toBe("speaking");
  });

  it("a worker that dies after it was ready does not leave it speaking", async () => {
    const { speaker } = await started();
    answer = () => null;
    speaker.say("Waiting.");
    workers[0]?.onerror?.();
    expect(["ready", "unavailable"]).toContain(speaker.current);
    expect(speaker.current).not.toBe("speaking");
  });
});

describe("waking the voice (WR-04)", () => {
  it("never throws: a failed load reports false and the caller carries on", async () => {
    const failed = vi.fn();
    expect(
      await tryWake(async () => {
        throw new Error("chunk failed to load");
      }, failed),
    ).toBe(false);
    expect(failed).toHaveBeenCalledOnce();
    expect(await tryWake(async () => undefined, failed)).toBe(true);
    expect(failed).toHaveBeenCalledOnce();
  });
});
