// The learner's own clip (08-18, WG-01, ADR 0008, D-30, UI-SPEC E13). Runs on the fixtures build on
// port 4174 only (never 5173). The test video is made in the page (a 2 s WebM from a canvas stream and
// MediaRecorder) and handed to the file input as a buffer, so no video file enters the repository.
// The mission cases use fx-wg-tap, which declares `media.local`.
import { expect, type Page, test } from "@playwright/test";

const TAP = "/watch-gym/fx-wg-tap";
const LOCAL_STAGE = '[data-clip-stage="local"]';
const LOCAL_READOUT = `${LOCAL_STAGE} output`;
const FILE_INPUT = "[data-local-file]";
const HINT =
  "If you have a recording of this moment (Fixture recording of the Sané goal, 9 September 2017, minute 0), you can watch it instead.";
const OWN_FILE = "Use your own file of this moment";
const BACK = "Use the reconstruction instead";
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
