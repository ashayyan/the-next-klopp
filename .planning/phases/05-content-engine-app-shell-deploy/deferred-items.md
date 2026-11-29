# Phase 5 deferred items

## Primary button hover fails WCAG AA contrast in the light theme (found in 05-04) — RESOLVED 2026-11-29 (a452023)

- **Where:** `src/ui/Button.tsx`, primary variant, `hov:opacity-90`.
- **Evidence:** axe `color-contrast` on the lesson "Continue" button while the pointer rests on it, light theme: foreground `#ebf4f1` on background `#218268`, ratio 4.2 (needs 4.5). At rest the colours are `#FFFFFF` on `#0A7558`, which pass.
- **Why deferred:** the Phase 4 design system owns the button look, and the hover state has Linux visual baselines that a change would invalidate. The walker parks the pointer in the corner before axe so it checks screen state, not the hover look.
- **Suggested fix:** a hover treatment that does not blend the accent with the page (a darker accent token for `hov:`), then regenerate the button baselines with the update-snapshots workflow.

> Resolved 2026-11-29 in a452023 (Phase 5 UI review fix 3): new `--accent-strong` token (light `#075E47`, dark `#9BE0C7`) and `hov:bg-accent-strong` on the primary button. Hover text contrast 7.8:1 light, 12.1:1 dark; the palette gate checks it. The `button` and `colour` gallery baselines still need the update-snapshots workflow in CI.

## Walker: 3 tests fail on this machine before and after 05-18 (found in 05-18) — RESOLVED 2026-11-29 (3957b17)

- **Where:** `tests/walker/walker.spec.ts:157` (deep link and history replace) for fx-a-goal-in-ten-actions and fx-pitch-tools; `tests/walker/walker.spec.ts:140` (pointer pass) for fx-pitch-tools.
- **Evidence:** the deep-link test expects focus on `step-heading-<step>` and gets `button`; the pointer pass finds 0 primary buttons after the touch-the-striker answer. 16 of 19 pass. The same 3 fail with the 05-18 verification.json moved out of the tree, so the record is not the cause.
- **Why deferred:** outside 05-18 scope (the verifier must not edit app code or lessons).
- **Suggested fix:** check focus handling after a deep-link replace and the primary-button rule after a correct pointer answer; run the walker in CI to see if it is Windows-only.

> Resolved 2026-11-29 in 3957b17: two app timing races, not test bugs. Step change now commits with `flushSync` in `LessonFrame.goTo`; interaction done reports use `useLayoutEffect` so `data-done` and the step CTA land in one commit. Walker 19/19, 5x repeat 20/20.
