# Overnight log — 2026-12-04

> The morning report goes at the top when the run ends. Everything below is kept current during the run.

## Morning report

_In progress._

## Waiting for the learner

| # | What | Why it waits | Your one action |
|---|------|--------------|-----------------|
| 1 | Phase 8 learner data run (08-30) | Agents never run Python (D-28) | `npm run pipeline:test` then `npm run data`, paste the last five lines of each |
| 2 | Pick or confirm the design direction | You have the final say (brief) | Open `/dev/directions` on `npm run dev`, or read the screenshots section below |
| 3 | Review the beyond-brief tracks T29–T46 | Included by default (ADR 0029) | Strike any track you do not want in `docs/decisions/0029-beyond-brief-tracks.md`; it leaves via a waiver |

## Decisions (one line each)

| Decision | ADR | Phase | Commit |
|----------|-----|-------|--------|
| Coverage ledger (1,502 rows), 438 atoms, Phases 9–458, two-level coverage gate (push in pre-push, ship in CI) | [0027](decisions/0027-coverage-ledger-and-gate.md) | 9 | 4a281a8 |
| Prediction "streaks" = in-session run counter, never stored | [0028](decisions/0028-prediction-runs-never-stored.md) | 9 | 4a281a8 |
| Beyond-brief tracks T29–T46 (130 atoms) in by default | [0029](decisions/0029-beyond-brief-tracks.md) | 9 | 4a281a8 |
| Concept map grows per atom at research time, not in bulk (no invented sources) | [0027](decisions/0027-coverage-ledger-and-gate.md) | 9 | 4a281a8 |
| "Ink work" = the repo's Inkworks method; `navedux/skills` linework not adopted | 0032 | 10 | — |
| Design direction **Section** (blue-tinted blueprint ground, chalk line art in section and isometric, orange = the live thing). Scores: Section 45 / 41, Blueprint 44 / 33, Dither 41 / 35 (builder / independent reviewer) | 0032 | 10 | 5ec737d, bf10b47 |
| Palette fixes vs the proposal: page #101318, panel #20252E, control border #8591A4, muted #ADA89E, success #5BD7C0 (colour-blind pairs), band-safe team blue #4696F9; Team B is a chalk ring, the ball the only orange on the pitch | 0032 | 10 | — |
| Fonts: Geist Pixel (OFL) for wordmark and big numerals; Mona Sans body 17–18 px; Geist Mono labels | 0032 | 10 | — |
| Phase 8 merged (PR #9) after review fixes (6 warnings fixed), security SECURED; first release tag **v0.8.0** | — | 8 | bf1eac9 |
| Stable URL to bookmark: production `https://the-next-klopp.vercel.app` updates on every merged phase | — | 14 | — |
| Companion name "Libero", local Node service on 127.0.0.1:47600 with pairing token | 0030 (Phase 17) | 17 | — |

## Run notes

- Work happened in git worktrees under `.claude/worktrees/`. The Phase 8 branch tip is on GitHub (`gsd/phase-08-track-1-watch-gym-level-1`); the main checkout's local Phase 8 branch is behind it — run `git pull` there before working in it.
- The draft "Full-Course Coverage Map" and "Definition of A→Z Done" edits left uncommitted in the main checkout's `.planning/PROJECT.md` and `.planning/ROADMAP.md` were not used; Phase 9's ledger and generated roadmap replace them.
- Order: 8 → 9 → 10 → … as the handover asked; companion Phase 17 was started early (in parallel) so a working companion exists in the morning.
- Local `biome check` does nothing inside `.claude/worktrees/...` paths because `biome.json` ignores `.claude`; CI lints the tree. Changed files were linted from a clean copy.
- Ollama was already installed; it auto-started when checked and downloaded its own update installer (not run). Models pulled: `gemma4:12b` (8.0 GB), `embeddinggemma:300m` (621 MB).
- `cryptowl.io` (one of the nine references) serves a CAPTCHA; it was not bypassed.
