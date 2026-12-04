// Libero's panel (ADR 0030, BUD-01, CONTEXT D-05). Loaded lazily by CompanionButton. A side panel
// from 768 px and a bottom sheet below, on the Base UI dialog (focus trapped, Escape closes, focus
// returns to the button). Four views: checking, offline (the service is not running: lessons never
// depend on it), unpaired (paste the code once; kept in Dexie settings) and chat (tokens appear as
// they stream; Stop aborts the reply). The streamed text is the caption; nothing is spoken yet.
// A grounded answer (ADR 0031) ends with citation chips: a lesson chip opens that lesson step and
// closes the panel; a source chip opens the registry page in a new tab.
// App tools (BUD-03): a reply may ask the page to read the learner's own study record (it does,
// and the reply says "Libero looked at your progress") or to act. An action shows a card in the
// reply ("Open it" / "Not now"); nothing opens or saves without that tap, and a lesson opens after
// the reply has finished, closing the panel like a citation chip.
// Voice out (BUD-04, ADR 0033): a Voice toggle (off by default, remembered per origin, off for a
// visit that opens inside a lesson) speaks each sentence as it completes; the text stays the caption.
// Stop and "Stop speaking" silence it, and so do closing the panel and a new message. The voice code
// loads only on the first tap of the toggle; without the voice files the text still shows and a calm
// line says how to add them.
// The conversation itself stays in the page. What Libero learns about the learner (ADR 0034) lives in
// the learner's memory folder and is shown, approved and reverted in the "What I learned about you"
// card; closing the panel after a conversation tells the service the session ended (its review and
// one journal entry).
import { Dialog as BaseDialog } from "@base-ui/react/dialog";
import { type FormEvent, type KeyboardEvent, useEffect, useId, useRef, useState } from "react";
import { Link, useNavigate } from "react-router";
import { Button } from "../ui/Button.tsx";
import { TextInput } from "../ui/Field.tsx";
import { CloseIcon, CrossIcon } from "../ui/icons/index.tsx";
import type { CompanionPanelProps } from "./CompanionButton.tsx";
import {
  CHAT_LIMITS,
  type ChatTurn,
  type Cite,
  CompanionError,
  type CompanionFailure,
  checkHealth,
  checkPairing,
  fitHistory,
  sendToolResult,
  streamChat,
} from "./client.ts";
import MemoryCard from "./MemoryCard.tsx";
import { endSession } from "./memory-client.ts";
import { cleanToken, forgetPairing, readPairing, savePairing } from "./pairing.ts";
import {
  type ActionPlan,
  parseToolCall,
  planAction,
  READ_LABELS,
  runRead,
  saveNote,
} from "./tools.ts";
import { initialVoice, readVoicePref, tryWake, writeVoicePref } from "./voice/prefs.ts";
import { SentenceChunker } from "./voice/sentences.ts";
import type { Speaker, VoiceState } from "./voice/speaker.ts";

type View = "checking" | "offline" | "unpaired" | "chat";

type Plan = Exclude<ActionPlan, { kind: "unknown" }>;

interface Turn extends ChatTurn {
  id: number;
  stopped?: boolean;
  cites?: Cite[];
  /** What Libero read for this reply ("your progress"). */
  looked?: string[];
  /** An action waiting for the learner's tap. */
  ask?: { callId: string; plan: Plan };
}

/** Longest message, in characters; the service holds the same limit. */
export const MESSAGE_LIMIT = CHAT_LIMITS.turnChars;

