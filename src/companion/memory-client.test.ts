// @vitest-environment node
// The memory card's client (ADR 0034, BUD-06): the token only in the header with the loopback hint,
// the record checked into a typed shape (bad ids and shapes dropped), and the plain words the card
// shows. A fake fetch stands in for the service.
import { describe, expect, it } from "vitest";
import { BUDDY_URL } from "./client.ts";
import {
  changeWords,
  endSession,
  keyed,
  parseRecord,
  proposalWords,
  REFUSAL_WORDS,
  readMemory,
  revertChange,
} from "./memory-client.ts";

const TOKEN = "t".repeat(43);
const SHA = "a".repeat(40);

function fake(reply: () => Response) {
  const calls: { url: string; init: RequestInit & { targetAddressSpace?: string } }[] = [];
  const impl = (async (url: string, init: RequestInit) => {
    calls.push({ url, init });
    return reply();
  }) as unknown as typeof fetch;
  return { impl, calls };
}

describe("memory client", () => {
  it("posts to the service with the token in the header and the loopback hint", async () => {
    const { impl, calls } = fake(() => Response.json({ ok: true, writable: true }));
    const record = await readMemory(TOKEN, impl);
    expect(record).toEqual({
      writable: true,
      heldBack: 0,
      soul: "ok",
      notes: { user: [], memory: [] },
      changes: [],
      proposals: [],
    });
    expect(calls[0]?.url).toBe(`${BUDDY_URL}/memory/record`);
    expect(calls[0]?.url).not.toContain(TOKEN);
    expect((calls[0]?.init.headers as Record<string, string> | undefined)?.Authorization).toBe(
      `Bearer ${TOKEN}`,
    );
    expect(calls[0]?.init.targetAddressSpace).toBe("loopback");
    expect(calls[0]?.init.credentials).toBe("omit");
    await revertChange(TOKEN, SHA, impl);
    expect(JSON.parse(String(calls[1]?.init.body))).toEqual({ sha: SHA });
  });

  it("reads how many hand-typed lines were held back, and nothing else (WR-03)", () => {
    expect(parseRecord({ heldBack: 2 }).heldBack).toBe(2);
    for (const bad of [-1, 1.5, "3", null]) expect(parseRecord({ heldBack: bad }).heldBack).toBe(0);
  });

  it("a declined revert names its reason; a non-JSON reply is a refusal (IN-04)", async () => {
    const declined = revertChange(
      TOKEN,
      SHA,
      fake(() => Response.json({ ok: false, error: "already-reverted" }, { status: 409 })).impl,
    );
    await expect(declined).rejects.toMatchObject({
      name: "MemoryRefusal",
      code: "already-reverted",
    });
    expect(REFUSAL_WORDS["already-reverted"]).toBe("That change was already undone.");
    // An unknown code stays a plain refusal.
    await expect(
      revertChange(TOKEN, SHA, fake(() => Response.json({ error: "x" }, { status: 409 })).impl),
    ).rejects.toMatchObject({ reason: "refused" });
    await expect(
      readMemory(TOKEN, fake(() => new Response("<html>", { status: 200 })).impl),
    ).rejects.toMatchObject({ reason: "refused" });
  });

  it("reads the SOUL Core status, defaulting to ok (IN-02)", () => {
    expect(parseRecord({ soul: "edited" }).soul).toBe("edited");
    expect(parseRecord({ soul: "<b>" }).soul).toBe("ok");
  });

  it("keys repeated lines apart (IN-05)", () => {
    expect(keyed(["A.", "B.", "A."]).map((k) => k.key)).toEqual(["A.", "B.", "A.#2"]);
  });

  it("maps failures like the chat client", async () => {
    await expect(
      readMemory(TOKEN, fake(() => Response.json({}, { status: 401 })).impl),
    ).rejects.toMatchObject({ reason: "unpaired" });
    await expect(
      readMemory(TOKEN, fake(() => Response.json({}, { status: 409 })).impl),
    ).rejects.toMatchObject({ reason: "refused" });
    // A session end never throws: the panel is closing.
    await expect(
      endSession(
        TOKEN,
        [{ role: "user", content: "Hi" }],
        fake(() => {
          throw new TypeError("offline");
        }).impl,
      ),
    ).resolves.toBe(undefined);
  });

  it("drops anything that is not the expected shape", () => {
    const record = parseRecord({
      writable: true,
      notes: { user: ["Studies best in the mornings.", 7, ""], memory: "nope" },
      changes: [
        {
          sha: SHA,
          when: "2026-12-04T10:00:00Z",
          source: "review",
          op: "add",
          status: "new",
          lines: [
            { change: "added", target: "user", text: "Studies best in the mornings." },
            { change: "added", target: "../SOUL.md", text: "x" },
          ],
        },
        { sha: "HEAD", lines: [] },
      ],
      proposals: [
        { id: "0123456789ab", op: "remove", target: "user", old: "Likes maps.", text: null },
        { id: "../../x", op: "remove", target: "user" },
      ],
    });
    expect(record.notes).toEqual({ user: ["Studies best in the mornings."], memory: [] });
    expect(record.changes).toHaveLength(1);
    expect(record.changes[0]?.lines).toHaveLength(1);
    expect(record.proposals).toHaveLength(1);
  });

  it("says each change in plain words", () => {
    const [change] = parseRecord({
      changes: [
        {
          sha: SHA,
          lines: [
            { change: "added", target: "user", text: "Studies best in the mornings." },
            { change: "removed", target: "memory", text: "Plans to finish Track 1." },
          ],
        },
      ],
    }).changes;
    expect(change && changeWords(change)).toEqual([
      "Added to your profile: “Studies best in the mornings.”",
      "Removed from your study notes: “Plans to finish Track 1.”",
    ]);
    expect(
      proposalWords({ id: "0123456789ab", op: "replace", target: "user", old: "A.", text: "B." }),
    ).toBe("Change “A.” to “B.” in your profile");
  });
});
