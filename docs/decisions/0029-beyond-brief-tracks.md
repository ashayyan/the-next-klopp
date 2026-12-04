# 0029. Beyond-the-brief tracks T29–T46 are in the course by default

Date: 2026-12-04

## Status

Accepted

Decided by Claude during the unattended overnight run (Phase 9). **For the learner to review:** remove any track by striking its line below; its `BB-` ledger rows then leave through a waiver (COV-01).

## Context

A real path to sporting director needs topics the brief never names (goalkeeping, football law, registration, financial regimes, Saudi context, the women's game and more). The learner asked for football "from A to Z", so the handover asked for them to be included by default and listed in one record so they can be removed.

## Decision

Eighteen tracks join the course as `BB-` ledger rows (`origin: "beyond-brief"` in `docs/coverage/brief-items.json`), each slotted in study order after the brief track it builds on. A research agent proposed 184 atoms; overlaps with brief tracks were dropped or narrowed (28 dropped: for example strength and conditioning stays in Track 12, transfer windows stay in Track 23), leaving 130.

| Track | Title | Chapters | Atoms | Studied after |
|---|---|---|---|---|
| T29 | Goalkeeping and Individual Technique | 5 | 10 | T03 |
| T30 | Principles of Play and Game-State Management | 5 | 8 | T05 |
| T31 | Medical Department, Ramadan and Heat | 5 | 9 | T12 |
| T32 | Officiating, VAR and Match Integrity | 5 | 9 | T13 |
| T33 | Football Law and Governance of the Game | 5 | 9 | T27 |
| T34 | Registration Mechanics | 4 | 4 | T23 |
| T35 | Financial Regimes Compared | 6 | 7 | T24 |
| T36 | Competition Structure and the Calendar | 5 | 9 | T09 |
| T37 | The Women's Game | 5 | 10 | T09 |
| T38 | Saudi Football in Depth | 5 | 9 | T27 |
| T39 | Other Markets and Ownership Models | 5 | 6 | T26 |
| T40 | The Analytics Vendor Landscape | 4 | 5 | T19 |
| T41 | Recruitment Due Diligence and Negotiation | 2 | 2 | T22 |
| T42 | Communications and Media | 4 | 5 | T26 |
| T43 | Supporter Governance and the Regulator | 4 | 5 | T27 |
| T44 | Infrastructure: Stadiums and Training Grounds | 5 | 7 | T26 |
| T45 | Qualifications and Career Planning | 4 | 6 | T25 |
| T46 | Premier League History | 5 | 10 | T09 |

Reversibility: reversible. Each track leaves through a waiver ADR the learner approves (COV-01); its phases are then dropped by the generator.

## Consequences

- About 130 more phases. Every source the research agent named is marked "(unverified)" unless confirmed; each atom's own research step verifies its sources and licences before any lesson is written.
- Facts that move quickly (Premier League squad-cost rules from 2026/27, UEFA squad-cost ratio, FIFA RSTP changes from 1 January 2027, Saudi foreign-player limits, Independent Football Regulator dates) are re-checked with a dated read at build time.

## Alternatives

- **Leave them out until asked**: the learner explicitly asked for everything A to Z.
- **Fold them into brief tracks**: would hide them from review and make removal hard.

Sources: research proposal and notes from the overnight run (kept outside the repo), handover prompt 2026-12-04 "Beyond the brief".
