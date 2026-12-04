// Oracle for `watch-gym-clip` (08-11): plays the embedded mission and answers its one question
// correctly. It reads the mission file from content/ (the build's mission chunk is not importable
// here) and answers with the same pure modules the panel imports (answers.ts, cells.ts), so the two
// cannot drift apart.
// Pointer: press Play, then tap the answer on the panel pitch (the spot through the pitch's own
// canonical-root matrix, the centre of an answer cell, or the answer player's disc in the frozen
// frame) and press "Check answer". Keyboard: Tab to Play and press Enter, Tab to the panel's own
// "Text version" switch and press Space, then pick the answer in the Text version (the area and side
// Selects, or the radio list) and press Enter on "Check answer". The keyboard driver has no click.
// assertDone: the step is done, the reveal says "Correct" and, for a zone or a player, names it.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, type Locator, type Page } from "@playwright/test";
import type { WatchGymClipProps } from "../../src/interactions/schemas.ts";
import {
  CELL_COLUMNS,
  CELL_ROWS,
  cellCentre,
  cellOf,
} from "../../src/interactions/tap-pitch/cells.ts";
import { type Mission, type MissionQuestion, missionSchema } from "../../src/schemas/watchGym.ts";
import {
  answerCells,
  REVEAL_CORRECT,
  zoneAttack,
  zoneOptions,
} from "../../src/watch-gym/answers.ts";
import { type KeyboardDriver, type PointerDriver, press, pressAt } from "../walker/drivers.ts";
import { pickWithKeyboard } from "./tap-pitch.ts";

const SLOT = '[data-interaction="watch-gym-clip"]';
const ROOT = `${SLOT} [data-watch-gym-clip]`;
const PANEL = `${ROOT} [data-pitch-panel]`;
const MISSION_DIRS = ["content/watch-gym/level-1", "content/_fixtures/watch-gym/level-1"];

/** The mission file of `props.missionId`, parsed with the one mission schema. */
function missionOf(props: WatchGymClipProps): Mission {
  for (const dir of MISSION_DIRS) {
    const file = join(process.cwd(), ...dir.split("/"), props.missionId, "mission.json");
    if (existsSync(file)) return missionSchema.parse(JSON.parse(readFileSync(file, "utf8")));
  }
  throw new Error(`watch-gym-clip: no mission “${props.missionId}” under content/`);
}

function questionOf(props: WatchGymClipProps): MissionQuestion {
  const q = missionOf(props).questions[0];
  if (!q) throw new Error(`watch-gym-clip: mission “${props.missionId}” has no question`);
  return q;
}

/** Canonical metres to client pixels through the panel pitch's own transform (either orientation). */
async function panelClient(page: Page, p: { x: number; y: number }) {
  const client = await page.evaluate(
    ({ selector, x, y }) => {
      const g = document.querySelector<SVGGElement>(`${selector} [data-canonical-root]`);
      const m = g?.getScreenCTM();
      if (!g || !m) return null;
      const q = new DOMPoint(x, y).matrixTransform(m);
      return { x: q.x, y: q.y };
    },
    { selector: PANEL, ...p },
  );
  if (!client) throw new Error("watch-gym-clip: the panel pitch has no canonical root");
  return client;
}

async function completePointer(d: PointerDriver, question: MissionQuestion): Promise<void> {
  const page = d.page;
  const root = page.locator(ROOT);
  await press(d, root.getByRole("button", { name: "Play sequence" }));
  const panel = page.locator(PANEL);
  await expect(panel, "watch-gym-clip: Play wakes the panel").toHaveAttribute(
    "data-panel-open",
    "true",
  );
  await panel.scrollIntoViewIfNeeded();
  const { answer } = question;
  if (answer.kind === "pick-player") {
    const disc = panel.locator(`[data-frozen-entity="${answer.entity}"]`);
    const box = await disc.boundingBox();
    if (!box) throw new Error(`watch-gym-clip: no disc for “${answer.entity}”`);
    await pressAt(d, box.x + box.width / 2, box.y + box.height / 2);
  } else {
    let at: { x: number; y: number };
    if (answer.kind === "tap-point") at = { x: answer.x, y: answer.y };
    else if (answer.kind === "pick-zone") {
      const cell = answerCells(answer)[0];
      if (!cell) throw new Error("watch-gym-clip: a pick-zone answer with no cell");
      at = cellCentre(cell, zoneAttack(answer));
    } else throw new Error("watch-gym-clip: a choice answer has no pitch panel");
    const client = await panelClient(page, at);
    await pressAt(d, client.x, client.y);
  }
  await expect(panel, "watch-gym-clip: the tap placed an answer").toHaveAttribute(
    "data-answer-state",
    "placed",
  );
  await press(d, panel.getByRole("button", { name: "Check answer", exact: true }));
}