export const COPY = {
  title: "Libero",
  subtitle: "Your study buddy. It runs on your PC, not on the internet.",
  checking: "Looking for Libero on this PC…",
  offlineLead: "Your buddy lives on your PC. Start it with",
  offlineTail: "in a terminal in the project folder, then press Check again.",
  offlineCalm: "Lessons never need Libero. Everything else keeps working.",
  httpsHint:
    "On this site the browser may ask to let the page reach apps on this device: allow it. Libero also needs this site’s address in BUDDY_ORIGINS before it answers here.",
  pairLead:
    "Paste the pairing code once. Libero printed it in the terminal the first time it started.",
  pairHelp: "Also saved in the file named token in your .klopp-companion folder.",
  badCode: "That doesn’t look like a pairing code. Copy all 43 characters from the terminal.",
  wrongCode: "Libero didn’t accept that code. Copy it again from the terminal.",
  savedRefused: "Libero didn’t accept the saved code. Paste the code from the terminal again.",
  empty:
    "Ask about your lessons, your progress or a study plan. Each answer shows where it is taught; what isn’t taught yet, Libero says so.",
  looked: "Libero looked at",
  askReview: "Open today’s review?",
  notNow: "Not now",
  voice: "Voice",
  stopSpeaking: "Stop speaking",
  voiceLoading: "Getting Libero’s voice ready. The first time takes a few seconds.",
  voiceMissing:
    "Libero’s voice isn’t on this PC yet. In a terminal run npm run buddy:voices, then turn Voice on again. The text still shows.",
  voiceFailed: "Libero’s voice couldn’t start in this browser. The text still shows.",
  citesLabel: "Where this is taught",
  newTab: "(opens in a new tab)",
  modelDown: "Libero is running but its model isn’t answering. Start Ollama, then send again.",
  stopped: "Stopped.",
  lost: "Libero stopped answering. Check that npm run buddy is still running.",
  refused:
    "Libero refused this request. If you opened the app at a new address, add it to BUDDY_ORIGINS and restart Libero.",
  busy: "Libero is getting messages faster than it can answer. Wait a few seconds, then send again.",
  tooLong:
    "That conversation got too long for Libero, so it starts fresh from here. Your message is back in the box: send it again.",
} as const;

function modelMissing(model: string): string {
  return `The model isn’t on this PC yet. In a terminal run: ollama pull ${model || "gemma4:12b"}`;
}

const POPUP =
  "fixed z-50 flex flex-col gap-4 border-control-border bg-surface-raised p-4 font-sans text-ink outline-none transition-[opacity,translate] duration-(--duration-ui) ease-(--ease-ui) data-ending-style:opacity-0 data-starting-style:opacity-0 " +
  // Bottom sheet below 768 px, side panel from 768 px.
  "inset-x-0 bottom-0 max-h-[85dvh] rounded-t-lg border-t data-ending-style:translate-y-4 data-starting-style:translate-y-4 " +
  "md:inset-x-auto md:top-0 md:right-0 md:bottom-0 md:max-h-none md:w-[26rem] md:rounded-none md:border-t-0 md:border-l md:p-6 md:data-ending-style:translate-x-4 md:data-ending-style:translate-y-0 md:data-starting-style:translate-x-4 md:data-starting-style:translate-y-0";
const BACKDROP =
  "fixed inset-0 z-40 min-h-dvh bg-ink/40 transition-opacity duration-(--duration-ui) ease-(--ease-ui) data-ending-style:opacity-0 data-starting-style:opacity-0";
const TITLE = "font-display text-heading [font-stretch:var(--font-display-stretch)]";
const LINE = "text-body text-ink";
const MUTED = "text-label text-ink-muted";

const CHIP =
  "inline-flex min-h-11 max-w-full items-center rounded-sm border border-control-border px-2 font-semibold text-label text-ink no-underline hov:bg-surface-panel fv:outline-2 fv:outline-offset-2 fv:outline-focus-ring";

