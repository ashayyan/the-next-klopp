// BUD-01 (ADR 0030): Libero's panel on the fixtures build. The spec starts the mock model and the
// real companion service in-process on free loopback ports, and routes the app's requests to
// http://127.0.0.1:47600 there with page.route, so the learner's own Libero (if running) and the
// real model are never touched. page.route fulfils a whole response at once, so token-by-token
// streaming and the upstream abort are proven by companion/server.test.ts and the live check; here
// the panel's states, pairing, a reply, Stop and Forget are walked. Any walker port (WALKER_PORT, 13-01).
// BUD-02 (ADR 0031): a second service with the grounding engine (real lesson index, full-text
// search only, mock model) shows a grounded answer's citation chip, which opens the lesson step.
// BUD-03: a third service has the app tools; the mock router picks a tool, the page reads the seeded
// profile from its own IndexedDB, and an action opens a lesson only after the learner's tap.
// BUD-04: voice out with a silent stub synth (`?tnk-voice=stub`): off by default, a reply is spoken
// and "Stop speaking" silences it; without the voice files the text still shows with a calm line.

import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import type { Server } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, type Page, test } from "@playwright/test";
import { DEFAULT_ORIGINS } from "../../companion/config.ts";
import { createEngine, type Engine } from "../../companion/grounding/engine.ts";
import { newToken } from "../../companion/home.ts";
import { createCompanionServer, listenLoopback } from "../../companion/server.ts";
import { MOCK_TOKENS, type MockOllama, startMockOllama } from "../../companion/test/mock-ollama.ts";
import { catalogueOf } from "../../companion/tools/catalogue.ts";
import { expectNoAxeViolations } from "./passes.ts";

const BUDDY = "http://127.0.0.1:47600";
/** The real service allows 4174 to 4176; a walker moved with WALKER_PORT (13-01) adds its own origin
 *  here, in the test service only, so the shipped allow-list stays as ADR 0030 set it. */
const WALKER = process.env.WALKER_PORT ?? "4174";
const ORIGINS = [
  ...new Set([...DEFAULT_ORIGINS, `http://localhost:${WALKER}`, `http://127.0.0.1:${WALKER}`]),
];
const BUTTON = "Libero, your study buddy";
const TOKEN = newToken();

let mock: MockOllama;
let server: Server;
let port = 0;
let grounded: Server;
let groundedPort = 0;
let engine: Engine;
let indexHome = "";
let tooled: Server;
let tooledPort = 0;

/** The mock router: the walker's two app-tool messages pick their tool; anything else picks none. */
const routeTools = (body: { messages: { content: string }[] }) => {
  const text = body.messages.at(-1)?.content ?? "";
  if (text.includes("What did I study last?")) return [{ name: "get_progress", arguments: {} }];
  if (text.includes("Open the referee lesson")) {
    return [{ name: "open_lesson", arguments: { id: "referee-team" } }];
  }
  return [];
};

/** The lesson step the grounded mock answers from when retrieval offers it. */
const CITED = "L:pitch-markings#reveal-penalty-mark";

/** The chat gate's classifier pass (CR-01, WR-02) clears a study-habit reply; nothing else answers. */
const clearsChat = (body: { format?: unknown }) =>
  JSON.stringify(body.format ?? {}).includes("football_claim")
    ? JSON.stringify({ football_claim: false })
    : JSON.stringify({ mode: "decline", sentences: [] });

test.beforeAll(async () => {
  mock = await startMockOllama({ delayMs: 1, respond: clearsChat });
  server = createCompanionServer({
    port: 0,
    token: TOKEN,
    origins: ORIGINS,
    ollamaHost: mock.url,
    model: "gemma4:12b",
    rate: { capacity: 1000, perSecond: 1000 },
  });
  port = await listenLoopback(server, 0);

  indexHome = mkdtempSync(join(tmpdir(), "walker-buddy-"));
  engine = await createEngine({
    root: process.cwd(),
    home: indexHome,
    ollamaHost: mock.url,
    model: "gemma4:12b",
    // Full-text search only: deterministic ranking (the mock's vectors are not semantic).
    embedder: null,
  });
  grounded = createCompanionServer({
    port: 0,
    token: TOKEN,
    origins: ORIGINS,
    ollamaHost: mock.url,
    model: "gemma4:12b",
    rate: { capacity: 1000, perSecond: 1000 },
    engine: () => engine,
  });
  groundedPort = await listenLoopback(grounded, 0);

  // The fixtures build has the fixture lessons the walker profiles use, so this catalogue has them.
  const manifest = JSON.parse(readFileSync("content/lesson-manifest.json", "utf8")) as {
    lessons: {
      id: string;
      title: string;
      track: string;
      chapter: string;
      steps: { id: string; heading?: string | null }[];
    }[];
  };
  tooled = createCompanionServer({
    port: 0,
    token: TOKEN,
    origins: ORIGINS,
    ollamaHost: mock.url,
    model: "gemma4:12b",
    rate: { capacity: 1000, perSecond: 1000 },
    engine: () => engine,
    catalogue: catalogueOf(
      manifest.lessons.map((l) => ({
        id: l.id,
        title: l.title,
        track: l.track,
        chapter: l.chapter,
        steps: l.steps.map((s) => ({ id: s.id, heading: s.heading?.trim() || s.id })),
      })),
    ),
  });
  tooledPort = await listenLoopback(tooled, 0);
});

