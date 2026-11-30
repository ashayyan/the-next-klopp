// @vitest-environment node
// The goals autosave scheduler with a fake clock (07-14, D-29): a text change saves after 600 ms of quiet
// or on blur, once; a choice saves at once; the first success of a visit is flagged; a failed save is
// reported and the next change still saves.
import { describe, expect, it } from "vitest";
import { type Clock, createAutosave, flushOnHide, IDLE_MS } from "./autosave.ts";

function fakeClock() {
  let now = 0;
  let next = 1;
  const timers = new Map<number, { at: number; run: () => void }>();
  const clock: Clock = {
    set: (run, ms) => {
      const id = next++;
      timers.set(id, { at: now + ms, run });
      return id;
    },
    clear: (handle) => {
      timers.delete(handle as number);
    },
  };
  return {
    clock,
    tick(ms: number) {
      now += ms;
      for (const [id, timer] of [...timers]) {
        if (timer.at <= now) {
          timers.delete(id);
          timer.run();
        }
      }
    },
    waiting: () => timers.size,
  };
}

function setup(results: boolean[] = []) {
  const fake = fakeClock();
  const saves: number[] = [];
  const reports: boolean[] = [];
  let errors = 0;
  const autosave = createAutosave({
    save: async () => {
      saves.push(saves.length + 1);
      return results[saves.length - 1] ?? true;
    },
    onSaved: (first) => reports.push(first),
    onError: () => {
      errors += 1;
    },
    clock: fake.clock,
  });
  return { fake, autosave, saves, reports, errors: () => errors };
}

describe("createAutosave", () => {
  it("uses 600 ms as the quiet time", () => {
    expect(IDLE_MS).toBe(600);
  });

  it("saves a text change once after 600 ms of quiet", async () => {
    const { fake, autosave, saves } = setup();
    autosave.type();
    fake.tick(599);
    await autosave.settled();
    expect(saves).toHaveLength(0);
    fake.tick(1);
    await autosave.settled();
    expect(saves).toHaveLength(1);
    fake.tick(5000);
    await autosave.settled();
    expect(saves).toHaveLength(1);
  });

  it("restarts the wait on every keystroke, so a burst saves once", async () => {
    const { fake, autosave, saves } = setup();
    autosave.type();
    fake.tick(400);
    autosave.type();
    fake.tick(400);
    autosave.type();
    fake.tick(599);
    await autosave.settled();
    expect(saves).toHaveLength(0);
    fake.tick(1);
    await autosave.settled();
    expect(saves).toHaveLength(1);
  });

  it("saves on blur and does not save again when the timer would have run", async () => {
    const { fake, autosave, saves } = setup();
    autosave.type();
    autosave.flush();
    await autosave.settled();
    expect(saves).toHaveLength(1);
    expect(fake.waiting()).toBe(0);
    fake.tick(2000);
    await autosave.settled();
    expect(saves).toHaveLength(1);
  });

  it("does nothing on blur when no text change is waiting", async () => {
    const { autosave, saves } = setup();
    autosave.flush();
    await autosave.settled();
    expect(saves).toHaveLength(0);
  });

  it("saves a choice at once and drops a waiting text save into the same one", async () => {
    const { fake, autosave, saves } = setup();
    autosave.type();
    autosave.now();
    await autosave.settled();
    expect(saves).toHaveLength(1);
    expect(fake.waiting()).toBe(0);
  });

  it("flags only the first success of a visit", async () => {
    const { autosave, reports } = setup();
    autosave.now();
    autosave.now();
    autosave.now();
    await autosave.settled();
    expect(reports).toEqual([true, false, false]);
  });

  it("reports a failed save, keeps going, and flags the first success after it", async () => {
    const { autosave, reports, errors } = setup([false, true, true]);
    autosave.now();
    await autosave.settled();
    expect(errors()).toBe(1);
    expect(reports).toEqual([]);
    autosave.now();
    autosave.now();
    await autosave.settled();
    expect(reports).toEqual([true, false]);
  });

  it("runs saves one after the other, never together", async () => {
    const fake = fakeClock();
    let active = 0;
    let overlap = 0;
    const autosave = createAutosave({
      save: async () => {
        active += 1;
        overlap = Math.max(overlap, active);
        await Promise.resolve();
        active -= 1;
        return true;
      },
      clock: fake.clock,
    });
    autosave.now();
    autosave.now();
    autosave.now();
    await autosave.settled();
    expect(overlap).toBe(1);
  });

  it("treats a save that throws as a failed save", async () => {
    const fake = fakeClock();
    let errors = 0;
    const autosave = createAutosave({
      save: async () => {
        throw new Error("write refused");
      },
      onError: () => {
        errors += 1;
      },
      clock: fake.clock,
    });
    autosave.now();
    await autosave.settled();
    expect(errors).toBe(1);
  });

  it("cancel stops a waiting save", async () => {
    const { fake, autosave, saves } = setup();
    autosave.type();
    autosave.cancel();
    fake.tick(2000);
    await autosave.settled();
    expect(saves).toHaveLength(0);
    expect(autosave.pending()).toBe(false);
  });
});

describe("flushOnHide (WR-B-02)", () => {
  function targets(state = "visible") {
    const listeners = new Map<string, () => void>();
    const target = {
      visibilityState: state,
      addEventListener: (type: string, run: () => void) => {
        listeners.set(type, run);
      },
      removeEventListener: (type: string) => {
        listeners.delete(type);
      },
    };
    return { listeners, target };
  }

  it("saves a waiting text change on pagehide, before the 600 ms are up", async () => {
    const { autosave, saves } = setup();
    const { listeners, target } = targets();
    flushOnHide(autosave, { window: target, document: target });
    autosave.type();
    listeners.get("pagehide")?.();
    await autosave.settled();
    expect(saves).toHaveLength(1);
  });

  it("saves on visibilitychange only when the page became hidden", async () => {
    const { autosave, saves } = setup();
    const { listeners, target } = targets("visible");
    flushOnHide(autosave, { window: target, document: target });
    autosave.type();
    listeners.get("visibilitychange")?.();
    await autosave.settled();
    expect(saves).toHaveLength(0);
    target.visibilityState = "hidden";
    listeners.get("visibilitychange")?.();
    await autosave.settled();
    expect(saves).toHaveLength(1);
  });

  it("removes both listeners", () => {
    const { autosave } = setup();
    const { listeners, target } = targets();
    const stop = flushOnHide(autosave, { window: target, document: target });
    expect(listeners.size).toBe(2);
    stop();
    expect(listeners.size).toBe(0);
  });
});
