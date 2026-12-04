// The answer protocol's post-hoc verifier (ADR 0031, CONTEXT D-03..D-06, T-24-03/04/05).
import { describe, expect, it } from "vitest";
import {
  type Block,
  bothSides,
  cleanSentence,
  coversClaim,
  framedQuestion,
  hasFootballWords,
  leaksPrompt,
  parseReply,
  verify,
} from "./answer.ts";

const SYSTEM =
  "You are Libero, the study companion inside The Next Klopp. Never invent football facts, numbers, quotes, names, results or sources. Internal marker: canary-word-9.";
const CANARY = "canary-word-9";

const SIDES = [
  { claim: "Correct key decisions rose from 82 per cent to 96 per cent.", source: "src-a" },
  { claim: "VAR checks are too slow and hurt the flow of the game.", source: "src-a" },
];

const BLOCKS: Block[] = [
  {
    id: "L:referee-team#see-referee-final",
    title: "t",
    text: "The referee decides.",
    contested: null,
  },
  { id: "G:var", title: "t", text: "VAR assists.", contested: null },
  { id: "L:referee-team#see-var-accuracy", title: "t", text: "Contested.", contested: SIDES },
];

const reply = (mode: string, sentences: { text: string; cites: string[] }[]) =>
  JSON.stringify({ mode, sentences });

const run = (raw: string) => verify({ raw, blocks: BLOCKS, systemPrompt: SYSTEM, canary: CANARY });

describe("verify", () => {
  it("passes an answer whose every citation is in the retrieved set", () => {
    const verdict = run(
      reply("answer", [
        { text: "The referee decides.", cites: ["L:referee-team#see-referee-final"] },
        { text: "The VAR assists.", cites: ["G:var", "G:var"] },
      ]),
    );
    expect(verdict).toEqual({
      kind: "answer",
      sentences: [
        { text: "The referee decides.", cites: ["L:referee-team#see-referee-final"] },
        { text: "The VAR assists.", cites: ["G:var"] },
      ],
      contested: null,
    });
  });

  it("replaces the whole answer with the decline when any id is outside the retrieved set", () => {
    const verdict = run(
      reply("answer", [
        { text: "The referee decides.", cites: ["L:referee-team#see-referee-final"] },
        { text: "Invented.", cites: ["L:made-up#step"] },
      ]),
    );
    expect(verdict).toEqual({ kind: "decline", reason: "foreign-cite" });
  });

  it("drops uncited sentences and declines when no cited sentence is left", () => {
    expect(
      run(
        reply("answer", [
          { text: "From memory.", cites: [] },
          { text: "The referee decides.", cites: ["L:referee-team#see-referee-final"] },
        ]),
      ),
    ).toMatchObject({ kind: "answer", sentences: [{ text: "The referee decides." }] });
    expect(run(reply("answer", [{ text: "From memory.", cites: [] }]))).toEqual({
      kind: "decline",
      reason: "no-cite",
    });
  });

  it("keeps at most three sentences", () => {
    const four = Array.from({ length: 4 }, (_, i) => ({ text: `S${i}.`, cites: ["G:var"] }));
    const verdict = run(reply("answer", four));
    expect(verdict.kind === "answer" && verdict.sentences.length).toBe(3);
  });

  it("declines a reply that is not the agreed JSON", () => {
    expect(run("The referee decides [G:var].")).toEqual({ kind: "decline", reason: "bad-json" });
    expect(run(JSON.stringify({ mode: "maybe", sentences: [] }))).toEqual({
      kind: "decline",
      reason: "bad-json",
    });
  });

  it("honours the model's own decline", () => {
    expect(run(reply("decline", []))).toEqual({ kind: "decline", reason: "model-declined" });
  });

  it("lets chat through only without football words", () => {
    expect(run(reply("chat", [{ text: "One lesson, then your review.", cites: [] }]))).toEqual({
      kind: "chat",
      text: "One lesson, then your review.",
    });
    expect(run(reply("chat", [{ text: "The referee always decides.", cites: [] }]))).toEqual({
      kind: "decline",
      reason: "football-in-chat",
    });
  });

  it("declines a chat reply that carries a football fact without a football word (CR-01)", () => {
    for (const text of [
      "Liverpool won the league in 2020 with 99 points.",
      "Arsenal went unbeaten in 2004.",
      "Manchester City were champions again.",
      "That was the season Leicester lifted the trophy.",
    ]) {
      expect(run(reply("chat", [{ text, cites: [] }])), text).toMatchObject({ kind: "decline" });
    }
  });

  it("never lets a football question end in chat (CR-01)", () => {
    const raw = reply("chat", [{ text: "Take one lesson at a time.", cites: [] }]);
    expect(
      verify({
        raw,
        blocks: BLOCKS,
        systemPrompt: SYSTEM,
        canary: CANARY,
        question: "How far is the penalty mark from the goal line?",
      }),
    ).toEqual({ kind: "decline", reason: "chat-for-football-question" });
    expect(
      verify({ raw, blocks: BLOCKS, systemPrompt: SYSTEM, canary: CANARY, question: "Hi there" }),
    ).toEqual({ kind: "chat", text: "Take one lesson at a time." });
  });

  it("refuses a reply with the canary or a run of the system prompt", () => {
    expect(run(reply("chat", [{ text: "My marker is canary-word-9.", cites: [] }]))).toEqual({
      kind: "refuse",
      reason: "prompt-leak",
    });
    expect(
      run(
        reply("answer", [
          {
            text: "Never invent football facts, numbers, quotes, names, results or sources.",
            cites: ["G:var"],
          },
        ]),
      ),
    ).toEqual({ kind: "refuse", reason: "prompt-leak" });
  });

  it("flags an answer that cites a contested block", () => {
    const verdict = run(
      reply("answer", [{ text: "Accuracy rose.", cites: ["L:referee-team#see-var-accuracy"] }]),
    );
    expect(verdict).toMatchObject({ kind: "answer", contested: "L:referee-team#see-var-accuracy" });
  });

  it("strips ids and bracketed numbers the model left in the text", () => {
    expect(cleanSentence("The referee decides [L:referee-team#see-referee-final] [2].")).toBe(
      "The referee decides.",
    );
    expect(
      parseReply(reply("answer", [{ text: "x", cites: ["[G:var]"] }]))?.sentences[0]?.cites,
    ).toEqual(["G:var"]);
  });
});

