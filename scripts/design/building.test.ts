// The building floor plan (Phase 12): seven floors, every track once, every micro-lesson once, and
// the generated module in step with docs/coverage/atoms.json.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ATOMS, expectedModule, OUT } from "./build-building.ts";
import { type AtomLike, buildFloors, PART_ORDER, partOfTrack } from "./building.ts";

const atoms = (JSON.parse(readFileSync(ATOMS, "utf8")) as { atoms: AtomLike[] }).atoms;

describe("building floors", () => {
  const floors = buildFloors(atoms);

  it("has the brief's seven parts, A at the bottom", () => {
    expect(floors.map((f) => f.letter)).toEqual([...PART_ORDER]);
  });

  it("holds every track and every micro-lesson exactly once", () => {
    const trackIds = new Set(atoms.map((a) => a.track));
    const placed = floors.flatMap((f) => f.tracks.map((t) => t.n));
    expect(placed.length).toBe(trackIds.size);
    expect(new Set(placed)).toEqual(trackIds);
    const micro = atoms.reduce((s, a) => s + a.microLessons.length, 0);
    expect(floors.flatMap((f) => f.tracks).reduce((s, t) => s + t.slugs.length, 0)).toBe(micro);
  });

  it("puts brief tracks on their brief part and beyond-brief tracks beside their anchor", () => {
    expect(partOfTrack(0)).toBe("A");
    expect(partOfTrack(12)).toBe("B");
    expect(partOfTrack(28)).toBe("G");
    expect(partOfTrack(29)).toBe("A");
    expect(partOfTrack(40)).toBe("D");
    expect(partOfTrack(45)).toBe("F");
  });

  it("keeps the Start here lessons first on the ground floor", () => {
    const first = floors[0]?.tracks[0];
    expect(first?.n).toBe(0);
    expect(first?.slugs.slice(0, 2)).toEqual(["how-the-app-works", "the-lesson-loop"]);
  });

  it("generated module matches atoms.json (run npm run building on drift)", () => {
    expect(readFileSync(OUT, "utf8").replace(/\r\n/g, "\n")).toBe(expectedModule());
  });
});
