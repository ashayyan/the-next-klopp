// BUD-06 (ADR 0034): Libero's memory card on the fixtures build. Like companion.spec.ts, the spec
// starts the mock model and a real companion service in-process on free loopback ports, here with a
// memory in a throwaway BUDDY_HOME (real git), and routes the app's requests to
// http://127.0.0.1:47600 there with page.route. The learner's own Libero and memory folder are never
// touched. Walked: a note kept by "Remember that …" shows in "What I learned about you" in plain
// words; Revert undoes it (a git revert), and "What do you remember about me?" then has nothing;
// Approve marks a note kept.
import { mkdtempSync, rmSync } from "node:fs";
import type { Server } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, type Page, test } from "@playwright/test";
import { DEFAULT_ORIGINS } from "../../companion/config.ts";
import { initHome, newToken } from "../../companion/home.ts";
import { createMemory, type Memory } from "../../companion/memory/service.ts";
import { createCompanionServer, listenLoopback } from "../../companion/server.ts";
import { type MockOllama, startMockOllama } from "../../companion/test/mock-ollama.ts";
import { expectNoAxeViolations } from "./passes.ts";

const BUDDY = "http://127.0.0.1:47600";
const BUTTON = "Libero, your study buddy";
const TOKEN = newToken();
const CARD = "What I learned about you";

let mock: MockOllama;
let root = "";
let memory: Memory;
let server: Server;
let port = 0;

test.describe.configure({ mode: "serial" });

test.beforeAll(async () => {
  // The review pass proposes nothing; the classifier pass clears chat replies.
  mock = await startMockOllama({
    delayMs: 1,
    respond: (body) => {
      const format = JSON.stringify(body.format ?? {});
      if (format.includes("football_claim")) return JSON.stringify({ football_claim: false });
      if (format.includes('"writes"')) return JSON.stringify({ writes: [] });
      return JSON.stringify({ mode: "decline", sentences: [] });
    },
  });
  root = mkdtempSync(join(tmpdir(), "walker-buddy-memory-"));
  const home = join(root, "home");
  initHome(home);
  memory = createMemory({ home, ollamaHost: mock.url, model: "gemma4:12b", secrets: [TOKEN] });
  server = createCompanionServer({
    port: 0,
    token: TOKEN,
    origins: DEFAULT_ORIGINS,
    ollamaHost: mock.url,
    model: "gemma4:12b",
    rate: { capacity: 1000, perSecond: 1000 },
    memory,
  });
  port = await listenLoopback(server, 0);
});

test.afterAll(async () => {
  await memory.idle();
  memory.close();
  server.closeAllConnections();
  await new Promise((resolve) => server.close(resolve));
  await mock.close();
  rmSync(root, { recursive: true, force: true });
});

async function routeToService(page: Page): Promise<void> {
  await page.route(`${BUDDY}/**`, async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const headers = { ...request.headers() };
    delete headers.host;
    try {
      const response = await route.fetch({
        url: `http://127.0.0.1:${port}${url.pathname}${url.search}`,
        headers,
      });
      await route.fulfill({ response });
    } catch {
      // The page closed before the reply was ready.
    }
  });
}

const panel = (page: Page) => page.getByRole("dialog", { name: "Libero" });

async function openAndPair(page: Page): Promise<void> {
  await routeToService(page);
  await page.goto("/whats-new");
  await page.getByRole("button", { name: BUTTON }).click();
  const dialog = panel(page);
  await dialog.getByLabel("Pairing code").fill(TOKEN);
  await dialog.getByRole("button", { name: "Pair" }).click();
  await expect(dialog.getByLabel("Message Libero")).toBeVisible();
}

async function send(page: Page, text: string): Promise<void> {
  const dialog = panel(page);
  const message = dialog.getByLabel("Message Libero");
  await message.fill(text);
  await message.press("Enter");
  await expect(dialog.getByRole("button", { name: "Send" })).toBeVisible();
}

const lastReply = (page: Page) =>
  panel(page).locator('[data-turn="assistant"] [data-turn-text]').last();

test.describe("memory card (BUD-06)", () => {
  test("a remembered note shows in the card in plain words, and Revert undoes it", async ({
    page,
  }) => {
    await openAndPair(page);
    await send(page, "Remember that I study best in the mornings.");
    await expect(lastReply(page)).toContainText("Noted: “I study best in the mornings.”");

    const dialog = panel(page);
    const toggle = dialog.getByRole("button", { name: CARD });
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    const change = dialog.locator("[data-memory-change]").first();
    await expect(change).toContainText("You asked me to");
    await expect(change).toContainText("Added to your profile: “I study best in the mornings.”");
    await expect(dialog.locator("[data-memory-notes]")).toContainText(
      "I study best in the mornings.",
    );
    await expectNoAxeViolations(page, "companion memory card", { overlay: true });

    await change.getByRole("button", { name: /^Revert:/ }).click();
    await expect(change).toHaveAttribute("data-status", "reverted");
    await expect(change).toContainText("Undone");
    await expect(dialog.locator("[data-memory-notes]")).toHaveCount(0);
    expect(memory.store.notes("user")).toEqual([]);

    await send(page, "What do you remember about me?");
    await expect(lastReply(page)).toContainText("From my notes: nothing yet.");
  });

  test("Approve keeps a note and marks it approved", async ({ page }) => {
    await openAndPair(page);
    await send(page, "Remember that I get bored by long text.");
    const dialog = panel(page);
    await dialog.getByRole("button", { name: CARD }).click();
    const change = dialog.locator('[data-memory-change][data-status="new"]').first();
    await expect(change).toContainText("I get bored by long text.");
    await change.getByRole("button", { name: /^Approve:/ }).click();
    const kept = dialog.locator('[data-memory-change][data-status="kept"]').first();
    await expect(kept).toContainText("Approved");
    await send(page, "What do you remember about me?");
    await expect(lastReply(page)).toContainText("From my notes:");
    await expect(lastReply(page)).toContainText("- I get bored by long text.");
  });
});
