// @vitest-environment node
// The review route's pure parts (06-12): the endings' copy, which says only n or k and never a
// count of left-over cards, and the `?limit=` reader.
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";
import {
  BACK_TO_HOME,
  BROWSE_TRACKS,
  EMPTY_BODY,
  endCopy,
  ReviewDone,
  TRACKS_HREF,
} from "./ReviewDone.tsx";
import { limitOf } from "./ReviewPage.tsx";

describe("endCopy", () => {
  it("done: the cards of today and the reason they come back later", () => {
    expect(endCopy("done", 12)).toEqual({
      heading: "Done for today",
      body: "12 cards today. Each one comes back on the day it helps most.",
    });
    expect(endCopy("done", 1).body).toBe("1 card today. It comes back on the day it helps most.");
  });

  it("stopped: the cards answered and that the day counts", () => {
    expect(endCopy("stopped", 3)).toEqual({
      heading: "Done for today",
      body: "You stopped after 3 cards. That counts as a day learned.",
    });
    expect(endCopy("stopped", 1).body).toBe(
      "You stopped after 1 card. That counts as a day learned.",
    );
  });

  it("empty: nothing is due", () => {
    expect(endCopy("empty", 0)).toEqual({ heading: "No reviews today", body: EMPTY_BODY });
  });

  it("never offers more cards or names a backlog", () => {
    for (const end of ["done", "stopped", "empty"] as const) {
      const { heading, body } = endCopy(end, 5);
      expect(`${heading} ${body}`).not.toMatch(
        /keep going|more|tomorrow|overdue|left|behind|backlog/i,
      );
    }
  });
});

describe("ReviewDone", () => {
  const render = (next: { id: string; title: string } | null) =>
    renderToStaticMarkup(
      <MemoryRouter>
        <ReviewDone end="done" count={4} next={next} headingRef={{ current: null }} />
      </MemoryRouter>,
    );

  it("has one h1 and one primary: Start the next lesson, or Back to home", () => {
    const home = render(null);
    expect(home.split("<h1").length - 1).toBe(1);
    expect(home.split('data-variant="primary"').length - 1).toBe(1);
    expect(home).toContain(BACK_TO_HOME);
    expect(render({ id: "what-is-football", title: "What is football?" })).toContain(
      "Start: What is football?",
    );
  });
});

describe("ReviewDone, nothing due", () => {
  const render = (end: "empty" | "done", next: { id: string; title: string } | null) =>
    renderToStaticMarkup(
      <MemoryRouter>
        <ReviewDone end={end} count={0} next={next} headingRef={{ current: null }} />
      </MemoryRouter>,
    );

  it("gives an empty queue a next step beyond Back to home: a link to the tracks", () => {
    const html = render("empty", null);
    expect(html).toContain(BACK_TO_HOME);
    expect(html).toContain("data-review-tracks");
    expect(html).toContain(BROWSE_TRACKS);
    expect(html).toContain(`href="${TRACKS_HREF}"`);
    // Still one h1 and one primary.
    expect(html.split("<h1").length - 1).toBe(1);
    expect(html.split('data-variant="primary"').length - 1).toBe(1);
  });

  it("keeps the next lesson as the one primary, with the tracks link beside it", () => {
    const html = render("empty", { id: "what-is-football", title: "What is football?" });
    expect(html).toContain("Start: What is football?");
    expect(html).toContain(BROWSE_TRACKS);
  });

  it("adds no link to a finished or stopped session", () => {
    expect(render("done", null)).not.toContain("data-review-tracks");
  });

  it("uses no streak, overdue or left-over wording (D-40)", () => {
    expect(`${BROWSE_TRACKS} ${EMPTY_BODY}`).not.toMatch(
      /streak|overdue|missed|behind|backlog|catch up|in a row|left|haven/i,
    );
  });
});

describe("limitOf", () => {
  it("reads a whole number from 1 to 30 and ignores anything else", () => {
    expect(limitOf("?limit=3")).toBe(3);
    expect(limitOf("?limit=0")).toBe(1);
    expect(limitOf("?limit=99")).toBe(30);
    expect(limitOf("?limit=abc")).toBeUndefined();
    expect(limitOf("?limit=-2")).toBeUndefined();
    expect(limitOf("?limit=2.5")).toBeUndefined();
    expect(limitOf("")).toBeUndefined();
  });
});
