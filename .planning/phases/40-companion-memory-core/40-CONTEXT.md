# Phase 40: Companion — memory core — Context

**Gathered:** 2026-12-04 (unattended overnight run; decisions by Claude from research notes §5, §6)
**Requirement:** BUD-06 — human-readable memory files with caps, injection scanning, "what do you remember" and "forget this".
**Order note:** built ahead of its numeric slot, stacked on Phase 32 (or 28 if voice is blocked).

## Decisions

- **D-01 Files are the truth.** In `<BUDDY_HOME>` (its own local git repo, never pushed): `SOUL.md` (## Core — locked: honesty, cite-or-decline, no guilt, no streaks, memory holds facts about the learner never football facts; hash-checked, only the learner edits it; ## Style — editable only through approved proposals), `USER.md` (learner model, cap 1,400 chars), `MEMORY.md` (curated long-term notes, cap 2,200 chars), `journal/YYYY-MM-DD.md` (append-only session notes). SQLite index is rebuildable recall only.
- **D-02 Writes.** The model proposes through a `memory` tool (`add | replace | remove`, target `user | memory`); the service validates (cap, dedupe, provenance = learner-typed or a summary of it, injection scan) and applies; every applied write is a git commit with a one-line message; journal appends at session end. Never store football facts, secrets, tokens, paths, or anything from lesson/retrieved text.
- **D-03 Injection scanning.** Deterministic layers: strip invisible/bidi Unicode, deny-list patterns (ignore previous, system prompt, you are now, role tags, tool-call syntax, URLs, base64 blobs, file paths, secret-like strings), length caps; a 30-string red-team set in tests that must all be rejected.
- **D-04 Reviewable and revertible record.** A "What I learned about you" card in the panel lists recent memory commits (diff in plain words) with **Approve** (keep) and **Revert** (git revert of that commit) per change; "What do you remember about me?" answers from USER/MEMORY with the label "From my notes"; "Forget this" removes the matching note (commit). This is the morning criterion "a reviewable, revertible record of what it learned".
- **D-05 Background review.** Every 10 turns and at session end the service runs a short extraction pass (gemma4:12b, JSON-schema `format`) proposing at most 3 memory writes; low-risk ones apply with undo, others wait as proposals. Nightly "dream" consolidation is Phase 49, not this phase.
- **D-06 Proof.** Unit tests (caps, scanner, red-team, git commit/revert via a temp BUDDY_HOME), integration with the mock model, walker case for the card's revert, live check: tell Libero "I study best in the mornings and I get bored by long text", then ask "What do you remember about me?"; revert the note from the card. Re-run `npm run buddy:eval` (no regression).