/** One citation: an in-app link, an external https link in a new tab, or plain text. */
function CiteChip({ cite, onFollow }: { cite: Cite; onFollow: () => void }) {
  const label = <span className="min-w-0 truncate">{cite.label}</span>;
  if (cite.href?.startsWith("/")) {
    return (
      <Link to={cite.href} onClick={onFollow} className={CHIP} data-cite={cite.id}>
        {label}
      </Link>
    );
  }
  if (cite.href) {
    return (
      <a
        href={cite.href}
        target="_blank"
        rel="noopener noreferrer"
        className={CHIP}
        data-cite={cite.id}
      >
        {label}
        <span className="sr-only"> {COPY.newTab}</span>
      </a>
    );
  }
  return (
    <span className={CHIP} data-cite={cite.id}>
      {label}
    </span>
  );
}

/** The question and the "yes" button of an action card. */
function askWords(plan: Plan): { question: string; yes: string } {
  if (plan.kind === "open") return { question: `Open “${plan.title}”?`, yes: "Open it" };
  if (plan.kind === "review") return { question: COPY.askReview, yes: "Open review" };
  return { question: `Save this note on “${plan.title}”?`, yes: "Save note" };
}

function ErrorLine({ children }: { children: string }) {
  return (
    <p role="alert" className="flex items-start gap-1 text-label text-danger">
      <CrossIcon className="mt-0.5 size-4 shrink-0" />
      <span className="min-w-0 break-words">{children}</span>
    </p>
  );
}

