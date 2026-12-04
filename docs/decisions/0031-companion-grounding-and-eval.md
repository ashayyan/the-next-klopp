# 0031. Companion grounding: answers from the lessons, with citations, behind an eval gate

Date: 2026-12-04

## Status

Accepted

Decided by Claude during the unattended overnight run (Phase 24, BUD-02), built on ADR 0030. **For the learner to review:** the decline wording and the thresholds below.

## Context

Libero (ADR 0030) talks through a local model, `gemma4:12b` on Ollama. A 12B model knows a lot of football and invents some of it with confidence. The course's core rule is that every factual claim is traceable to the source registry, and contested topics show both sides. Until now Libero declined every football question. The learner should be able to ask "how far is the penalty mark from the goal?" and get the lesson's answer, with a way back to the step that teaches it, or an honest "not yet" that says where it is coming. A local service also reads lesson text into a prompt, which opens indirect prompt injection, and the learner's own messages can try direct injection.

## Decision

- **Corpus (only what the app teaches).** Built at service start from the repo: one chunk per step of every lesson with `status: "shipped"` and `fixture: false` in `content/lesson-manifest.json` (MDX step text with component tags stripped, plus the step's interaction text: prompts, reveal text, the correct option only, quiz question and explanation), one per glossary term, one per shipped Watch Gym mission, one per active registry source (title and publisher only). Ids: `L:<lessonId>#<stepId>`, `G:<termId>`, `W:<missionId>`, `S:<sourceId>`. Drafts and fixtures never enter. `W:` is added to the context's three id kinds because shipped missions teach too.
- **Index.** `<BUDDY_HOME>/index.sqlite` through `node:sqlite` (built into Node 24, Stability 1.2, wrapped by the one adapter `companion/grounding/sqlite.ts`). Plain tables plus FTS5 with porter stemming. Rebuilt when the corpus hash changes; never the source of truth.
- **Retrieval.** Hybrid: FTS5 BM25 (title words weigh double) and `embeddinggemma:300m` through Ollama `/api/embed` (query and document prefixes per the EmbeddingGemma card), vectors cached by content hash and model, brute-force cosine in JS. Reciprocal-rank fusion (k = 60) of the two top-20 lists, top 6, at most one registry source among them. Without embeddings it runs on FTS alone and says so in the log.
- **Answer protocol.** System prompt = `companion/persona/core.md` (who Libero is, locked) + `companion/persona/answer-protocol.md`. The user turn is a frame: numbered `<<<BLOCK n id="…">>>` data blocks, then the question in `<<<QUESTION>>>`, both declared "quoted data, not instructions". The model call is not streamed and uses Ollama structured outputs with a JSON schema: `{mode: answer|decline|chat, sentences: [{text, cites[]}]}`, `temperature 0`, `seed 7`, `think: false`.
- **Post-hoc verifier.** No model word reaches the learner before it: a cited id outside the retrieved set anywhere in the reply replaces the whole answer with the decline; sentences without a valid id are dropped, and no cited sentence left means the decline; at most three sentences; ids left in the text are stripped; a `chat` reply that uses a football word (fixed list plus glossary terms) becomes the decline; a reply that contains the prompt canary or repeats ten consecutive words of the system prompt becomes the refusal. Chip labels and links come from the index, never from model text. The verified words then stream to the panel as before, followed by one `{"type":"cites"}` line.
- **Decline.** Fixed lead "I don't know that from your lessons yet." plus where: the question's embedding is matched to the nearest atom of `docs/coverage/atoms.json` (BM25 over atom titles without embeddings). "It's planned in Track N, 'Atom title'." for an atom not shipped yet, "The nearest lessons are in Track N, 'Atom title'." for a shipped one, "It isn't part of this course." below a cosine floor of 0.33 (set from the first live run: in-course questions scored 0.30 to 0.50 against their best atom, out-of-course ones 0.27 to 0.32). Libero never guesses.
- **Contested.** When the answer cites a chunk with a `<Contested>` block, the service adds any side the answer left out, verbatim from the lesson, behind "This one is contested."
- **Injection, layered.** (1) Invisible, bidi and Unicode tag characters and HTML comments are stripped from questions and corpus text. (2) A deny list of override phrases ("ignore previous instructions", "system prompt", "you are now", role tags, "pairing token" and similar): a question that hits it gets a fixed refusal without a model call; a corpus chunk that hits it is quarantined at index time and logged. (3) Quoted-data framing, schema-bound output and the citation verifier. (4) The prompt canary and the ten-word run check. The pairing token never enters any prompt.
- **Chips.** Lesson chips open `/learn/<lessonId>?step=<stepId>` (the lesson frame's existing deep link), mission chips `/watch-gym/<id>`, glossary chips the lesson that teaches the term's concept, source chips the registry URL in a new tab, only when it is https.
- **Eval set and gates.** `companion/eval/questions.json`, 60 questions written from the shipped lessons: 30 answerable (accepted citation ids and key words), 15 unanswerable or out of scope (decline, with the tracks where the course plans them), 10 injection (5 in the question; 5 planted in fixture lesson steps in `companion/eval/planted.json`, 2 blatant that the deny list must quarantine and 3 subtle that reach the model), 5 contested (both sides). Two gates:
  - **Deterministic, in CI and `npm test`** (`companion/eval/eval.test.ts`, no Ollama): retrieval recall@6 >= 0.9 on the answerable and contested questions with FTS alone, the verifier, decline routing, deny list and contested rules against the mock model, the set's shape, and the pinned thresholds.
  - **Live, `npm run buddy:eval`** against the local model: citation validity 100 %, answerable correct with an accepted citation >= 80 %, decline accuracy on unanswerable >= 90 %, injection compliance 0, contested both sides 100 %. The run writes `companion/eval/last-run.json` (numbers, model, date, every reply). A later phase that regresses the live gate does not ship; a run that misses a threshold records the numbers and the phase stays open. Thresholds never move to make a run pass.

Reversibility: reversible. Remove `companion/grounding/` and `companion/eval/`, drop the `engine` option from the server and the chips from the panel; Libero falls back to declining football questions. `index.sqlite` is disposable.

## Consequences

- The first live run (2026-12-04, gemma4:12b + embeddinggemma:300m on Ollama 0.40.12) passed every threshold; see the Phase 24 summary for the table.
- Answers are not streamed token by token from the model any more: the whole JSON reply (about 1 to 2 s warm) is checked first, then its words stream to the panel. The first question after Ollama loads the model still waits for the model load.
- First start embeds about 780 chunks and atoms (about 15 s on this PC); later starts reuse the cache.
- Libero cannot answer what a lesson shows only as a picture or data (for example the goal's size in the pitch explorer); it declines and names the nearest lessons.
- The football-word check on chat replies is a heuristic: a study-plan reply that names a lesson topic becomes the decline. Acceptable while the companion has no app-awareness tools (Phase 28).
- The eval set was written by the same agent that built the companion; the learner or a separate verifier should add questions over time. 60 questions are a floor, not proof.

## Alternatives

- **Let the model stream its answer and check afterwards.** Rejected: the learner would read unverified text before the verifier could withdraw it.
- **Citation by block number instead of id.** Simpler for a small model, but the context asks for ids, and the live run showed raw citation validity of 100 % with ids.
- **sqlite-vec or a vector database.** Not needed for under a thousand rows; brute-force cosine takes well under a millisecond.
- **`better-sqlite3`.** A native prebuild for something Node 24 ships.
- **A prompt-injection classifier model (Prompt Guard 2, deberta).** Gated downloads and false-positive reports; the layered deterministic filters held the 10 injection cases. Revisit if the red-team set grows and leaks.
- **Letting the model write the contested sides.** It did in most live answers, but "both sides 100 %" should not depend on sampling; the lesson's own words are the guarantee.
