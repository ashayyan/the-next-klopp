// GOLD-01 (07 D-06): the ten-layer proof on every lesson the manifest marks `reference: true`.
// One lesson (the golden lesson) is walked once with the pointer and each layer then prints one line:
//   layers: {lesson} {layer} ok
//   layers: {lesson} {layer} missing: what to fix
// in the fixed order spec, mdx, data, scene, interactions, claims, event, srs, feedback, manifest.
// The test fails at the end, listing every `missing:` line, so one run names every broken layer.
// With no reference lesson the first test fails: the check never passes vacuously. It rides the
// existing walker job (ADR 0007), so it is no new required check. Port 4174 only (the walker config).
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, type Page, test } from "@playwright/test";
import { lessonSchema } from "../../src/schemas/lesson.ts";
import { ORACLES } from "../oracles/index.ts";
import { pointerDriver } from "./drivers.ts";
import { WALKER_FEEDBACK_DIR } from "./feedback-dir.ts";
import { referenceLessons, type WalkerLesson, walkedLessons } from "./manifest.ts";
import { quizKeys } from "./passes.ts";

/** The ten layers, in the order their lines are printed. */
const LAYERS = [
  "spec",
  "mdx",
  "data",
  "scene",
  "interactions",
  "claims",
  "event",
  "srs",
  "feedback",
  "manifest",
] as const;
type Layer = (typeof LAYERS)[number];

const NO_REFERENCE_MESSAGE =
  "layers: no lesson is marked reference: true. Mark the golden lesson in its lesson.json.";

const references = referenceLessons();

test("layers: a reference lesson exists", () => {
  if (references.length === 0) throw new Error(NO_REFERENCE_MESSAGE);
  expect(references.length, "exactly one lesson is the reference").toBe(1);
});

/** A manifest lesson with the fields the probes read from its own folder. */
interface Folder {
  dir: string;
  specText: string;
}

function readFolder(lesson: WalkerLesson): Folder {
  const dir = lesson.dir;
  if (!dir) throw new Error(`the manifest lists no folder for ${lesson.id}`);
  return { dir, specText: readFileSync(join(dir, "lesson.json"), "utf8") };
}

/** Every raw row of one IndexedDB store of the `tnk` database in this browser profile. */
function idbRows(page: Page, store: string): Promise<Record<string, unknown>[]> {
  return page.evaluate(
    (name) =>
      new Promise<Record<string, unknown>[]>((resolve) => {
        const open = indexedDB.open("tnk");
        open.onerror = () => resolve([]);
        open.onsuccess = () => {
          const db = open.result;
          if (!db.objectStoreNames.contains(name)) {
            db.close();
            resolve([]);
            return;
          }
          const all = db.transaction(name, "readonly").objectStore(name).getAll();
          all.onsuccess = () => {
            db.close();
            resolve(all.result as Record<string, unknown>[]);
          };
          all.onerror = () => {
            db.close();
            resolve([]);
          };
        };
      }),
    store,
  );
}

interface RegistryLike {
  id: string;
  title: string;
}

function registryTitles(): Map<string, string> {
  const parsed = JSON.parse(readFileSync("research/SOURCE_REGISTRY.json", "utf8")) as
    | RegistryLike[]
    | { sources?: RegistryLike[]; entries?: RegistryLike[] };
  const list = Array.isArray(parsed) ? parsed : (parsed.sources ?? parsed.entries ?? []);
  return new Map(list.map((e) => [e.id, e.title]));
}

/** Layer 1: the validator prints nothing about this lesson and lesson.json parses as spec v1. */
function specLayer(lesson: WalkerLesson, folder: Folder): string | null {
  const run = spawnSync(process.execPath, ["scripts/validate-content.ts"], {
    encoding: "utf8",
    shell: false,
  });
  const lines = `${run.stdout}${run.stderr}`.split("\n").filter((l) => l.includes(folder.dir));
  if (lines.length > 0) return `missing: the validator reports ${lines[0]}`;
  const parsed = lessonSchema.safeParse(JSON.parse(folder.specText));
  if (!parsed.success)
    return `missing: lesson.json does not match spec v1 (${parsed.error.message})`;
  if (parsed.data.id !== lesson.id) return "missing: lesson.json id differs from the manifest";
  return null;
}