test.afterAll(async () => {
  server.closeAllConnections();
  await new Promise((resolve) => server.close(resolve));
  grounded.closeAllConnections();
  await new Promise((resolve) => grounded.close(resolve));
  tooled.closeAllConnections();
  await new Promise((resolve) => tooled.close(resolve));

  engine.close();
  rmSync(indexHome, { recursive: true, force: true });
  await mock.close();
});

/** Send the page's requests for the companion to the spec's own service. */
async function routeToService(page: Page, target: () => number = () => port): Promise<void> {
  await page.route(`${BUDDY}/**`, async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const headers = { ...request.headers() };
    delete headers.host;
    try {
      const response = await route.fetch({
        url: `http://127.0.0.1:${target()}${url.pathname}${url.search}`,
        headers,
      });
      await route.fulfill({ response });
    } catch {
      // The page aborted the request (Stop) or closed before the buffered reply was ready.
    }
  });
}

/** Nothing listens on the companion port. */
async function routeOffline(page: Page): Promise<void> {
  await page.route(`${BUDDY}/**`, (route) => route.abort("connectionrefused"));
}

async function openPanel(page: Page): Promise<void> {
  await page.goto("/whats-new");
  await page.getByRole("button", { name: BUTTON }).click();
  await expect(page.getByRole("dialog", { name: "Libero" })).toBeVisible();
}

const panel = (page: Page) => page.getByRole("dialog", { name: "Libero" });

