// @vitest-environment node
// saveFeedback (06-04, LRN-06, D-21, D-22): the record has the D-22 fields and nothing else, the Dexie
// row is written before the POST, and a failed or absent POST is silent and switches posting off.
// The module keeps one "posting" flag per page session, so each test loads a fresh copy.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { feedbackRowSchema } from "./schema.ts";
import type { ProgressStore } from "./store.ts";
import { testStore } from "./testing.ts";

async function load() {
  vi.resetModules();
  const feedback = await import("./feedback.ts");
  const context = await import("./feedbackContext.ts");
  const settings = await import("./settings.ts");
  return { ...feedback, ...context, putSetting: settings.putSetting };
}

let store: ProgressStore;
let fetchMock: ReturnType<typeof vi.fn>;

beforeEach(async () => {
  store = await testStore();
  fetchMock = vi.fn(async () => new Response(null, { status: 204 }));
  vi.stubGlobal("fetch", fetchMock);
  vi.stubGlobal("innerWidth", 1280);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});

const EVERY_FIELD = [
  "appVersion",
  "createdAt",
  "focus",
  "id",
  "interactionId",
  "lessonId",
  "lessonVersion",
  "note",
  "route",
  "sceneT",
  "stage",
  "stepId",
  "theme",
  "viewportWidth",
];

describe("saveFeedback", () => {
  it("stores a record with every D-22 field and nothing else", async () => {
    vi.stubGlobal("localStorage", { getItem: () => "dark", setItem: () => {} });
    const m = await load();
    m.setFeedbackContext({
      route: "/learn/fx-pitch-tools",
      lessonId: "fx-pitch-tools",
      lessonVersion: 2,
      stepId: "predict-the-area",
      stage: "predict",
      interactionId: "tap-pitch",
      focus: true,
      getSceneT: () => 3.2,
    });
    await m.saveFeedback("The grid is unclear.", store);

    const rows = await store.feedback.toArray();
    expect(rows).toHaveLength(1);
    const row = rows[0];
    expect(Object.keys(row ?? {}).sort()).toEqual(EVERY_FIELD);
    expect(feedbackRowSchema.safeParse(row).success).toBe(true);
    expect(row).toMatchObject({
      route: "/learn/fx-pitch-tools",
      lessonId: "fx-pitch-tools",
      lessonVersion: 2,
      stepId: "predict-the-area",
      stage: "predict",
      interactionId: "tap-pitch",
      sceneT: 3.2,
      focus: true,
      theme: "dark",
      viewportWidth: 1280,
      note: "The grid is unclear.",
    });
    expect(row?.appVersion).toBeTypeOf("string");
    expect(row?.createdAt).toMatch(/^\d{4}-\d{2}-\d{2}T[\d:.]+Z$/);
  });

  it("records the scene time only while a scene registered a getter", async () => {
    const m = await load();
    m.setFeedbackContext({ route: "/learn/x", stepId: "a" });
    await m.saveFeedback("no scene", store);
    m.setFeedbackContext({ getSceneT: () => 1.5 });
    await m.saveFeedback("scene", store);
    m.setFeedbackContext({ getSceneT: null });
    await m.saveFeedback("scene gone", store);
    const rows = await store.feedback.toArray();
    expect(rows.map((r) => r.sceneT)).toEqual([undefined, 1.5, undefined]);
    expect("sceneT" in (rows[0] ?? {})).toBe(false);
  });

  it("names the shell page with no lesson fields, and reads focus from the setting", async () => {
    const m = await load();
    await m.putSetting("focus", true, store);
    m.clearLessonContext();
    m.setFeedbackContext({ route: "/tracks" });
    await m.saveFeedback("", store);
    const [row] = await store.feedback.toArray();
    expect(row).toMatchObject({ route: "/tracks", focus: true, note: "" });
    expect(Object.keys(row ?? {})).not.toContain("lessonId");
    expect(Object.keys(row ?? {})).not.toContain("stepId");
  });

  it("keeps at most 1,000 characters of the note", async () => {
    const m = await load();
    m.setFeedbackContext({ route: "/tracks" });
    await m.saveFeedback("a".repeat(1500), store);
    const [row] = await store.feedback.toArray();
    expect(row?.note).toHaveLength(1000);
  });

  it("writes the Dexie row before it posts, and posts the saved record with its id", async () => {
    const m = await load();
    m.setFeedbackContext({ route: "/tracks" });
    const events: string[] = [];
    const watched: ProgressStore = {
      ...store,
      feedback: {
        ...store.feedback,
        add: async (row) => {
          events.push("add-start");
          const key = await store.feedback.add(row);
          events.push("add-done");
          return key;
        },
      },
    };
    fetchMock.mockImplementation(async () => {
      events.push("fetch");
      return new Response(null, { status: 204 });
    });
    await m.saveFeedback("order", watched);
    expect(events).toEqual(["add-start", "add-done", "fetch"]);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("/__tnk/feedback");
    expect(init.method).toBe("POST");
    expect(init.headers).toEqual({ "Content-Type": "application/json" });
    const [row] = await store.feedback.toArray();
    expect(JSON.parse(String(init.body))).toEqual(row);
  });

  it("rejects when the Dexie write fails and never posts", async () => {
    const m = await load();
    m.setFeedbackContext({ route: "/tracks" });
    const broken: ProgressStore = {
      ...store,
      feedback: {
        ...store.feedback,
        add: async () => {
          throw new Error("disk full");
        },
      },
    };
    await expect(m.saveFeedback("lost?", broken)).rejects.toThrow("disk full");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("leaves the row and stops posting after a rejected fetch", async () => {
    const m = await load();
    m.setFeedbackContext({ route: "/tracks" });
    fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));
    await m.saveFeedback("one", store);
    await new Promise((resolve) => setTimeout(resolve, 0));
    await m.saveFeedback("two", store);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(await store.feedback.count()).toBe(2);
  });

  it("stops posting after an answer that is not 204 (an absent endpoint)", async () => {
    const m = await load();
    m.setFeedbackContext({ route: "/tracks" });
    fetchMock.mockResolvedValue(new Response("<html></html>", { status: 200 }));
    await m.saveFeedback("one", store);
    await new Promise((resolve) => setTimeout(resolve, 0));
    await m.saveFeedback("two", store);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(await store.feedback.count()).toBe(2);
  });

  it("keeps posting while the endpoint answers 204", async () => {
    const m = await load();
    m.setFeedbackContext({ route: "/tracks" });
    await m.saveFeedback("one", store);
    await new Promise((resolve) => setTimeout(resolve, 0));
    await m.saveFeedback("two", store);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("does not throw when fetch itself is missing", async () => {
    const m = await load();
    m.setFeedbackContext({ route: "/tracks" });
    vi.stubGlobal("fetch", undefined);
    await expect(m.saveFeedback("quiet", store)).resolves.toBeUndefined();
    expect(await store.feedback.count()).toBe(1);
  });
});
