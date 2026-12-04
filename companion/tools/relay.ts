// The tool relay (BUD-03, CONTEXT D-01). The learner's progress lives in the page's IndexedDB, so
// the page runs every tool: the service writes a `tool_call` line into the open /chat stream and
// waits for `POST /chat/tool-result`. A call id is a random UUID bound to the chat's origin and to
// one pending call; a result from another origin, for an unknown id or a second answer is refused.
// A read waits 15 s, an action 120 s (the learner's tap); Stop or a new chat ends the wait. Nothing
// is stored after the turn and nothing about the result is logged.
import { randomUUID } from "node:crypto";
import type { ToolArgs, ToolName } from "./defs.ts";

export const READ_TIMEOUT_MS = 15_000;
export const ACT_TIMEOUT_MS = 120_000;

export type ToolCallLine = {
  type: "tool_call";
  callId: string;
  name: ToolName;
  args: ToolArgs;
  /** True for the acting tools: the panel asks the learner first. */
  confirm: boolean;
};

interface Pending {
  origin: string | null;
  resolve: (value: unknown) => void;
}

export type DeliverOutcome = "ok" | "unknown" | "origin";

const NO_ANSWER = Symbol("no-answer");

export class ToolRelay {
  private readonly pending = new Map<string, Pending>();

  /**
   * Send one call down the stream and wait for the page. Resolves with what the page posted, or
   * `null` when it did not answer in time; rejects with an AbortError when the chat ends.
   */
  call(
    send: (line: ToolCallLine) => void,
    call: { name: ToolName; args: ToolArgs; confirm: boolean },
    origin: string | null,
    signal: AbortSignal,
    timeoutMs: number,
  ): Promise<unknown | null> {
    if (signal.aborted) return Promise.reject(new DOMException("stopped", "AbortError"));
    const callId = randomUUID();
    return new Promise((resolve, reject) => {
      const finish = (value: unknown) => {
        clearTimeout(timer);
        signal.removeEventListener("abort", onAbort);
        this.pending.delete(callId);
        if (value === NO_ANSWER) resolve(null);
        else resolve(value);
      };
      const onAbort = () => {
        clearTimeout(timer);
        this.pending.delete(callId);
        reject(new DOMException("stopped", "AbortError"));
      };
      const timer = setTimeout(() => finish(NO_ANSWER), timeoutMs);
      signal.addEventListener("abort", onAbort, { once: true });
      this.pending.set(callId, { origin, resolve: finish });
      send({ type: "tool_call", callId, ...call });
    });
  }

  /** Hand the page's answer to the waiting call. */
  deliver(callId: string, origin: string | null, result: unknown): DeliverOutcome {
    const entry = this.pending.get(callId);
    if (!entry) return "unknown";
    if (entry.origin !== origin) return "origin";
    entry.resolve(result);
    return "ok";
  }

  /** Calls still waiting (tests). */
  size(): number {
    return this.pending.size;
  }
}

/** A call id as the relay writes it. */
export const CALL_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
