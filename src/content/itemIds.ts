// The one read of the quiz item ids a step asks (ADR 0038). Pure and type-only, with no React,
// DOM or module state, so the browser app, tests and the node-run content validator share it.

/** The registered interactions that ask quiz items. `offside-line` can ask one item per judge frame. */
export const ITEM_INTERACTIONS: ReadonlySet<string> = new Set([
  "quiz-choice",
  "tap-pitch",
  "arrange-shape",
  "offside-line",
]);

/** The interaction-bearing part of a lesson step these functions read. */
export interface ItemStep {
  interaction?: { id: string; props: object } | null | undefined;
}

function frameItemIds(props: object): string[] {
  const frames = (props as { frames?: unknown }).frames;
  if (!Array.isArray(frames)) return [];
  return frames.flatMap((frame) => {
    if (typeof frame !== "object" || frame === null) return [];
    const itemId = (frame as { itemId?: unknown }).itemId;
    return typeof itemId === "string" ? [itemId] : [];
  });
}

/**
 * The quiz item ids a step asks, in the order the learner meets them. Single-item interactions
 * read `props.itemId`; an offside-line judge step reads every string `frames[].itemId` defensively,
 * so a frame is never invisible to lock-in counting, validation or the walker.
 */
export function itemIdsOf(step: ItemStep): string[] {
  const interaction = step.interaction;
  if (!interaction || !ITEM_INTERACTIONS.has(interaction.id)) return [];
  if (interaction.id === "offside-line") return frameItemIds(interaction.props);
  const itemId = (interaction.props as { itemId?: unknown }).itemId;
  return typeof itemId === "string" ? [itemId] : [];
}