test.describe("companion panel", () => {
  test("offline: a calm line names npm run buddy, Check again retries, the page still works", async ({
    page,
  }) => {
    await routeOffline(page);
    await openPanel(page);
    const dialog = panel(page);
    await expect(dialog).toContainText("Your buddy lives on your PC. Start it with");
    await expect(dialog.locator("code")).toHaveText("npm run buddy");
    await expect(dialog).toContainText("Lessons never need Libero.");
    await expect(dialog.getByRole("button", { name: "Check again" })).toBeVisible();
    await expectNoAxeViolations(page, "companion offline", { overlay: true });
    await dialog.getByRole("button", { name: "Check again" }).click();
    await expect(dialog.locator("[data-companion-offline]")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(panel(page)).toBeHidden();
    await expect(page.getByRole("button", { name: BUTTON })).toBeFocused();
    await expect(page.locator("main h1")).toBeVisible();
  });

  test("pairs once with the code, then a reply arrives and the pairing survives a reload", async ({
    page,
  }) => {
    await routeToService(page);
    await openPanel(page);
    const dialog = panel(page);
    const code = dialog.getByLabel("Pairing code");
    await expect(code).toBeVisible();

    await code.fill("not-a-code");
    await dialog.getByRole("button", { name: "Pair" }).click();
    await expect(dialog).toContainText("That doesn’t look like a pairing code.");

    await code.fill(newToken());
    await dialog.getByRole("button", { name: "Pair" }).click();
    await expect(dialog).toContainText("Libero didn’t accept that code.");

    await code.fill(`  ${TOKEN}  `);
    await dialog.getByRole("button", { name: "Pair" }).click();
    const message = dialog.getByLabel("Message Libero");
    await expect(message).toBeVisible();
    await expectNoAxeViolations(page, "companion chat", { overlay: true });

    const before = mock.requests.length;
    await message.fill("Hi, who are you?");
    await message.press("Enter");
    const reply = dialog.locator('[data-turn="assistant"] [data-turn-text]').last();
    await expect(reply).toHaveText(MOCK_TOKENS.join(""));
    // The reply itself, then the chat gate's classifier pass over it (WR-02).
    expect(mock.requests.length).toBe(before + 2);
    const sent = mock.requests[before]?.messages ?? [];
    expect(sent[0]?.role).toBe("system");
    expect(sent.at(-1)?.content).toContain("Hi, who are you?");
    expect(JSON.stringify(mock.requests[before + 1]?.format)).toContain("football_claim");

    await page.reload();
    await page.getByRole("button", { name: BUTTON }).click();
    await expect(panel(page).getByLabel("Message Libero")).toBeVisible();

    await panel(page).getByRole("button", { name: "Forget pairing" }).click();
    await expect(panel(page).getByLabel("Pairing code")).toBeVisible();
  });

  test("Stop ends a reply in progress and Send comes back", async ({ page }) => {
    mock.setMode({ delayMs: 150, tokens: Array.from({ length: 30 }, (_, i) => `word${i} `) });
    try {
      await routeToService(page);
      await openPanel(page);
      const dialog = panel(page);
      await dialog.getByLabel("Pairing code").fill(TOKEN);
      await dialog.getByRole("button", { name: "Pair" }).click();
      const message = dialog.getByLabel("Message Libero");
      await message.fill("Plan my week, please.");
      await dialog.getByRole("button", { name: "Send" }).click();
      const stop = dialog.getByRole("button", { name: "Stop" });
      await expect(stop).toBeVisible();
      await expect(dialog.getByRole("log")).toHaveAttribute("aria-busy", "true");
      await stop.click();
      await expect(dialog).toContainText("Stopped.");
      await expect(dialog.getByRole("button", { name: "Send" })).toBeVisible();
      await expect(dialog.getByRole("log")).toHaveAttribute("aria-busy", "false");
    } finally {
      mock.setMode({ delayMs: 1, tokens: MOCK_TOKENS });
    }
  });
});

test.describe("grounded answers (BUD-02)", () => {
  test("an answer shows its citation chip, and the chip opens the lesson step", async ({
    page,
  }) => {
    mock.setMode({
      respond: (body) => {
        const last = body.messages.at(-1)?.content ?? "";
        const ids = [...last.matchAll(/<<<BLOCK \d+ id="([^"]+)">>>/g)].map((m) => m[1] ?? "");
        const id = ids.includes(CITED) ? CITED : (ids[0] ?? "");
        return JSON.stringify({
          mode: "answer",
          sentences: [{ text: "The penalty mark sits 11 m from the goal.", cites: [id] }],
        });
      },
    });
    await routeToService(page, () => groundedPort);
    await openPanel(page);
    const dialog = panel(page);
    await dialog.getByLabel("Pairing code").fill(TOKEN);
    await dialog.getByRole("button", { name: "Pair" }).click();
    const message = dialog.getByLabel("Message Libero");
    await message.fill("How far is the penalty mark from the goal?");
    await message.press("Enter");

    const reply = dialog.locator('[data-turn="assistant"]').last();
    await expect(reply.locator("[data-turn-text]")).toHaveText(
      "The penalty mark sits 11 m from the goal.",
    );
    const chips = reply.getByRole("list", { name: "Where this is taught" });
    const chip = chips.locator(`[data-cite="${CITED}"]`);
    await expect(chip).toBeVisible();
    await expect(chip).toHaveAttribute("href", "/learn/pitch-markings?step=reveal-penalty-mark");
    await expectNoAxeViolations(page, "companion grounded answer", { overlay: true });

    await chip.click();
    await expect(panel(page)).toBeHidden();
    await expect(page).toHaveURL(/\/learn\/pitch-markings\?step=reveal-penalty-mark$/);
    await expect(page.locator("main h1")).toBeVisible();
  });

  test("a question the lessons do not answer gets the decline with no chips", async ({ page }) => {
    mock.setMode({ respond: () => JSON.stringify({ mode: "decline", sentences: [] }) });
    await routeToService(page, () => groundedPort);
    await openPanel(page);
    const dialog = panel(page);
    await dialog.getByLabel("Pairing code").fill(TOKEN);
    await dialog.getByRole("button", { name: "Pair" }).click();
    const message = dialog.getByLabel("Message Libero");
    await message.fill("Can you explain the offside rule?");
    await message.press("Enter");
    const reply = dialog.locator('[data-turn="assistant"]').last();
    await expect(reply.locator("[data-turn-text]")).toContainText(
      "I don't know that from your lessons yet.",
    );
    await expect(reply.locator("[data-turn-cites]")).toHaveCount(0);
  });
});

test.describe("app-awareness tools (BUD-03)", () => {
  // A tool call needs the live stream: page.route fulfils whole responses only, so the page talks to
  // the spec's service on its own loopback port (`?tnk-buddy=`, fixtures build), which the preview's
  // CSP would block. The CSP itself is pinned by scripts/deploy-config.test.ts.
  test.use({ bypassCSP: true });

  async function pairOn(page: Page, path: string): Promise<ReturnType<typeof panel>> {
    mock.setMode({ respondTools: routeTools });
    await page.goto(`${path}${path.includes("?") ? "&" : "?"}tnk-buddy=${tooledPort}`);
    await expect(page.locator("html")).toHaveAttribute("data-walker-ready", "true");

    await page.getByRole("button", { name: BUTTON }).click();
    const dialog = panel(page);
    await dialog.getByLabel("Pairing code").fill(TOKEN);
    await dialog.getByRole("button", { name: "Pair" }).click();
    await expect(dialog.getByLabel("Message Libero")).toBeVisible();
    return dialog;
  }

  test("a progress question reads this page's own store and says where it came from", async ({
    page,
  }) => {
    const dialog = await pairOn(page, "/whats-new?tnk-profile=mid-lesson");
    const message = dialog.getByLabel("Message Libero");
    await message.fill("What did I study last?");
    await message.press("Enter");
    const reply = dialog.locator('[data-turn="assistant"]').last();
    await expect(reply.locator("[data-turn-text]")).toContainText(
      new RegExp(
        String.raw`^From your progress \(localhost:(?:417[4-6]|${WALKER})\): you last studied “`,
      ),
    );

    await expect(reply.locator("[data-turn-text]")).toContainText(
      "That lesson is not finished yet.",
    );
    await expect(reply.locator("[data-turn-looked]")).toHaveText("Libero looked at your progress.");
    await expectNoAxeViolations(page, "companion tool read", { overlay: true });
  });

  test("an action opens the lesson only after one tap; Not now leaves the page", async ({
    page,
  }) => {
    const dialog = await pairOn(page, "/whats-new");
    const message = dialog.getByLabel("Message Libero");
    await message.fill("Open the referee lesson");
    await message.press("Enter");
    const reply = dialog.locator('[data-turn="assistant"]').last();
    const card = reply.locator('[data-turn-ask="open"]');
    await expect(card).toContainText("Open “Who runs a match?”?");
    await expectNoAxeViolations(page, "companion tool confirm", { overlay: true });
    await card.getByRole("button", { name: "Not now" }).click();
    await expect(reply.locator("[data-turn-text]")).toHaveText("Okay, not now.");
    await expect(card).toHaveCount(0);
    await expect(page).toHaveURL(/\/whats-new$/);

    await message.fill("Open the referee lesson");
    await message.press("Enter");
    const second = dialog.locator('[data-turn="assistant"]').last();
    await second.getByRole("button", { name: "Open it" }).click();
    await expect(panel(page)).toBeHidden();
    await expect(page).toHaveURL(/\/learn\/referee-team$/);
    await expect(page.locator("main h1")).toBeVisible();
  });
});

test.describe("voice out (BUD-04)", () => {
  test.use({ bypassCSP: true });

  async function chatOn(page: Page, query: string): Promise<ReturnType<typeof panel>> {
    mock.setMode({ respondTools: () => [] });
    await page.goto(`/whats-new?tnk-buddy=${tooledPort}${query}`);
    await expect(page.locator("html")).toHaveAttribute("data-walker-ready", "true");
    await page.getByRole("button", { name: BUTTON }).click();
    const dialog = panel(page);
    await dialog.getByLabel("Pairing code").fill(TOKEN);
    await dialog.getByRole("button", { name: "Pair" }).click();
    await expect(dialog.getByLabel("Message Libero")).toBeVisible();
    return dialog;
  }

  test("voice is off by default; without the voice files the text still shows", async ({
    page,
  }) => {
    const dialog = await chatOn(page, "");
    const voice = dialog.getByRole("button", { name: "Voice" });
    await expect(voice).toHaveAttribute("aria-pressed", "false");
    await voice.click();
    await expect(voice).toHaveAttribute("aria-pressed", "true");
    await expect(dialog.locator("[data-voice-note]")).toContainText("npm run buddy:voices");
    const message = dialog.getByLabel("Message Libero");
    await message.fill("Hi Libero");
    await message.press("Enter");
    await expect(dialog.locator('[data-turn="assistant"] [data-turn-text]').last()).not.toBeEmpty();
    await expectNoAxeViolations(page, "companion voice missing", { overlay: true });
  });

  test("a reply is spoken while it shows, Stop speaking silences it, the choice is kept", async ({
    page,
  }) => {
    const dialog = await chatOn(page, "&tnk-voice=stub");
    const voice = dialog.getByRole("button", { name: "Voice" });
    await voice.click();
    await expect(voice).toHaveAttribute("data-voice-state", "ready");
    await expect(voice).toHaveAttribute("data-voice-device", "stub");
    const message = dialog.getByLabel("Message Libero");
    await message.fill("Hi Libero");
    await message.press("Enter");
    await expect(voice).toHaveAttribute("data-voice-state", "speaking");
    await expect(dialog.locator('[data-turn="assistant"] [data-turn-text]').last()).not.toBeEmpty();
    await dialog.getByRole("button", { name: "Stop speaking" }).click();
    await expect(voice).toHaveAttribute("data-voice-state", "ready");
    await expect(dialog.getByRole("button", { name: "Send" })).toBeVisible();

    // A new visit (same origin) remembers the choice.
    await page.goto(`/whats-new?tnk-buddy=${tooledPort}`);
    await page.getByRole("button", { name: BUTTON }).click();
    await expect(panel(page).getByRole("button", { name: "Voice" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });
});