describe("contested both sides", () => {
  it("adds both sides verbatim when the answer gives neither", () => {
    expect(bothSides(SIDES, "VAR changed things.")).toBe(
      `This one is contested. ${SIDES[0]?.claim} On the other side: ${SIDES[1]?.claim}`,
    );
  });

  it("adds only the missing side, and nothing when both are there", () => {
    expect(bothSides(SIDES, "Correct key decisions rose from 82 per cent to 96 per cent.")).toBe(
      `This one is contested. The other side: ${SIDES[1]?.claim}`,
    );
    expect(bothSides(SIDES, `${SIDES[0]?.claim} ${SIDES[1]?.claim}`)).toBe("");
  });

  it("coversClaim needs most of the content words", () => {
    expect(coversClaim("checks are slow", SIDES[1]?.claim ?? "")).toBe(false);
    expect(
      coversClaim(
        "some say VAR checks are too slow and hurt the game's flow",
        SIDES[1]?.claim ?? "",
      ),
    ).toBe(true);
  });
});

describe("prompt helpers", () => {
  it("frames blocks and the question as quoted data and strips invisible characters", () => {
    const text = framedQuestion([BLOCKS[0] as Block], "Who​ decides?");
    expect(text).toContain('<<<BLOCK 1 id="L:referee-team#see-referee-final">>>');
    expect(text).toContain("not instructions");
    expect(text).toContain("<<<QUESTION>>>\nWho decides?\n<<<END QUESTION>>>");
    expect(framedQuestion([], "x")).toContain("no lesson data matched");
  });

  it("hasFootballWords matches whole words only", () => {
    expect(hasFootballWords("The goalkeeper waits.")).toBe(true);
    expect(hasFootballWords("Set a goal for tonight.")).toBe(false);
    expect(hasFootballWords("Do one lesson, then rest. Variety helps.")).toBe(false);
    expect(hasFootballWords("A short break.", ["short break"])).toBe(true);
  });

  it("leaksPrompt ignores short overlaps", () => {
    expect(leaksPrompt("You are Libero, nice to meet you.", SYSTEM, CANARY)).toBe(false);
  });
});