export default function CompanionPanel({ open, onOpenChange }: CompanionPanelProps) {
  const [view, setView] = useState<View>("checking");
  const [token, setToken] = useState<string | null>(null);
  const [model, setModel] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [codeError, setCodeError] = useState<string | undefined>(undefined);
  const [pairing, setPairing] = useState(false);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [draft, setDraft] = useState("");
  const [streaming, setStreaming] = useState(false);
  const controller = useRef<AbortController | null>(null);
  /** Where a confirmed open_lesson or start_review goes once the reply has finished. */
  const pendingNav = useRef<string | null>(null);
  const navigate = useNavigate();
  const [voiceOn, setVoiceOn] = useState(() =>
    initialVoice(globalThis.location?.pathname ?? "/", readVoicePref()),
  );
  const [voiceState, setVoiceState] = useState<VoiceState | null>(null);
  const [voiceNote, setVoiceNote] = useState<string | null>(null);
  /** Where the voice runs ("webgpu", "wasm"), for the toggle's data attribute (live checks). */
  const [voiceDevice, setVoiceDevice] = useState<string | null>(null);
  const speaker = useRef<Speaker | null>(null);
  /** Bumped after every reply, so the memory card reloads. */
  const [memoryKey, setMemoryKey] = useState(0);
  /** How many turns the last session end covered, so one conversation is ended once. */
  const ended = useRef(0);
  const nextId = useRef(1);
  const logRef = useRef<HTMLDivElement>(null);
  const fieldId = useId();

  async function find(): Promise<void> {
    setView("checking");
    setNotice(null);
    if (!(await checkHealth())) {
      setView("offline");
      return;
    }
    const saved = await readPairing();
    if (!saved) {
      setView("unpaired");
      return;
    }
    try {
      const result = await checkPairing(saved.token);
      setToken(saved.token);
      setModel(result.model);
      setNotice(result.modelReachable ? null : COPY.modelDown);
      setView("chat");
    } catch (error) {
      if (error instanceof CompanionError && error.reason === "unpaired") {
        setCodeError(COPY.savedRefused);
        setView("unpaired");
      } else {
        setView("offline");
      }
    }
  }

  // Look for the service each time the panel opens (the open follows the learner's click).
  // biome-ignore lint/correctness/useExhaustiveDependencies: find() reads only setters and the store.
  useEffect(() => {
    if (open && !streaming) void find();
  }, [open]);

  // Closing the panel stops a reply in progress and its speech, and ends the session for Libero's
  // memory.
  // biome-ignore lint/correctness/useExhaustiveDependencies: only the close matters, not each turn.
  useEffect(() => {
    if (open) return;
    controller.current?.abort();
    speaker.current?.stop();
    // Only the turns since the last session end go (IN-06), so each journal entry counts each
    // message once however often the panel is reopened.
    const fresh = turns.slice(turns.length > ended.current ? ended.current : 0);
    if (token && fresh.some((t) => t.role === "user") && turns.length !== ended.current) {
      ended.current = turns.length;
      void endSession(token, fitHistory(fresh));
    }
  }, [open]);

  // The voice worker and audio device go when the panel goes.
  useEffect(() => () => speaker.current?.dispose(), []);

  /**
   * Load the voice (first time only); call inside the learner's tap or key press, which opens the
   * audio. Resolves once the speaker exists; the model keeps loading, and sentences wait for it.
   */
  async function wakeVoice(): Promise<void> {
    if (speaker.current) {
      if (speaker.current.current === "unavailable") void speaker.current.start();
      return;
    }
    const { Speaker } = await import("./voice/speaker.ts");
    const next = new Speaker({
      onState: (state, detail) => {
        setVoiceState(state);
        if ((state === "ready" || state === "speaking") && detail) setVoiceDevice(detail);
        if (state === "unavailable") {
          setVoiceNote(detail === "voices-missing" ? COPY.voiceMissing : COPY.voiceFailed);
        } else if (state === "loading") {
          setVoiceNote(COPY.voiceLoading);
        } else {
          setVoiceNote(null);
        }
      },
    });
    speaker.current = next;
    void next.start();
  }

  /** Wake the voice; a failure shows the calm line and leaves the chat as it was (WR-04). */
  function wakeSafely(): Promise<boolean> {
    return tryWake(wakeVoice, () => {
      speaker.current = null;
      setVoiceState("unavailable");
      setVoiceNote(COPY.voiceFailed);
    });
  }

  function toggleVoice() {
    const next = !voiceOn;
    setVoiceOn(next);
    writeVoicePref(next);
    if (next) void wakeSafely();
    else {
      speaker.current?.stop();
      setVoiceNote(null);
    }
  }

  // Keep the newest words in view while they stream.
  useEffect(() => {
    const log = logRef.current;
    if (log) log.scrollTop = log.scrollHeight;
  });

  async function pair(event: FormEvent) {
    event.preventDefault();
    const clean = cleanToken(code);
    if (!clean) {
      setCodeError(COPY.badCode);
      return;
    }
    setPairing(true);
    try {
      const result = await checkPairing(clean);
      await savePairing(clean);
      setToken(clean);
      setModel(result.model);
      setNotice(result.modelReachable ? null : COPY.modelDown);
      setCode("");
      setCodeError(undefined);
      setView("chat");
    } catch (error) {
      if (error instanceof CompanionError && error.reason === "unpaired") {
        setCodeError(COPY.wrongCode);
      } else {
        setView("offline");
      }
    } finally {
      setPairing(false);
    }
  }

  function failureLine(reason: CompanionFailure): string {
    if (reason === "model-missing") return modelMissing(model);
    if (reason === "model-unavailable") return COPY.modelDown;
    if (reason === "refused") return COPY.refused;
    if (reason === "busy") return COPY.busy;
    if (reason === "too-long") return COPY.tooLong;
    return COPY.lost;
  }

  const updateTurn = (id: number, update: (t: Turn) => Turn) =>
    setTurns((prev) => prev.map((t) => (t.id === id ? update(t) : t)));

  /** Run one tool call of the reply `replyId`: a read at once, an action as a card to confirm. */
  async function onToolCall(line: unknown, replyId: number, key: string) {
    const call = parseToolCall(line);
    if (!call) return;
    if (!call.confirm) {
      const label = READ_LABELS[call.name] ?? call.name;
      updateTurn(replyId, (t) => ({ ...t, looked: [...(t.looked ?? []), label] }));
      const answer = call.args === null ? { status: "unavailable" } : await runRead(call.name);
      await sendToolResult(key, call.callId, answer);
      return;
    }
    const plan = planAction(call);
    if (plan.kind === "unknown") {
      await sendToolResult(key, call.callId, { status: "unknown-id" });
      return;
    }
    updateTurn(replyId, (t) => ({ ...t, ask: { callId: call.callId, plan } }));
  }

  /** The learner's tap on an action card. */
  async function answerAsk(turnId: number, ask: NonNullable<Turn["ask"]>, yes: boolean) {
    if (!token) return;
    updateTurn(turnId, (t) => ({ ...t, ask: undefined }));
    if (!yes) {
      await sendToolResult(token, ask.callId, { status: "declined" });
      return;
    }
    if (ask.plan.kind === "note") {
      await sendToolResult(token, ask.callId, await saveNote(ask.plan));
      return;
    }
    pendingNav.current = ask.plan.href;
    if (!(await sendToolResult(token, ask.callId, { status: "done" }))) pendingNav.current = null;
  }

  async function send() {
    const text = draft.trim();
    if (text === "" || streaming || !token) return;
    const userTurn: Turn = { id: nextId.current++, role: "user", content: text };
    const replyId = nextId.current++;
    // Only what fits the service's limits goes out (WR-03); the panel keeps the whole conversation.
    const history = fitHistory([...turns, userTurn]);
    setTurns((prev) => [...prev, userTurn, { id: replyId, role: "assistant", content: "" }]);
    setDraft("");
    setNotice(null);
    setStreaming(true);
    const abort = new AbortController();
    controller.current = abort;
    pendingNav.current = null;
    const appendTo = (update: (t: Turn) => Turn) => updateTurn(replyId, update);
    const key = token;
    // Voice remembered as on: the first message (a key press or tap) wakes it.
    if (voiceOn && !speaker.current) await wakeSafely();
    // Voice: each completed sentence is spoken while the rest still arrives.

    const voice = voiceOn ? speaker.current : null;
    const chunker = voice ? new SentenceChunker() : null;
    voice?.beginReply();
    try {
      const result = await streamChat({
        token,
        messages: history,
        signal: abort.signal,
        onToken: (piece) => {
          appendTo((t) => ({ ...t, content: t.content + piece }));
          if (voice && chunker) for (const sentence of chunker.push(piece)) voice.say(sentence);
        },
        onCites: (cites) => appendTo((t) => ({ ...t, cites })),
        onToolCall: (line) => void onToolCall(line, replyId, key),
      });
      if (result === "done" && voice && chunker) {
        for (const sentence of chunker.flush()) voice.say(sentence);
      }
      if (result === "stopped") appendTo((t) => ({ ...t, stopped: true }));
      const target = pendingNav.current;
      if (result === "done" && target) {
        // The confirmed lesson or review opens once the reply is complete (like a citation chip).
        void navigate(target);
        onOpenChange(false);
      }
    } catch (error) {
      const reason = error instanceof CompanionError ? error.reason : "offline";
      const answered = (prev: Turn[]) => prev.some((t) => t.id === replyId && t.content !== "");
      setTurns((prev) => {
        // A conversation the service cannot take starts fresh (WR-03).
        if (reason === "too-long") return [];
        // Drop an empty reply bubble; keep any words that did arrive.
        if (answered(prev)) return prev;
        // Nothing came back: the failed message leaves the log, so a retry does not grow it.
        return prev.filter((t) => t.id !== replyId && t.id !== userTurn.id);
      });
      // The unsent message goes back into the box to send again.
      if (reason !== "unpaired") setDraft((current) => (current === "" ? text : current));
      if (reason === "unpaired") {
        setCodeError(COPY.savedRefused);
        setView("unpaired");
      } else {
        setNotice(failureLine(reason));
      }
    } finally {
      if (controller.current === abort) controller.current = null;
      pendingNav.current = null;
      // An action card left unanswered when the reply ends is gone: the service stopped waiting.
      appendTo((t) => (t.ask ? { ...t, ask: undefined } : t));
      setStreaming(false);
      setMemoryKey((key) => key + 1);
    }
  }

  function stop() {
    controller.current?.abort();
    speaker.current?.stop();
  }

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      void send();
    }
  }

  async function forget() {
    controller.current?.abort();
    await forgetPairing();
    setToken(null);
    setTurns([]);
    ended.current = 0;
    setCodeError(undefined);
    setView("unpaired");
  }

  return (
    <BaseDialog.Root open={open} onOpenChange={(next) => onOpenChange(next)}>
      <BaseDialog.Portal>
        <BaseDialog.Backdrop className={BACKDROP} />
        <BaseDialog.Popup data-companion-panel data-view={view} className={POPUP}>
          <div className="flex items-start justify-between gap-4">
            <div className="flex min-w-0 flex-col gap-1">
              <BaseDialog.Title className={TITLE}>{COPY.title}</BaseDialog.Title>
              <BaseDialog.Description className={MUTED}>{COPY.subtitle}</BaseDialog.Description>
            </div>
            <BaseDialog.Close render={<Button variant="icon" aria-label="Close" />}>
              <CloseIcon />
            </BaseDialog.Close>
          </div>

          {view === "checking" ? (
            <p role="status" className={LINE}>
              {COPY.checking}
            </p>
          ) : null}

          {view === "offline" ? (
            <div className="flex flex-col gap-3" data-companion-offline>
              <p className={LINE}>
                {COPY.offlineLead} <code className="font-mono text-label">npm run buddy</code>{" "}
                {COPY.offlineTail}
              </p>
              <p className={MUTED}>{COPY.offlineCalm}</p>
              {typeof window !== "undefined" && window.location.protocol === "https:" ? (
                <p className={MUTED}>{COPY.httpsHint}</p>
              ) : null}
              <div>
                <Button onClick={() => void find()}>Check again</Button>
              </div>
            </div>
          ) : null}

          {view === "unpaired" ? (
            <form
              className="flex flex-col gap-3"
              onSubmit={(e) => void pair(e)}
              data-companion-pair
            >
              <p className={LINE}>{COPY.pairLead}</p>
              <TextInput
                label="Pairing code"
                name="companion-code"
                value={code}
                onValueChange={(next) => {
                  setCode(next);
                  if (codeError) setCodeError(undefined);
                }}
                maxLength={200}
                description={COPY.pairHelp}
                error={codeError}
              />
              <div>
                <Button type="submit" loading={pairing}>
                  Pair
                </Button>
              </div>
            </form>
          ) : null}

          {view === "chat" ? (
            <div className="flex min-h-0 flex-1 flex-col gap-3" data-companion-chat>
              <div
                ref={logRef}
                role="log"
                aria-live="polite"
                aria-busy={streaming}
                aria-label="Conversation with Libero"
                // biome-ignore lint/a11y/noNoninteractiveTabindex: a scrolling log must be keyboard reachable (axe scrollable-region-focusable).
                tabIndex={0}
                className="min-h-32 flex-1 overflow-y-auto outline-offset-2 focus-visible:outline-2 focus-visible:outline-focus-ring"
              >
                <ol className="m-0 flex list-none flex-col gap-3 p-0">
                  {turns.length === 0 ? <li className={MUTED}>{COPY.empty}</li> : null}
                  {turns.map((turn) => (
                    <li
                      key={turn.id}
                      data-turn={turn.role}
                      className={`flex flex-col gap-1 rounded-md px-3 py-2 ${turn.role === "user" ? "ml-8 bg-surface-panel" : "mr-8 border border-control-border"}`}
                    >
                      <span className="text-label font-semibold">
                        {turn.role === "user" ? "You" : "Libero"}
                      </span>
                      {turn.looked && turn.looked.length > 0 ? (
                        <span className={MUTED} data-turn-looked>
                          {COPY.looked} {turn.looked.join(", ")}.
                        </span>
                      ) : null}
                      <span className="whitespace-pre-wrap break-words text-body" data-turn-text>
                        {turn.content}
                      </span>
                      {turn.ask ? (
                        <fieldset
                          aria-labelledby={`ask-${turn.id}`}
                          className="m-0 flex min-w-0 flex-col gap-2 rounded-sm border border-control-border p-3"
                          data-turn-ask={turn.ask.plan.kind}
                        >
                          <p id={`ask-${turn.id}`} className="text-body">
                            {askWords(turn.ask.plan).question}
                          </p>
                          {turn.ask.plan.kind === "note" ? (
                            <blockquote className="m-0 border-control-border border-l-2 pl-3 text-label">
                              {turn.ask.plan.text}
                            </blockquote>
                          ) : null}
                          <div className="flex flex-wrap gap-2">
                            <Button
                              onClick={() => {
                                const ask = turn.ask;
                                if (ask) void answerAsk(turn.id, ask, true);
                              }}
                            >
                              {askWords(turn.ask.plan).yes}
                            </Button>
                            <Button
                              variant="quiet"
                              onClick={() => {
                                const ask = turn.ask;
                                if (ask) void answerAsk(turn.id, ask, false);
                              }}
                            >
                              {COPY.notNow}
                            </Button>
                          </div>
                        </fieldset>
                      ) : null}

                      {turn.cites && turn.cites.length > 0 ? (
                        <ul
                          aria-label={COPY.citesLabel}
                          className="m-0 flex list-none flex-wrap gap-2 p-0 pt-1"
                          data-turn-cites
                        >
                          {turn.cites.map((cite) => (
                            <li key={cite.id} className="min-w-0 max-w-full">
                              <CiteChip cite={cite} onFollow={() => onOpenChange(false)} />
                            </li>
                          ))}
                        </ul>
                      ) : null}
                      {turn.stopped ? <span className={MUTED}>{COPY.stopped}</span> : null}
                    </li>
                  ))}
                </ol>
              </div>
              {token ? <MemoryCard token={token} refreshKey={memoryKey} /> : null}
              {notice ? <ErrorLine>{notice}</ErrorLine> : null}
              {voiceOn && voiceNote ? (
                <p className={MUTED} role="status" data-voice-note>
                  {voiceNote}
                </p>
              ) : null}

              <form
                className="flex flex-col gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  void send();
                }}
              >
                <label htmlFor={fieldId} className="text-label font-semibold">
                  Message Libero
                </label>
                <textarea
                  id={fieldId}
                  name="companion-message"
                  rows={2}
                  maxLength={MESSAGE_LIMIT}
                  autoComplete="off"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={onKeyDown}
                  className="w-full resize-y rounded-sm border border-control-border bg-surface-page px-3 py-2 text-body text-ink outline-offset-2 focus-visible:outline-2 focus-visible:outline-focus-ring"
                />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  {streaming ? (
                    <Button variant="quiet" onClick={stop}>
                      Stop
                    </Button>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2">
                      <Button type="submit" disabled={draft.trim() === ""}>
                        Send
                      </Button>
                      {voiceState === "speaking" ? (
                        <Button variant="quiet" onClick={() => speaker.current?.stop()}>
                          {COPY.stopSpeaking}
                        </Button>
                      ) : null}
                    </div>
                  )}
                  <Button
                    variant="quiet"
                    aria-pressed={voiceOn}
                    onClick={toggleVoice}
                    data-voice-state={voiceOn ? (voiceState ?? "loading") : "off"}
                    data-voice-device={voiceDevice ?? undefined}
                  >
                    {COPY.voice}
                  </Button>

                  <Button variant="quiet" onClick={() => void forget()}>
                    Forget pairing
                  </Button>
                </div>
              </form>
            </div>
          ) : null}
        </BaseDialog.Popup>
      </BaseDialog.Portal>
    </BaseDialog.Root>
  );
}
