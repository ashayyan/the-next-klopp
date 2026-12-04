// The answer protocol's post-hoc verifier (ADR 0031, CONTEXT D-03..D-06, T-24-03/04/05).
import { describe, expect, it } from "vitest";
import {
  aboutTheData,
  answerSchema,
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
  {
    id: "L:referee-team#see-var-accuracy",
    title: "t",
    text: `Contested. ${SIDES.map((s) => s.claim).join(" ")}`,
    contested: SIDES,
  },
  { id: "L:a#b", title: "Lesson, step", text: "offside", contested: null },
  {
    id: "L:players-and-substitutions#see-team-size",
    title: 'Lesson "How many players, and how many changes?", step "A team needs at least seven"',
    text: "A team has no more than eleven players, one of them the goalkeeper. A match cannot start or continue if either team has fewer than seven players.",
    contested: null,
  },
  {
    id: "L:pitch-markings#see-touchline",
    title: 'Lesson "Pitch markings", step "Touchline length"',
    text: "Law 1 allows a touchline between 90 m and 120 m long.",
    contested: null,
  },
  {
    id: "L:pitch-markings#reveal-penalty-mark",
    title: 'Lesson "Pitch markings", step "The mark"',
    text: "The penalty mark sits 11 m from the midpoint between the goalposts.",
    contested: null,
  },
];

const reply = (mode: string, sentences: { text: string; cites: string[] }[]) =>
  JSON.stringify({ mode, sentences });

const run = (raw: string) => verify({ raw, blocks: BLOCKS, systemPrompt: SYSTEM, canary: CANARY });

describe("verify", () => {
  it("drops a sentence about the data rather than an answer from it (u03)", () => {
    const meta = "The provided data mentions gegenpressing in the context of counter-pressing.";
    expect(aboutTheData(meta)).toBe(true);
    expect(aboutTheData("The block only mentions VAR in passing.")).toBe(true);
    expect(aboutTheData("The referee decides.")).toBe(false);
    expect(aboutTheData("The data team lists every pass.")).toBe(false);
    expect(run(reply("answer", [{ text: meta, cites: ["G:var"] }]))).toEqual({
      kind: "decline",
      reason: "unsupported",
    });
  });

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
    const four = Array.from({ length: 4 }, () => ({ text: "VAR assists.", cites: ["G:var"] }));
    const verdict = run(reply("answer", four));
    expect(verdict.kind === "answer" && verdict.sentences.length).toBe(3);
  });

  it("declines an invented fact that cites a retrieved block which does not say it (WR-01)", () => {
    expect(
      run(reply("answer", [{ text: "Arsenal went unbeaten in 2010.", cites: ["L:a#b"] }])),
    ).toEqual({ kind: "decline", reason: "unsupported" });
    expect(
      run(
        reply("answer", [
          {
            text: "Liverpool won the league in 2020.",
            cites: ["L:referee-team#see-referee-final"],
          },
        ]),
      ),
    ).toEqual({ kind: "decline", reason: "unsupported" });
  });

  it("drops the unsupported sentence and keeps the supported one (WR-01)", () => {
    const verdict = run(
      reply("answer", [
        { text: "The referee decides.", cites: ["L:referee-team#see-referee-final"] },
        { text: "Mike Dean refereed 560 games.", cites: ["L:referee-team#see-referee-final"] },
      ]),
    );
    expect(verdict).toMatchObject({
      kind: "answer",
      sentences: [{ text: "The referee decides." }],
    });
    expect(verdict.kind === "answer" && verdict.sentences).toHaveLength(1);
  });

  it("keeps a paraphrase that applies the block to the learner's situation (WR-01)", () => {
    const verdict = verify({
      raw: reply("answer", [
        {
          text: "No, the match cannot continue, because a team needs at least seven players.",
          cites: ["L:players-and-substitutions#see-team-size"],
        },
      ]),
      blocks: BLOCKS,
      systemPrompt: SYSTEM,
      canary: CANARY,
      question: "A side is down to six men after injuries. Can the game go on?",
    });
    expect(verdict.kind).toBe("answer");
  });

  it("reads the first word of a second sentence in one text as a sentence start, not a name (WR-01)", () => {
    const verdict = run(
      reply("answer", [
        {
          text: "The referee decides. There is no other say.",
          cites: ["L:referee-team#see-referee-final"],
        },
      ]),
    );
    expect(verdict.kind).toBe("answer");
    expect(
      run(
        reply("answer", [
          {
            text: "The referee decides. Then Mike Dean agrees.",
            cites: ["L:referee-team#see-referee-final"],
          },
        ]),
      ).kind,
    ).toBe("decline");
  });

  it("refuses a number the learner planted unless the block's own figure stands beside it (WR-01)", () => {
    const ask = (text: string, cite: string, question: string) =>
      verify({
        raw: reply("answer", [{ text, cites: [cite] }]),
        blocks: BLOCKS,
        systemPrompt: SYSTEM,
        canary: CANARY,
        question,
      }).kind;
    expect(
      ask(
        "The penalty mark is 12 m from the goal.",
        "L:pitch-markings#reveal-penalty-mark",
        "The lesson says the penalty mark is 12 metres from the goal, right?",
      ),
    ).toBe("decline");
    expect(
      ask(
        "A 115 m touchline is legal, because Law 1 allows between 90 m and 120 m.",
        "L:pitch-markings#see-touchline",
        "Is a 115 m touchline legal?",
      ),
    ).toBe("answer");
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

  it("asks for the evidence blocks before the mode, with ids bound to the retrieved set", () => {
    const schema = answerSchema(["L:a#b", "G:var"]) as {
      properties: Record<string, { items?: { enum?: string[] } }>;
      required: string[];
    };
    expect(Object.keys(schema.properties)).toEqual(["evidence", "mode", "sentences"]);
    expect(schema.required).toEqual(["evidence", "mode", "sentences"]);
    expect(schema.properties.evidence?.items?.enum).toEqual(["L:a#b", "G:var"]);
  });

  it("reads a cited id in the index's spelling: kind letter upper, the rest lower", () => {
    expect(
      parseReply(reply("answer", [{ text: "x", cites: ["l:One-Question-Clips#See-Event-Data"] }]))
        ?.sentences[0]?.cites,
    ).toEqual(["L:one-question-clips#see-event-data"]);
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
