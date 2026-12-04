// PH-03: on a phone the callouts are numbers on the pitch and their text a numbered list under it.
// `visibleNotes` gives the notes shown at t in scene order; "numbered" draws 1, 2, 3 in that order
// instead of the text, and "chips" (the default) still draws the text.
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import throwIn from "../../../content/scenes/throw-in-positions.json";
import { sceneSchema } from "../../scene/schema.ts";
import { Pitch } from "../Pitch.tsx";
import { SceneLayer, visibleNotes } from "./SceneLayer.tsx";

const scene = sceneSchema.parse(throwIn);

function render(notes?: "chips" | "numbered"): string {
  return renderToStaticMarkup(
    <Pitch title={scene.label} length={scene.pitch.length} width={scene.pitch.width}>
      <SceneLayer scene={scene} t={0} mode="stepped" notes={notes} />
    </Pitch>,
  );
}

describe("numbered callouts", () => {
  it("lists the notes shown at t in scene order", () => {
    const notes = visibleNotes(scene, 0);
    expect(notes.length).toBeGreaterThan(0);
    expect(notes[0]?.text).toBe("Opponents stay 2 m away");
  });

  it("draws the number, not the text, when numbered, and the text by default", () => {
    const numbered = render("numbered");
    const notesLayer = /<g data-layer="notes">.*?<\/g><g data-layer="points">/s.exec(numbered)?.[0];
    expect(notesLayer).toBeDefined();
    expect(notesLayer).toMatch(/>1<\/text>/);
    expect(notesLayer).not.toContain("Opponents stay");
    expect(render()).toContain("Opponents stay 2 m away");
  });
});