/** Layer 3: every data ref is in the catalog with the sha256 of the published file. */
function dataLayer(folder: Folder): string | null {
  const spec = JSON.parse(folder.specText) as {
    dataRefs: string[];
    steps: { dataRefs: string[] }[];
  };
  const refs = [...new Set([...spec.dataRefs, ...spec.steps.flatMap((s) => s.dataRefs)])];
  if (refs.length === 0) return "missing: the lesson lists no data ref in dataRefs";
  const catalog = JSON.parse(readFileSync("public/data/catalog.json", "utf8")) as {
    datasets: { files: { path: string; sha256: string }[] }[];
  };
  const files = catalog.datasets.flatMap((d) => d.files);
  for (const ref of refs) {
    const entry = files.find((f) => f.path === ref);
    if (!entry) return `missing: ${ref} is not listed in public/data/catalog.json`;
    const file = join("public", "data", ref);
    if (!existsSync(file)) return `missing: ${ref} is not in public/data`;
    const actual = createHash("sha256").update(readFileSync(file)).digest("hex");
    if (actual !== entry.sha256) {
      return `missing: ${ref} has sha256 ${actual}, the catalog says ${entry.sha256}`;
    }
  }
  return null;
}

/** Notes of the walker's temp feedback folder that carry this lesson and step. */
function feedbackLines(note: string): { lessonId?: string; stepId?: string }[] {
  if (!existsSync(WALKER_FEEDBACK_DIR)) return [];
  return readdirSync(WALKER_FEEDBACK_DIR)
    .filter((name) => /^\d{4}-\d{2}\.jsonl$/.test(name))
    .flatMap((name) =>
      readFileSync(join(WALKER_FEEDBACK_DIR, name), "utf8")
        .split("\n")
        .filter((line) => line.trim() !== "")
        .map((line) => JSON.parse(line) as { note?: string; lessonId?: string; stepId?: string })
        .filter((l) => l.note === note),
    );
}

const firstLine = (error: unknown): string =>
  String((error as Error).message ?? error)
    .split("\n")[0]
    ?.slice(0, 200) ?? "failed";

