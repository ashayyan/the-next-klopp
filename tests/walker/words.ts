// Word-count parity (CONT-02, RESEARCH pitfall 1): the content validator, `npm run review:screens`
// and the walker count a step's words by one rule. The validator reads the MDX and writes
// `steps[].words` to content/lesson-manifest.json; the walker reads the DOM here and compares.
// The count is made the same way as the review collector's `stepText`: claim chrome
// (`[data-claim-meta]`), `pre` and `code` are hidden in place, `innerText` is read (it needs layout,
// so a detached clone would answer differently), then the nodes are restored. The split rule is the
// shared `countWords`, so the three counters cannot drift apart.
import { expect, type Page } from "@playwright/test";
import { countWords } from "../../scripts/lib/words.ts";
import type { WalkerStep } from "./manifest.ts";

/** The words the learner reads as prose in the screen on show, by the shared rule. */
export async function domStepWords(page: Page): Promise<number> {
  const text = await page.evaluate(() => {
    const step = document.querySelector("[data-lesson-step]");
    if (!step) return null;
    const skipped = [...step.querySelectorAll<HTMLElement>("[data-claim-meta], pre, code")];
    const before = skipped.map((node) => node.style.display);
    for (const node of skipped) node.style.display = "none";
    // biome-ignore lint/performance/useDomNodeTextContent: the rendered text is what a visitor reads.
    const rendered = (step as HTMLElement).innerText ?? step.textContent ?? "";
    const read = rendered.replace(/\s+/g, " ").trim();
    skipped.forEach((node, i) => {
      node.style.display = before[i] ?? "";
    });
    return read;
  });
  if (text === null) throw new Error("no [data-lesson-step] on the page");
  return countWords(text);
}

/**
 * The words the `<Visual>` children of the screen on show add, by the same rule (WR-02): the text
 * of every `[data-visual]`, with the scene still (its pitch labels are not prose), claim chrome,
 * `pre` and `code` hidden in place.
 */
export async function domVisualWords(page: Page): Promise<number> {
  const texts = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>("[data-visual]")].map((visual) => {
      const skipped = [
        ...visual.querySelectorAll<HTMLElement>("[data-scene-still], [data-claim-meta], pre, code"),
      ];
      const before = skipped.map((node) => node.style.display);
      for (const node of skipped) node.style.display = "none";
      // biome-ignore lint/performance/useDomNodeTextContent: the rendered text is what a visitor reads.
      const rendered = visual.innerText ?? visual.textContent ?? "";
      skipped.forEach((node, i) => {
        node.style.display = before[i] ?? "";
      });
      return rendered.replace(/\s+/g, " ").trim();
    }),
  );
  return texts.reduce((sum, text) => sum + countWords(text), 0);
}

/** Fails when the screen's DOM word count differs from the manifest, naming the step and both. */
export async function expectStepWords(page: Page, step: WalkerStep, where: string): Promise<void> {
  const dom = await domStepWords(page);
  expect(
    dom,
    `${where}: word count differs: manifest says ${step.words}, the screen has ${dom} (step ${step.id})`,
  ).toBe(step.words);
  const visual = await domVisualWords(page);
  const expected = step.visualWords ?? 0;
  expect(
    visual,
    `${where}: <Visual> word count differs: manifest says ${expected}, the visual region has ${visual} (step ${step.id})`,
  ).toBe(expected);
}
