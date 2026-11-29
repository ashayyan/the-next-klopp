import { describe, expect, it } from "vitest";
import { plural } from "./plural.ts";

describe("plural", () => {
  it("uses the singular form only for exactly one", () => {
    expect(plural(1, "part", "parts")).toBe("1 part");
    expect(plural(2, "part", "parts")).toBe("2 parts");
    expect(plural(0, "lesson", "lessons")).toBe("0 lessons");
    expect(plural(29, "track", "tracks")).toBe("29 tracks");
  });

  it("works for a noun phrase such as '1 lesson ready'", () => {
    expect(`${plural(1, "lesson", "lessons")} ready`).toBe("1 lesson ready");
  });
});