for (const lesson of references) {
  test(`layers: ${lesson.id}`, async ({ page }) => {
    test.setTimeout(180_000);
    const folder = readFolder(lesson);
    const titles = registryTitles();
    const result = new Map<Layer, string | null>();
    const problems = {
      mdx: [] as string[],
      scene: [] as string[],
      interactions: [] as string[],
      claims: [] as string[],
    };
    let walkStopped: string | null = null;
    let chipsOpened = 0;
    let oraclesRun = 0;

    result.set("spec", specLayer(lesson, folder));
    result.set("data", dataLayer(folder));

    // The walk: every step once with the pointer, oracles complete each interaction.
    const quiz = quizKeys(lesson);
    await page.goto(lesson.route);
    for (const [index, step] of lesson.steps.entries()) {
      try {
        const heading = page.locator("[data-lesson-step] h2").first();
        await expect(heading).toBeVisible();
        const shown = ((await heading.textContent()) ?? "").trim();
        if (step.heading !== null && shown !== step.heading) {
          problems.mdx.push(
            `${step.id}: the screen shows “${shown}”, the manifest says “${step.heading}”`,
          );
        }
        if (!(await page.locator(`#step-heading-${step.screen}`).count())) {
          problems.mdx.push(`${step.id}: no heading with id step-heading-${step.screen}`);
        }

        // Claims: every chip opens its registry entry.
        const chips = page.locator("[data-source-chip]");
        for (let i = 0; i < (await chips.count()); i += 1) {
          const chip = chips.nth(i);
          const cite = (await chip.getAttribute("data-cite")) ?? "";
          chipsOpened += 1;
          await chip.click();
          const dialog = page.getByRole("dialog");
          try {
            await expect(dialog).toContainText("Open the source", { timeout: 5000 });
            const title = titles.get(cite);
            if (title !== undefined) {
              await expect(page.getByRole("dialog", { name: title, exact: true })).toHaveCount(1, {
                timeout: 2000,
              });
            }
          } catch {
            problems.claims.push(`${step.id}: the chip for “${cite}” does not open its source`);
          }
          await page.keyboard.press("Escape");
          await expect(dialog).toHaveCount(0);
        }

        if (step.interaction) {
          const oracle = ORACLES[step.interaction.id];
          if (!oracle) throw new Error(`no oracle for ${step.interaction.id}`);
          const slider = page.getByRole("slider", { name: "Sequence time" });
          const sceneStep = step.interaction.id === "scene-playback";
          const before = sceneStep ? await slider.inputValue() : null;
          try {
            await oracle.complete(pointerDriver(page), step.interaction.props, { quiz });
            await oracle.assertDone(page, step.interaction.props, { quiz });
            oraclesRun += 1;
          } catch (error) {
            problems.interactions.push(`${step.id}: ${firstLine(error)}`);
            throw error;
          }
          if (sceneStep) {
            const after = await slider.inputValue();
            if (before === after) {
              problems.scene.push(`${step.id}: the scene time did not move (${before})`);
            }
          }
        }
        const cta = page.locator('main [data-variant="primary"]');
        await expect(cta).toHaveCount(1);
        await cta.click();
      } catch (error) {
        walkStopped = `step ${index + 1} (${step.id}): ${firstLine(error)}`;
        break;
      }
    }
    const hasSceneStep = lesson.steps.some((s) => s.interaction?.id === "scene-playback");
    if (!hasSceneStep) problems.scene.push("the lesson has no scene-playback step");
    if (walkStopped === null) {
      await expect(page.locator("[data-lesson-complete]")).toBeVisible();
    }

    const interactionSteps = lesson.steps.filter((s) => s.interaction).length;
    if (walkStopped === null && oraclesRun !== interactionSteps) {
      problems.interactions.push(`only ${oraclesRun} of ${interactionSteps} interactions ran`);
    }

    result.set(
      "mdx",
      problems.mdx.length > 0
        ? `missing: ${problems.mdx[0]}`
        : walkStopped
          ? `missing: the walk stopped at ${walkStopped}`
          : null,
    );
    result.set("scene", problems.scene.length > 0 ? `missing: ${problems.scene[0]}` : null);
    result.set(
      "interactions",
      problems.interactions.length > 0
        ? `missing: ${problems.interactions[0]}`
        : walkStopped
          ? `missing: the walk stopped at ${walkStopped}`
          : null,
    );
    result.set(
      "claims",
      problems.claims.length > 0
        ? `missing: ${problems.claims[0]}`
        : chipsOpened === 0
          ? "missing: the lesson shows no source chip"
          : null,
    );

    // Event: an attempt row for this lesson and a study day.
    const attempts = (await idbRows(page, "attempts")).filter((r) => r.lessonId === lesson.id);
    const days = await idbRows(page, "studyDays");
    result.set(
      "event",
      attempts.length === 0
        ? "missing: no attempts row for this lesson in IndexedDB tnk"
        : days.length === 0
          ? "missing: no studyDays row in IndexedDB tnk"
          : null,
    );

    // SRS: one card per lock-in item, none for any other item.
    const expected = lesson.steps
      .filter((s) => s.stage === "lock-in")
      .map((s) => (s.interaction?.props as { itemId?: string } | undefined)?.itemId)
      .filter((id): id is string => typeof id === "string")
      .map((id) => `${lesson.id}/${id}`)
      .sort();
    const cards = (await idbRows(page, "cards"))
      .map((r) => String(r.cardId))
      .filter((id) => id.startsWith(`${lesson.id}/`))
      .sort();
    result.set(
      "srs",
      JSON.stringify(cards) === JSON.stringify(expected)
        ? null
        : `missing: cards ${JSON.stringify(cards)}, expected ${JSON.stringify(expected)}`,
    );

    // Feedback: a confusion note on touch-drag-corner reaches the feedback file.
    const touch = lesson.steps.find((s) => s.stage === "touch");
    let feedback: string | null = "missing: the lesson has no touch step to post a note on";
    if (touch) {
      feedback = "missing: the note did not reach the feedback file";
      for (let attempt = 0; attempt < 2 && feedback !== null; attempt += 1) {
        const note = `layers probe ${lesson.id} ${Date.now()}`;
        await page.goto(`${lesson.route}?step=${touch.id}`);
        await page.waitForFunction(() => document.documentElement.dataset.walkerReady === "true");
        await page.getByRole("button", { name: "I'm confused here" }).click();
        await page.getByLabel("Note (optional)").fill(note);
        await page.getByRole("button", { name: "Save note" }).click();
        await expect(page.getByText("Note saved on this computer.")).toBeVisible();
        const deadline = Date.now() + 10_000;
        while (Date.now() < deadline) {
          const hit = feedbackLines(note).find(
            (l) => l.lessonId === lesson.id && l.stepId === touch.id,
          );
          if (hit) {
            feedback = null;
            break;
          }
          await page.waitForTimeout(250);
        }
      }
    }
    result.set("feedback", feedback);

    // Manifest: the walker lists the lesson.
    result.set(
      "manifest",
      walkedLessons().some((l) => l.id === lesson.id)
        ? null
        : "missing: the walker manifest does not list this lesson",
    );

    const lines = LAYERS.map((layer) => {
      const outcome = result.get(layer);
      return `layers: ${lesson.id} ${layer} ${outcome === null || outcome === undefined ? "ok" : outcome}`;
    });
    for (const line of lines) console.log(line);
    const missing = lines.filter((l) => l.includes(" missing: "));
    expect(missing, missing.join("\n")).toEqual([]);
  });
}