/** The index of the radio row that answers the question, from the same lists the panel draws. */
async function answerRow(root: Locator, question: MissionQuestion): Promise<number> {
  const { answer } = question;
  const ids = await root
    .locator("[data-text-option]")
    .evaluateAll((els) => els.map((el) => el.getAttribute("data-text-option")));
  let id: string | undefined;
  if (answer.kind === "pick-player") id = answer.entity;
  else if (answer.kind === "pick-zone") {
    const set = new Set(answer.cells);
    id = zoneOptions(answer).find((o) => o.cells.every((c) => set.has(`c${c.col}-r${c.row}`)))?.id;
  }
  const index = id === undefined ? -1 : ids.indexOf(id);
  if (index < 0) throw new Error(`watch-gym-clip: no Text version row answers “${question.id}”`);
  return index;
}

async function completeKeyboard(d: KeyboardDriver, question: MissionQuestion): Promise<void> {
  const root = d.read.locator(ROOT);
  const panel = d.read.locator(PANEL);
  await d.tabTo(root.getByRole("button", { name: "Play sequence" }));
  await d.press("Enter");
  await expect(panel, "watch-gym-clip: Play wakes the panel").toHaveAttribute(
    "data-panel-open",
    "true",
  );
  await d.tabTo(panel.getByRole("switch", { name: "Text version" }));
  await d.press("Space");
  await expect(panel, "watch-gym-clip: the Text version is on").toHaveAttribute(
    "data-text-version",
    "true",
  );
  const { answer } = question;
  if (answer.kind === "tap-point") {
    const cell = cellOf({ x: answer.x, y: answer.y }, "plus-x");
    const area = panel.getByRole("combobox", { name: "Area along the pitch", exact: true });
    const side = panel.getByRole("combobox", { name: "Side", exact: true });
    await pickWithKeyboard(d, area, CELL_COLUMNS[cell.col] ?? "", CELL_COLUMNS.length);
    await pickWithKeyboard(d, side, CELL_ROWS[cell.row] ?? "", CELL_ROWS.length);
  } else {
    const index = await answerRow(panel, question);
    const radios = panel.locator("[data-text-answer]").getByRole("radio");
    await d.tabTo(radios.first());
    if (index === 0) await d.press("Space");
    for (let i = 0; i < index; i += 1) await d.press("ArrowDown");
    await expect(radios.nth(index), "watch-gym-clip: the answer row is chosen").toHaveAttribute(
      "aria-checked",
      "true",
    );
  }
  await d.tabTo(panel.getByRole("button", { name: "Check answer", exact: true }));
  await d.press("Enter");
}

export async function complete(
  d: PointerDriver | KeyboardDriver,
  props: WatchGymClipProps,
): Promise<void> {
  const question = questionOf(props);
  const reader = d.kind === "pointer" ? d.page : d.read;
  // The lazy chunk, the mission chunk and the clip file may still be loading.
  await reader.locator(`${ROOT} [data-clip-stage="ready"]`).waitFor();
  if (d.kind === "pointer") await completePointer(d, question);
  else await completeKeyboard(d, question);
}

export async function assertDone(page: Page, props: WatchGymClipProps): Promise<void> {
  const question = questionOf(props);
  const root = page.locator(ROOT);
  await expect(root, "watch-gym-clip: the step is done after the reveal").toHaveAttribute(
    "data-done",
    "true",
  );
  const reveal = root.locator("[data-reveal]");
  await expect(reveal, "watch-gym-clip: the oracle's answer is graded correct").toHaveAttribute(
    "data-reveal",
    "correct",
  );
  await expect(reveal.locator("[data-reveal-verdict]")).toHaveText(REVEAL_CORRECT);
  const { answer } = question;
  if (answer.kind === "pick-zone") {
    await expect(reveal.locator("[data-reveal-detail]")).toHaveText(
      `The answer is the ${answer.zoneName}.`,
    );
  }
  // Embedded: the lesson CTA stays the one primary; the player adds none.
  await expect(root.locator("[data-primary]"), "watch-gym-clip: no primary of its own").toHaveCount(
    0,
  );
  await expect(root.getByRole("button", { name: "Next clip" })).toHaveCount(0);
}
