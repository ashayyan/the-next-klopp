// The learner's own clip (08-18, WG-01, ADR 0008, D-30, UI-SPEC E13). Runs on the fixtures build on
// port 4174 only (never 5173). The test video is made in the page (a 2 s WebM from a canvas stream and
// MediaRecorder) and handed to the file input as a buffer, so no video file enters the repository.
// The mission cases use fx-wg-tap, which declares `media.local`.
import { expect, type FileChooser, type Locator, type Page, test } from "@playwright/test";
import { expectNoAxeViolations, KEYBOARD_VIEWPORTS } from "./passes.ts";

const TAP = "/watch-gym/fx-wg-tap";
const LOCAL_STAGE = '[data-clip-stage="local"]';
const LOCAL_READOUT = `${LOCAL_STAGE} output`;
const FILE_INPUT = "[data-local-file]";
const HINT =
  "If you have a recording of this moment (Fixture recording of the Sané goal, 9 September 2017, minute 0), you can watch it instead.";
const OWN_FILE = "Use your own file of this moment";
const BACK = "Use the reconstruction instead";
const OWN = "/watch-gym/own-clip";
const PANEL = "[data-pitch-panel]";
const THEMES = ["light", "dark"] as const;
const CAN_NOT_PLAY =
  "This file can’t be played here. Try an MP4 or WebM file, or use the reconstruction.";
const CHECK_YOURSELF =
  "Scrub back to the moment and compare your answer with the clip. There is no answer key for your own clip.";
const BODY =
  "Open a short clip from your computer. Pick a question, watch, and answer on the pitch. There is no answer key, so you check it yourself.";
const PLAYING = "Playing your file: my-clip.webm. It stays on this computer and is not saved.";

/**
 * A 2 s WebM with a moving square, recorded in the page from a canvas stream. The browser's software
 * encoder can need a first recording to start up and then writes only a header, so a recording with
 * no frames is thrown away and made again (up to five times).
 */
async function recordWebm(page: Page): Promise<Buffer> {
  const base64 = await page.evaluate(async () => {
    const canvas = document.createElement("canvas");
    canvas.width = 320;
    canvas.height = 180;
    // The canvas is on the page: the browser only captures frames of a canvas it paints.
    document.body.append(canvas);
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("no 2d canvas");
    const record = async (): Promise<Uint8Array> => {
      const recorder = new MediaRecorder(canvas.captureStream(25), { mimeType: "video/webm" });
      const chunks: Blob[] = [];
      recorder.ondataavailable = (e) => chunks.push(e.data);
      const stopped = new Promise<void>((resolve) => {
        recorder.onstop = () => resolve();
      });
      recorder.start();
      const t0 = performance.now();
      await new Promise<void>((resolve) => {
        const draw = () => {
          const t = performance.now() - t0;
          ctx.fillStyle = `hsl(${(t / 8) % 360} 55% 35%)`;
          ctx.fillRect(0, 0, 320, 180);
          ctx.fillStyle = "#fff";
          ctx.fillRect((t / 8) % 300, 80, 20, 20);
          if (t < 2000) requestAnimationFrame(draw);
          else resolve();
        };
        draw();
      });
      recorder.stop();
      await stopped;
      return new Uint8Array(await new Blob(chunks, { type: "video/webm" }).arrayBuffer());
    };
    let bytes = await record();
    for (let attempt = 1; attempt < 5 && bytes.length < 2000; attempt += 1) bytes = await record();
    let binary = "";
    for (const byte of bytes) binary += String.fromCharCode(byte);
    return btoa(binary);
  });
  const bytes = Buffer.from(base64, "base64");
  expect(bytes.length, "the test video has frames").toBeGreaterThan(2000);
  return bytes;
}

let webm: Buffer;

test.beforeAll(async ({ browser }) => {
  const page = await browser.newPage();
  await page.goto("about:blank");
  webm = await recordWebm(page);
  await page.close();
});

