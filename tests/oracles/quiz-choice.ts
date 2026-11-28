// Oracle for `quiz-choice`: picks the option whose label is the quiz key's answer label, checks it,
// and confirms the feedback. Pointer: click the option, then "Check answer". Keyboard: Tab into the
// radio group, arrow keys (or Space on the first option) until the answer is checked, Tab to "Check
// answer", Enter. The same assertDone ends both passes.
import { expect, type Page } from "@playwright/test";
import type { QuizChoiceProps } from "../../src/interactions/schemas.ts";
import type { KeyboardDriver, PointerDriver, QuizKey } from "../walker/drivers.ts";

const SLOT = '[data-interaction="quiz-choice"]';

function keyFor(props: QuizChoiceProps, quiz: QuizKey[]): QuizKey {
  const key = quiz.find((q) => q.id === props.itemId);
  if (!key) throw new Error(`quiz-choice: no answer key for quiz item “${props.itemId}”`);
  return key;
}

export async function complete(
  d: PointerDriver | KeyboardDriver,
  props: QuizChoiceProps,
  ctx: { quiz: QuizKey[] },
): Promise<void> {
  const key = keyFor(props, ctx.quiz);
  if (d.kind === "pointer") {
    const slot = d.page.locator(SLOT);
    await slot.getByRole("radio", { name: key.answerLabel, exact: true }).click();
    await slot.getByRole("button", { name: "Check answer", exact: true }).click();
    return;
  }
  const slot = d.read.locator(SLOT);
  const radios = slot.getByRole("radio");
  // A radio's text sits in its label, so find the answer by accessible name, then by position.
  const answer = await slot
    .getByRole("radio", { name: key.answerLabel, exact: true })
    .elementHandle();
  const index = answer
    ? await radios.evaluateAll((els, el) => els.indexOf(el as HTMLElement), answer)
    : -1;
  if (index < 0) throw new Error(`quiz-choice: no option labelled “${key.answerLabel}”`);
  await d.tabTo(radios.first());
  if (index === 0) await d.press("Space");
  for (let i = 0; i < index; i += 1) await d.press("ArrowDown");
  await expect(radios.nth(index), "quiz-choice: answer checked").toHaveAttribute(
    "aria-checked",
    "true",
  );
  await d.tabTo(slot.getByRole("button", { name: "Check answer", exact: true }));
  await d.press("Enter");
}

export async function assertDone(page: Page, props: QuizChoiceProps): Promise<void> {
  const quiz = page.locator(`${SLOT} [data-quiz-choice="${props.itemId}"]`);
  const panel = quiz.locator("[data-quiz-explanation]");
  await expect(panel, "quiz-choice: explanation panel").toBeVisible();
  await expect(panel, "quiz-choice: focus on the explanation").toBeFocused();
  await expect(quiz.locator("[data-quiz-feedback]").first(), "quiz-choice: feedback").toBeVisible();
  await expect(
    quiz.getByRole("button", { name: "Check answer", exact: true }),
    "quiz-choice: Check answer removed",
  ).toHaveCount(0);
  await expect(quiz.locator("[data-interaction-readout]"), "quiz-choice: readout").not.toBeEmpty();
}
