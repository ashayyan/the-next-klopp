// "What I learned about you" (ADR 0034, BUD-06, CONTEXT D-04): the reviewable, revertible record of
// Libero's memory, inside the companion panel. A disclosure, closed by default so the chat keeps its
// room. Open, it lists the latest memory changes in plain words, each with Approve (keep) and
// Revert (a git revert in the learner's memory folder), the changes waiting for the learner (Apply
// or Dismiss), and what Libero keeps now. It reloads after every reply, because the background
// review may have learned something.
import { useEffect, useId, useState } from "react";
import { Button } from "../ui/Button.tsx";
import {
  approveChange,
  changeWords,
  keyed,
  type MemoryRecord,
  MemoryRefusal,
  proposalWords,
  REFUSAL_WORDS,
  readMemory,
  resolveProposal,
  revertChange,
  SOURCE_WORDS,
} from "./memory-client.ts";

export const MEMORY_COPY = {
  title: "What I learned about you",
  lead: "Everything Libero keeps about you is here and in your .klopp-companion folder. Approve what is right; Revert undoes a change.",
  empty: "Nothing yet. Tell Libero how you like to study, or say “Remember that …”.",
  readOnly: "Git isn’t installed on this PC, so Libero can’t keep notes yet.",
  heldBack: (n: number) =>
    `${n === 1 ? "One line" : `${n} lines`} you typed into your notes looked like a password, link, path or instruction, so Libero moved ${n === 1 ? "it" : "them"} to held-back.md in your notes folder. ${n === 1 ? "It is" : "They are"} never saved in the history or read by Libero.`,
  soulEdited:
    "The Core section of SOUL.md no longer matches its lock: it was changed outside Libero, by hand or by another program. Check that file in your notes folder.",
  loading: "Reading Libero’s notes…",
  failed: "Libero’s notes didn’t load. Check that npm run buddy is still running.",
  waiting: "Waiting for you",
  changes: "Latest changes",
  now: "Libero keeps now",
  kept: "Approved",
  reverted: "Undone",
} as const;

const MUTED = "text-label text-ink-muted";
const HEADING = "m-0 text-label font-semibold";