function chooseFile(page: Page, name = "my-clip.webm", buffer: Buffer = webm) {
  return page.locator(FILE_INPUT).setInputFiles({ name, mimeType: "video/webm", buffer });
}

test.describe("Your own file of a mission's moment", () => {
  test("a chosen file plays in a native video under the same bar, then the reconstruction comes back", async ({
    page,
  }) => {
    await page.goto(TAP);
    await expect(page.locator('[data-clip-stage="ready"]')).toBeVisible();
    await expect(page.locator("[data-local-hint]")).toHaveText(HINT);
    await expect(page.getByRole("button", { name: OWN_FILE })).toBeVisible();
    await expect(page.locator(LOCAL_STAGE)).toHaveCount(0);

    await chooseFile(page);
    await expect(page.locator("[data-local-playing]")).toHaveText(PLAYING);
    await expect(page.locator("[data-clip-context]")).toHaveText(
      "Premier League 2017/18, 9 September 2017. Your own file of this moment.",
    );
    const video = page.locator(`${LOCAL_STAGE} video`);
    await expect(video).toBeVisible();
    // No browser controls: the one playback bar drives it.
    expect(await video.evaluate((el: HTMLVideoElement) => el.controls)).toBe(false);
    await expect(page.locator('[data-clip-stage="ready"]')).toHaveCount(0);

    // The readout learns the file's length (the WebM reports none until the stage reads it).
    const readout = page.locator(LOCAL_READOUT);
    await expect(readout).toHaveText(/^0\.0 s \/ [12]\.\d s$/);
    await page.getByRole("button", { name: "Play sequence" }).click();
    await expect(page.getByRole("button", { name: "Pause sequence" })).toBeVisible();
    await expect(readout).not.toHaveText(/^0\.0 s \//);
    await page.getByRole("button", { name: "Pause sequence" }).click();
    const paused = await video.evaluate((el: HTMLVideoElement) => el.currentTime);
    expect(paused).toBeGreaterThan(0);
    await page.waitForTimeout(300);
    expect(await video.evaluate((el: HTMLVideoElement) => el.currentTime)).toBe(paused);
    // A step moves one frame; a slower speed is the video's playbackRate.
    await page.getByRole("button", { name: "Next frame" }).click();
    expect(await video.evaluate((el: HTMLVideoElement) => el.currentTime)).toBeGreaterThan(paused);
    await page.getByLabel("Speed").selectOption("0.5");
    expect(await video.evaluate((el: HTMLVideoElement) => el.playbackRate)).toBe(0.5);

    await page.getByRole("button", { name: BACK }).click();
    await expect(page.locator('[data-clip-stage="ready"]')).toBeVisible();
    await expect(page.locator(LOCAL_STAGE)).toHaveCount(0);
    await expect(page.locator("[data-local-hint]")).toHaveText(HINT);
    await expect(page.locator("[data-clip-context]")).toHaveText(
      "Premier League 2017/18, 9 September 2017. Reconstruction from Wyscout event data.",
    );
  });

  test("back to the reconstruction after Watch it again does not play it by itself", async ({
    page,
  }) => {
    await page.goto(TAP);
    await expect(page.locator('[data-clip-stage="ready"]')).toBeVisible();
    await page.getByRole("button", { name: "Play sequence" }).click();
    await expect(page.locator(PANEL)).toHaveAttribute("data-panel-open", "true");
    await tapPanel(page, { x: 99.5, y: 24.84 });
    await page.locator("[data-primary]").click();
    await page.getByRole("button", { name: "Watch it again" }).click();
    await expect(page.getByRole("button", { name: "Pause sequence" })).toBeVisible();
    // The learner's own file takes over, then they go back: the press of Watch it again was earlier, so
    // nothing may move until they press Play (WR-04).
    await chooseFile(page);
    await expect(page.locator(`${LOCAL_STAGE} video`)).toBeVisible();
    await page.getByRole("button", { name: BACK }).click();
    await expect(page.locator('[data-clip-stage="ready"]')).toBeVisible();
    await page.waitForTimeout(600);
    await expect(page.getByRole("button", { name: "Play sequence" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Pause sequence" })).toHaveCount(0);
  });

  test("the file is never sent anywhere: no request leaves the page for it", async ({ page }) => {
    const requests: string[] = [];
    page.on("request", (request) => requests.push(request.url()));
    await page.goto(TAP);
    await expect(page.locator('[data-clip-stage="ready"]')).toBeVisible();
    const before = requests.length;
    await chooseFile(page);
    await expect(page.locator(`${LOCAL_STAGE} video`)).toBeVisible();
    const after = requests.slice(before);
    expect(after.filter((url) => !url.startsWith("blob:"))).toEqual([]);
  });
});

// --- Practise with your own clip (08-18, UI-SPEC "Your own clip" practice, E13) ---

/** Canonical metres to client pixels through the panel pitch's own transform (either orientation). */
async function panelPoint(page: Page, p: { x: number; y: number }) {
  const client = await page.evaluate(({ x, y }) => {
    const g = document.querySelector<SVGGElement>("[data-pitch-panel] [data-canonical-root]");
    const m = g?.getScreenCTM();
    if (!g || !m) return null;
    const q = new DOMPoint(x, y).matrixTransform(m);
    return { x: q.x, y: q.y };
  }, p);
  if (!client) throw new Error("the panel pitch has no canonical root");
  return client;
}

async function tapPanel(page: Page, p: { x: number; y: number }) {
  await page.locator(PANEL).scrollIntoViewIfNeeded();
  const at = await panelPoint(page, p);
  await page.mouse.click(at.x, at.y);
}

interface StoredAttempt {
  kind: string;
  correct: boolean;
  itemId?: string;
  choiceId?: string;
  payload: { clipId: string; tap?: unknown; errorM?: number };
}

/** The Watch Gym attempts stored in IndexedDB `tnk`. */
function watchGymAttempts(page: Page): Promise<StoredAttempt[]> {
  return page.evaluate(
    () =>
      new Promise<StoredAttempt[]>((resolve) => {
        const open = indexedDB.open("tnk");
        open.onerror = () => resolve([]);
        open.onsuccess = () => {
          const db = open.result;
          const all = db.transaction("attempts", "readonly").objectStore("attempts").getAll();
          all.onsuccess = () => {
            db.close();
            resolve((all.result as StoredAttempt[]).filter((r) => r.kind === "watch-gym"));
          };
          all.onerror = () => {
            db.close();
            resolve([]);
          };
        };
      }),
  );
}

/** Presses Tab until `target` has focus; fails after `max` presses. */
async function tabTo(page: Page, target: Locator, max = 60) {
  for (let i = 0; i < max; i += 1) {
    if (await target.evaluate((el) => el === document.activeElement)) return;
    await page.keyboard.press("Tab");
  }
  throw new Error("Tab never reached the target");
}

/** Open the own-clip page, choose the test video and wait for the player. */
async function openWithFile(page: Page, name = "my-clip.webm") {
  await page.goto(OWN);
  await chooseFile(page, name);
  await expect(page.locator(`${LOCAL_STAGE} video`)).toBeVisible();
  await expect(page.locator(LOCAL_READOUT)).toHaveText(/ s \/ [12]\.\d s$/);
}

/** Press Play: the video runs and the panel takes answers. */
async function play(page: Page) {
  await page.getByRole("button", { name: "Play sequence" }).click();
  await expect(page.locator(PANEL)).toHaveAttribute("data-panel-open", "true");
}

test.describe("Practise with your own clip", () => {
  test("before a file: the heading, one button and the stays-here line, and nothing else to do", async ({
    page,
  }) => {
    await page.goto(OWN);
    await expect(page.locator("h1")).toHaveText("Practise with your own clip");
    await expect(page.locator("h1")).toBeFocused();
    await expect(page).toHaveTitle("Practise with your own clip – The Next Klopp");
    await expect(page.getByText(BODY)).toBeVisible();
    await expect(page.getByRole("button", { name: "Open a clip file" })).toBeVisible();
    await expect(
      page.getByText("The file stays on this computer. Nothing is uploaded or saved."),
    ).toBeVisible();
    // No player, no question, no panel and no primary before a file.
    await expect(page.locator("[data-own-clip-player]")).toHaveCount(0);
    await expect(page.locator(PANEL)).toHaveCount(0);
    await expect(page.getByRole("combobox", { name: "Question" })).toHaveCount(0);
    await expect(page.locator("[data-primary]")).toHaveCount(0);
    await expect(page.locator("[data-local-error]")).toHaveCount(0);
  });

  test("the Watch Gym list links to it, and the link opens the page", async ({ page }) => {
    await page.goto("/watch-gym");
    const link = page.getByRole("link", { name: "Practise with your own clip" });
    await expect(link).toHaveAttribute("href", OWN);
    await link.click();
    await expect(page).toHaveURL(/\/watch-gym\/own-clip$/);
    await expect(page.locator("h1")).toHaveText("Practise with your own clip");
  });

  test("after a file: the player, Select Question, See how to check it, and a reveal with no answer key", async ({
    page,
  }) => {
    await openWithFile(page);
    await expect(page.locator("[data-local-playing]")).toHaveText(
      "Playing your file: my-clip.webm.",
    );
    await expect(page.getByRole("combobox", { name: "Question" })).toBeVisible();
    await expect(page.locator("[data-mission-question]")).toHaveText(
      "Where is the ball when the first shot is taken?",
    );
    // The panel waits for Play, as in a mission.
    await expect(page.locator("[data-panel-inert]")).toBeVisible();
    await expect(page.locator("[data-primary]")).toHaveCount(0);

    await play(page);
    await page.getByRole("button", { name: "Pause sequence" }).click();
    await tapPanel(page, { x: 60, y: 34 });
    await expect(page.locator(PANEL)).toHaveAttribute("data-answer-state", "placed");
    // Nothing to show: there is no answer key.
    await expect(page.locator("[data-show-answer]")).toHaveCount(0);
    const primary = page.locator("[data-primary]");
    await expect(primary).toHaveCount(1);
    await expect(primary).toHaveText("See how to check it");
    await primary.click();

    const reveal = page.locator("[data-own-reveal]");
    await expect(reveal).toBeFocused();
    await expect(reveal).toContainText(CHECK_YOURSELF);
    // Only "Your answer": no verdict, no key, no gap, no source chip.
    await expect(page.locator("[data-reveal]")).toHaveCount(0);
    await expect(page.locator(`${PANEL} [data-legend-entry="answer-yours"]`)).toHaveCount(1);
    await expect(page.locator(`${PANEL} [data-legend-entry="answer-key"]`)).toHaveCount(0);
    await expect(page.locator(`${PANEL} [data-legend-entry="gap"]`)).toHaveCount(0);
    await expect(page.locator(`${PANEL} [data-tap-board] [data-glyph="answer-key"]`)).toHaveCount(
      0,
    );
    await expect(page.locator(`${PANEL} [data-tap-board] [data-glyph="answer-yours"]`)).toHaveCount(
      1,
    );
    await expect(page.locator("[data-primary]")).toHaveCount(0);

    // One ungraded attempt: clipId own-clip, correct false, no tap and no errorM.
    await expect.poll(async () => (await watchGymAttempts(page)).length).toBe(1);
    const [row] = await watchGymAttempts(page);
    expect(row).toMatchObject({
      kind: "watch-gym",
      correct: false,
      itemId: "ball-at-shot",
      payload: { clipId: "own-clip" },
    });
    expect(row?.payload.errorM).toBeUndefined();
    expect(row?.choiceId).toBeUndefined();
    await expect(page.locator("[data-save-error]")).toHaveCount(0);

    // The video rests where it was when the answer was checked; Watch it again plays it from the start.
    const video = page.locator(`${LOCAL_STAGE} video`);
    expect(await video.evaluate((el: HTMLVideoElement) => el.paused)).toBe(true);
    await page.getByRole("button", { name: "Watch it again" }).click();
    await expect(page.getByRole("button", { name: "Pause sequence" })).toBeVisible();
  });

  test("a zone question: the same reveal with no answer key", async ({ page }) => {
    await openWithFile(page);
    await page.getByRole("combobox", { name: "Question" }).click();
    await page.getByRole("option", { name: "The side of the ball" }).click();
    await expect(page.locator(PANEL)).toHaveAttribute("data-answer-kind", "pick-zone");
    await expect(page.locator("[data-mission-question]")).toHaveText(
      "Which side of the pitch is the ball on when the move starts?",
    );
    await play(page);
    await page.getByRole("button", { name: "Pause sequence" }).click();
    await tapPanel(page, { x: 20, y: 10 });
    await expect(page.locator(`${PANEL} [data-part="picked-cell"]`)).toHaveCount(1);
    await page.getByRole("button", { name: "See how to check it" }).click();
    await expect(page.locator("[data-own-reveal]")).toContainText(CHECK_YOURSELF);
    await expect(page.locator(`${PANEL} [data-legend-entry="answer-key"]`)).toHaveCount(0);
    // The placeholder answer is never drawn: only the one picked cell is outlined.
    await expect(page.locator(`${PANEL} [data-part="picked-cell"]`)).toHaveCount(1);
    await expect(page.locator(`${PANEL} [data-glyph="answer-key"]`)).toHaveCount(0);
    await expect.poll(async () => (await watchGymAttempts(page)).length).toBe(1);
    const [row] = await watchGymAttempts(page);
    expect(row).toMatchObject({
      correct: false,
      itemId: "ball-side",
      payload: { clipId: "own-clip" },
    });
    expect(row?.choiceId).toBeUndefined();
  });

  test("an unplayable file shows the error copy and the page keeps its button", async ({
    page,
  }) => {
    await page.goto(OWN);
    await page.locator(FILE_INPUT).setInputFiles({
      name: "notes.webm",
      mimeType: "video/webm",
      buffer: Buffer.from("This is a text file, not a video."),
    });
    await expect(page.getByText(CAN_NOT_PLAY)).toBeVisible();
    await expect(page.getByRole("button", { name: "Open a clip file" })).toBeVisible();
    await expect(page.locator("[data-own-clip-player]")).toHaveCount(0);
    // A playable file after it works.
    await chooseFile(page);
    await expect(page.locator(`${LOCAL_STAGE} video`)).toBeVisible();
    await expect(page.locator("[data-local-error]")).toHaveCount(0);
  });

  test("a mission keeps its reconstruction when its own file cannot be played", async ({
    page,
  }) => {
    await page.goto(TAP);
    await expect(page.locator('[data-clip-stage="ready"]')).toBeVisible();
    await page.locator(FILE_INPUT).setInputFiles({
      name: "notes.webm",
      mimeType: "video/webm",
      buffer: Buffer.from("This is a text file, not a video."),
    });
    await expect(page.getByText(CAN_NOT_PLAY)).toBeVisible();
    await expect(page.locator('[data-clip-stage="ready"]')).toBeVisible();
    await expect(page.locator(LOCAL_STAGE)).toHaveCount(0);
    await expect(page.locator("[data-local-hint]")).toHaveText(HINT);
    await expect(page.locator("[data-clip-context]")).toHaveText(
      "Premier League 2017/18, 9 September 2017. Reconstruction from Wyscout event data.",
    );
  });

  test("a 120-character file name wraps without sideways scroll at 320 px", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    const name = `${"a".repeat(115)}.webm`;
    expect(name.length).toBe(120);
    const overflow = () =>
      page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
    await openWithFile(page, name);
    await expect(page.locator("[data-local-playing]")).toHaveText(`Playing your file: ${name}.`);
    expect(await overflow()).toBeLessThanOrEqual(0);
    const box = await page.locator("[data-local-playing]").boundingBox();
    expect(box ? box.x + box.width : 0).toBeLessThanOrEqual(320);

    await page.goto(TAP);
    await expect(page.locator('[data-clip-stage="ready"]')).toBeVisible();
    await chooseFile(page, name);
    await expect(page.locator("[data-local-playing]")).toHaveText(
      `Playing your file: ${name}. It stays on this computer and is not saved.`,
    );
    expect(await overflow()).toBeLessThanOrEqual(0);
  });

  test("keyboard only: the button, the Select, the Text version and the primary", async ({
    page,
  }) => {
    await page.goto(OWN);
    const open = page.getByRole("button", { name: "Open a clip file" });
    let chooser: FileChooser | undefined;
    // Under CI load the first Enter can land before the button's handler is live: press again
    // until the chooser opens (still keyboard only).
    await expect(async () => {
      await tabTo(page, open);
      [chooser] = await Promise.all([
        page.waitForEvent("filechooser", { timeout: 3_000 }),
        page.keyboard.press("Enter"),
      ]);
    }).toPass({ timeout: 20_000 });
    await chooser?.setFiles({ name: "my-clip.webm", mimeType: "video/webm", buffer: webm });
    await expect(page.locator(`${LOCAL_STAGE} video`)).toBeVisible();

    const question = page.getByRole("combobox", { name: "Question" });
    await tabTo(page, question);
    await page.keyboard.press("Enter");
    // Arrow keys sent before the list is open are lost; wait for it.
    await expect(page.getByRole("listbox")).toBeVisible();
    for (let i = 0; i < 4; i += 1) await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await expect(page.locator(PANEL)).toHaveAttribute("data-answer-kind", "pick-zone");

    await tabTo(page, page.getByRole("button", { name: "Play sequence" }));
    await page.keyboard.press("Enter");
    await expect(page.locator(PANEL)).toHaveAttribute("data-panel-open", "true");
    await tabTo(page, page.getByRole("switch", { name: "Text version" }));
    await page.keyboard.press("Space");
    await expect(page.locator(PANEL)).toHaveAttribute("data-text-version", "true");
    const radios = page.locator(`${PANEL} [data-text-answer="pick-zone"]`).getByRole("radio");
    await expect(radios).toHaveCount(4);
    await tabTo(page, radios.first());
    await page.keyboard.press("ArrowDown");
    await expect(radios.nth(1)).toHaveAttribute("aria-checked", "true");
    await tabTo(page, page.getByRole("button", { name: "See how to check it", exact: true }));
    await page.keyboard.press("Enter");
    await expect(page.locator("[data-own-reveal]")).toBeFocused();
    await expect(page.locator("[data-own-reveal]")).toContainText(CHECK_YOURSELF);
  });

  for (const theme of THEMES) {
    test.describe(theme, () => {
      test.use({ colorScheme: theme });
      for (const viewport of KEYBOARD_VIEWPORTS) {
        test(`a11y: axe before a file, with a file and after the check at ${viewport.width} px, ${theme} theme`, async ({
          page,
        }) => {
          await page.setViewportSize(viewport);
          const where = (state: string) => `own-clip ${state} at ${viewport.width} (${theme})`;
          await page.goto(OWN);
          await expectNoAxeViolations(page, where("before a file"));
          await chooseFile(page);
          await expect(page.locator(`${LOCAL_STAGE} video`)).toBeVisible();
          await expect(page.locator(LOCAL_READOUT)).toHaveText(/ s \/ [12]\.\d s$/);
          await expectNoAxeViolations(page, where("with a file"));
          await play(page);
          await page.getByRole("button", { name: "Pause sequence" }).click();
          await tapPanel(page, { x: 60, y: 34 });
          await expect(page.locator("[data-primary]")).toHaveCount(1);
          await expectNoAxeViolations(page, where("with an answer placed"));
          await page.locator("[data-primary]").click();
          await expect(page.locator("[data-own-reveal]")).toBeVisible();
          await expectNoAxeViolations(page, where("after the check"));
          const overflow = await page.evaluate(
            () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
          );
          expect(overflow, where("sideways scroll")).toBeLessThanOrEqual(0);
        });
      }
    });
  }
});
