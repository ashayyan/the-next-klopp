# Phase 28: Companion — app-awareness tools — Context

**Gathered:** 2026-12-04 (unattended overnight run; decisions by Claude from research)
**Requirement:** BUD-03 — read-only app-awareness tools: progress snapshot, due cards, open lesson.
**Order note:** built ahead of its numeric slot, stacked on Phases 17 and 24.

## Decisions

- **D-01 Who holds the data.** Progress lives in the browser's IndexedDB (Dexie) per origin; the service cannot read it. The page runs the tools: the model asks for a tool, the service relays the call to the panel over the existing chat stream (an NDJSON `tool_call` event), the panel runs it against Dexie and posts the result back (`POST /chat/tool-result`, same token and origin checks), and the service continues the model turn. The service never stores the snapshot beyond the turn (memory comes in Phase 40).
- **D-02 Tools (zod-validated, schema sent to Ollama `tools`).** Read-only: `get_progress` (lessons done/started per track and chapter, last studied, the current lesson and step), `get_due_cards` (count due today and the top 5 card topics; never an "overdue" count — no guilt), `get_quiz_results` (last 10 attempts: lesson, item, right/wrong), `get_confusion_notes` (the learner's own "I'm confused here" notes, newest 10). Acting, each needs **one tap to confirm** in the panel before it runs: `open_lesson(id, stepId?)` (navigate), `start_review` (open /review), `log_confusion(lessonId, stepId?, text)` (write a note). Unknown ids are refused by the page, not the model.
- **D-03 Origin labelling.** Every snapshot says which origin it came from (localhost vs Vercel: separate databases).
- **D-04 Answers about progress.** Facts about the learner come only from tool results and are labelled as such ("From your progress: …"); football facts still need citations (Phase 24 rules unchanged; the eval gate must not regress).
- **D-05 Tests.** Unit tests for tool schemas and the relay; mock-model integration where the mock emits a tool call; walker case for the confirm tap; live check: "What did I study last?" and "Open the referee lesson" against gemma4:12b with a seeded profile. Re-run `npm run buddy:eval` (no regression).