function when(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

export interface MemoryCardProps {
  token: string;
  /** Changes after every reply, so the card reloads. */
  refreshKey: number;
}

export default function MemoryCard({ token, refreshKey }: MemoryCardProps) {
  const [open, setOpen] = useState(false);
  const [record, setRecord] = useState<MemoryRecord | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const regionId = useId();

  // biome-ignore lint/correctness/useExhaustiveDependencies: refreshKey is the reload signal.
  useEffect(() => {
    if (!open) return;
    let live = true;
    setFailed(false);
    readMemory(token).then(
      (next) => {
        if (live) setRecord(next);
      },
      () => {
        if (live) setFailed(true);
      },
    );
    return () => {
      live = false;
    };
  }, [open, token, refreshKey]);

  async function act(key: string, run: () => Promise<MemoryRecord>) {
    setBusy(key);
    setNotice(null);
    try {
      setRecord(await run());
      setFailed(false);
    } catch (error) {
      if (error instanceof MemoryRefusal) {
        // A declined action says why in plain words, and the list is read again (IN-04): the
        // service is running, so "notes didn't load" would be wrong.
        setNotice(REFUSAL_WORDS[error.code] ?? null);
        setFailed(false);
        try {
          setRecord(await readMemory(token));
        } catch {
          setFailed(true);
        }
      } else {
        // Any other failure, CompanionError or not, is shown, never thrown out of a click.
        setFailed(true);
      }
    } finally {
      setBusy(null);
    }
  }

  const notes = record ? [...record.notes.user, ...record.notes.memory] : [];
  const empty = record !== null && record.changes.length === 0 && notes.length === 0;

  return (
    <section
      className="flex flex-col gap-2 rounded-md border border-control-border px-3 py-2"
      data-memory-card
    >
      <Button
        variant="quiet"
        aria-expanded={open}
        aria-controls={regionId}
        onClick={() => setOpen((value) => !value)}
      >
        {MEMORY_COPY.title}
      </Button>
      {open ? (
        <div id={regionId} className="flex max-h-56 flex-col gap-3 overflow-y-auto">
          <p className={MUTED}>{MEMORY_COPY.lead}</p>
          {failed ? (
            <p role="alert" className="text-label text-danger">
              {MEMORY_COPY.failed}
            </p>
          ) : null}
          {notice ? (
            <p role="status" className="text-label" data-memory-notice>
              {notice}
            </p>
          ) : null}
          {record === null && !failed ? (
            <p role="status" className={MUTED}>
              {MEMORY_COPY.loading}
            </p>
          ) : null}
          {record && !record.writable ? <p className={MUTED}>{MEMORY_COPY.readOnly}</p> : null}
          {record && record.soul !== "ok" ? (
            <p className="text-label" data-memory-soul={record.soul}>
              {MEMORY_COPY.soulEdited}
            </p>
          ) : null}
          {record && record.heldBack > 0 ? (
            <p className={MUTED} data-memory-held-back>
              {MEMORY_COPY.heldBack(record.heldBack)}
            </p>
          ) : null}
          {empty ? <p className={MUTED}>{MEMORY_COPY.empty}</p> : null}

          {record && record.proposals.length > 0 ? (
            <div className="flex flex-col gap-2">
              <h3 className={HEADING}>{MEMORY_COPY.waiting}</h3>
              <ul className="m-0 flex list-none flex-col gap-2 p-0">
                {record.proposals.map((p) => (
                  <li key={p.id} className="flex flex-col gap-1" data-memory-proposal={p.id}>
                    <span className="break-words text-body">{proposalWords(p)}</span>
                    <span className="flex flex-wrap gap-2">
                      <Button
                        variant="quiet"
                        loading={busy === `a${p.id}`}
                        onClick={() =>
                          void act(`a${p.id}`, () => resolveProposal(token, p.id, "apply"))
                        }
                      >
                        Apply
                      </Button>
                      <Button
                        variant="quiet"
                        loading={busy === `d${p.id}`}
                        onClick={() =>
                          void act(`d${p.id}`, () => resolveProposal(token, p.id, "dismiss"))
                        }
                      >
                        Dismiss
                      </Button>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {record && record.changes.length > 0 ? (
            <div className="flex flex-col gap-2">
              <h3 className={HEADING}>{MEMORY_COPY.changes}</h3>
              <ul className="m-0 flex list-none flex-col gap-3 p-0">
                {record.changes.map((change) => {
                  const words = changeWords(change);
                  const label = words.join(" ");
                  return (
                    <li
                      key={change.sha}
                      className="flex flex-col gap-1"
                      data-memory-change={change.sha}
                      data-status={change.status}
                    >
                      <span className={MUTED}>
                        {SOURCE_WORDS[change.source]}
                        {change.when ? ` · ${when(change.when)}` : ""}
                      </span>
                      {keyed(words).map(({ key, text: line }) => (
                        <span
                          key={key}
                          className={`break-words text-body ${change.status === "reverted" ? "line-through text-ink-muted" : ""}`}
                        >
                          {line}
                        </span>
                      ))}
                      {change.status === "reverted" ? (
                        <span className={MUTED}>{MEMORY_COPY.reverted}</span>
                      ) : (
                        <span className="flex flex-wrap items-center gap-2">
                          {change.status === "kept" ? (
                            <span className={MUTED}>{MEMORY_COPY.kept}</span>
                          ) : (
                            <Button
                              variant="quiet"
                              aria-label={`Approve: ${label}`}
                              loading={busy === `k${change.sha}`}
                              onClick={() =>
                                void act(`k${change.sha}`, () => approveChange(token, change.sha))
                              }
                            >
                              Approve
                            </Button>
                          )}
                          <Button
                            variant="quiet"
                            aria-label={`Revert: ${label}`}
                            loading={busy === `r${change.sha}`}
                            onClick={() =>
                              void act(`r${change.sha}`, () => revertChange(token, change.sha))
                            }
                          >
                            Revert
                          </Button>
                        </span>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          ) : null}

          {notes.length > 0 ? (
            <div className="flex flex-col gap-1">
              <h3 className={HEADING}>{MEMORY_COPY.now}</h3>
              <ul className="m-0 flex list-disc flex-col gap-1 pl-5" data-memory-notes>
                {keyed(notes).map(({ key, text: note }) => (
                  <li key={key} className="break-words text-body">
                    {note}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
