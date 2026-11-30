# Setup record

Verified toolchain for The Next Klopp. Everything here was measured on 2026-11-27 on the learner's machine. Plans 02 and 07 installed the tools; this file records what is installed, how it was checked and how to restore it.

## Machine

| Item | Value |
|------|-------|
| OS | Windows 11 Pro 10.0.26200 |
| Project path | `E:\To become new klop` (contains spaces on purpose, see [ADR 0006](decisions/0006-path-with-spaces.md)) |
| Node | 24.21.0 |
| npm | 11.19.0 |
| git | 2.53.0.windows.2 (`core.autocrlf` = true, `core.longpaths` = true) |
| gh | 2.102.0 |
| uv | 0.12.5 (CLAUDE.md names 0.13.10; see Known issues) |
| Python | system 3.12.10; pipeline venv 3.12.14 (uv picks it from `pipeline/.python-version`) |
| Claude Code | 2.1.332 |

## Tools

| Tool | Version | Source | Install / restore | Verification | Notes |
|------|---------|--------|-------------------|--------------|-------|
| GSD Core | 1.23.0 | `@opengsd/gsd-core`, installed globally | Already installed, not reinstalled | `gsd-tools.cjs runtime-identity --raw` returned package `@opengsd/gsd-core`, version 1.23.0 | Model routing config in `.planning/config.json` |
| agentmemory | 0.9.33 | rohitg00/agentmemory (npm `@agentmemory/agentmemory`, `@agentmemory/mcp`) | Server runs on localhost:3111, viewer 3113; MCP wiring in the agentmemory section | `GET /agentmemory/livez` returns status ok; `node scripts/verify-setup.ts memory` does a live search round trip | System of record for learner profile and rules |
| K-Dense Scientific Agent Skills | 2.72.0 at c21d13b3cc28 | K-Dense-AI/scientific-agent-skills | `npx -y skills@1.9.1 experimental_install -a claude-code` (see Fresh clone) | 14 skills installed, pinned in `skills-lock.json`, checked by `node scripts/verify-setup.ts skills` | Skills: statistical-analysis, scikit-learn, statsmodels, matplotlib, scientific-visualization, literature-review, scientific-writing, peer-review, shap, experimental-design, exploratory-data-analysis, scientific-critical-thinking, citation-management, hypothesis-generation. Optional full catalog: `npx -y skills@1.9.1 add K-Dense-AI/scientific-agent-skills -a claude-code --copy -y` (177 skills, larger skill listing) |
| offer-k-dense-web | n/a | not present in upstream v2.72.0 | Never installed | Status: disabled. Absent from `gh api repos/K-Dense-AI/scientific-agent-skills/contents/skills`; `node scripts/verify-setup.ts skills` fails if it appears in `.claude/skills/` or the lock | Promotional skill. `autoskill`, `parallel-web`, `exa-search`, `get-available-resources` are upstream and deliberately not installed either (same forbidden list) |
| design-taste-frontend | 2.5.1 at 952435f63ace | Leonxlnx/taste-skill (taste-skill v2) | Project-local copy under `.claude/skills/` via `skills ... --copy` | Real folder (not a symlink), listed by `skill-manifest`, injected by GSD `agent_skills` without a path-check warning | A `Stop` hook gates builds only while `.taste-skill/build.json` exists; `.taste-skill/` is git-ignored. Needs Chrome or Edge, both installed |
| frontend-design | 1.1.1 | Anthropic, global skill at `~/.claude/skills/frontend-design` plus plugin `frontend-design@claude-plugins-official` | Already installed | SKILL.md present; resolves as `global:frontend-design` in `agent_skills` | Nothing to restore per project |
| web-design-guidelines | 1.1.0 at 5a37a6329fba | vercel-labs/agent-skills | Project-local copy via `skills ... --copy` (one skill from the repo) | Locked in `skills-lock.json`; rules bundled locally, SKILL.md says not to fetch from the network | |
| ui-ux-pro-max | 11ca2b3bdd55 | nextlevelbuilder/ui-ux-pro-max-skill | Project-local copy via `skills ... --copy` | Locked in `skills-lock.json`; scripts grep found only Google Fonts URLs and a schema URL string | Needs Python 3 for its search script (stdlib only). SKILL.md states no version, so the commit is the version |
| dataviz | built-in | Built-in session skill | None; invoke through the Skill tool | Present in the session skill list; not on disk | Executor prompts must name it explicitly |

## README vs brief

Where a tool's README disagreed with the brief, the README won. Differences:

- K-Dense has no plugin-marketplace route in its README. The README's `npx skills add` path is used. The brief said "plugin marketplace preferred"; that option does not exist.
- `offer-k-dense-web` no longer exists upstream (v2.72.0), so nothing needed disabling. It stays in the forbidden list as a guard.
- K-Dense `docx`, `pdf`, `pptx`, `xlsx` are no longer bundled (README note).
- Both K-Dense README routes install all 177 skills. We install a curated 14 to keep the skill listing short.
- taste-skill README also offers `/plugin install` and a symlink `install.sh`. Not used: it was installed with `--copy` so GSD's symlink-escape path check accepts it.
- vercel-labs/agent-skills README installs the whole repo; `--skill web-design-guidelines` takes one skill.
- ui-ux-pro-max README also offers `/plugin install`, `gh skill install` and an npm `uipro` CLI. Not used, same reason.
- The agentmemory README names tools `memory_save`, `memory_recall`, `memory_smart_search`. Earlier prompts listed `memory_store`, `memory_search`; those names are not in the agentmemory sources.
- The agentmemory README installs 12 capture hooks with `connect claude-code --with-hooks`. Not used (see agentmemory section).

## Fresh clone

Run from the repo root on a new machine:

```bash
npm ci
npx -y skills@1.9.1 experimental_install -a claude-code
# the install stages a duplicate .agents/skills/ folder: delete it
uv sync --project pipeline
node scripts/verify-setup.ts all
```

Third-party skills are git-ignored copies restored from `skills-lock.json`; they are never committed.

## Model routing

Brief section 5, paraphrased. Which model for which job:

| Model | Use it for |
|-------|------------|
| Fable 5.2 (`claude-fable-5-2`), medium effort | Rare escalation, high-level research only. Never a default. Run by hand through the protocol in [docs/FABLE_LOG.md](FABLE_LOG.md); at most 3 Fable tasks per milestone unless the learner approves more |
| Opus 5.5 (`claude-opus-5-5`) | Architecture, curriculum spine and dependency graph, DESIGN.md, complex interactive components, final fact verification of hard topics, cross-track reviews, resolving source conflicts |
| Sonnet 5.5 (`claude-sonnet-5-5`) | Research sub-agents, writing lessons, most components and pages, Python pipelines, tests, first-pass fact checks, screenshot design reviews |
| Haiku 5.5 (`claude-haiku-5-5`) | Link checking, source tagging, glossary entries, quiz and flashcard variants, metadata, formatting, single-source summaries, housekeeping |

GSD mapping, set in `.planning/config.json`:

- `model_profile` stays `balanced`.
- `model_overrides` route `gsd-research-synthesizer`, `gsd-ui-researcher` and `gsd-roadmapper` to `opus`.
- Nothing routes to Fable. `node scripts/verify-setup.ts routing` checks that.

Resolved tiers (`resolve-model <agent> --pick tier`):

| Agent | Tier |
|-------|------|
| gsd-planner | opus |
| gsd-research-synthesizer | opus |
| gsd-ui-researcher | opus |
| gsd-roadmapper | opus |
| gsd-executor | sonnet |
| gsd-phase-researcher | sonnet |
| gsd-verifier | sonnet |
| gsd-codebase-mapper | haiku |

`resolve_model_ids: "omit"` makes GSD pass the tier aliases; Claude Code maps them to Opus 5.5, Sonnet 5.5 and Haiku 5.5. That mapping is assumed; confirm it with `/model` at the end-of-phase check.

The brief's non-GSD roles (Haiku link checker and tagger, Sonnet lesson writers, Opus fact verifier) are not GSD agents. Each future sub-agent sets `model:` in its own `.claude/agents/*.md` frontmatter.

## Package legitimacy

Ten npm packages were flagged SUS by the legitimacy audit for one reason only: `too-new` (the latest version was published within days; the packages are years old with official repos and 28M+ downloads a week). They are `vite`, `@vitejs/plugin-react`, `react-router`, `@biomejs/biome`, `vitest`, `tailwindcss`, `@tailwindcss/vite`, `lint-staged`, `@types/react` and `@types/node`. No package was flagged as slop.

Mitigations in place:

- Exact pins in `package.json` (no `^` or `~`) and a committed `package-lock.json`.
- `npm audit signatures`: 81 packages audited, 81 verified registry signatures, 45 verified attestations. `npm install` reported 0 vulnerabilities.
- `allowScripts`: none written. `npm install-scripts ls` reported no packages with unreviewed install scripts.
- CI runs `npm ci`, `npm audit signatures` and `npm audit --omit=dev --audit-level=high` on every PR.

Confirmation by the learner is batched into the end-of-phase human check, not asked per package.

Phase 5 packages: `@mdx-js/react` 3.1.1 and `@dnd-kit/react` 0.5.3 (runtime), `@mdx-js/rollup` 3.1.1, `@mdx-js/mdx` 3.1.1, `@types/mdx` 2.0.14, `@axe-core/playwright` 4.14.1 and `remark-frontmatter` 5.0.0 (dev). The audit flagged `@axe-core/playwright` and `@dnd-kit/react` SUS for release recency only. The learner delegated every checkpoint, so, as in Phase 4, an automated identity gate replaced the human pause. Before any install, `npm view <name>@<version> name version license repository.url scripts.preinstall scripts.install scripts.postinstall` was checked for those seven packages plus `axe-core` 4.14.1 and the five `@dnd-kit/*` dependencies (`dom`, `state`, `abstract`, `geometry`, `collision`, all 0.5.3): the version exists, the repository is the official one (mdx-js/mdx, DefinitelyTyped, dequelabs/axe-core-npm, dequelabs/axe-core, clauderic/dnd-kit, remarkjs/remark-frontmatter), the licence is MIT or MPL-2.0 and there is no install script. Verdict: all 13 ok. Installed with `--save-exact`; `npm audit signatures` then reported 244 verified registry signatures and 81 verified attestations, and `npm install-scripts ls` reported no packages with unreviewed install scripts. `remark-mdx-frontmatter` is not installed: lessons carry no frontmatter.

## agentmemory

Two separate memory systems exist on this machine. Do not confuse them.

- rohitg00 agentmemory 0.9.33: server on localhost:3111, viewer on 3113, data under `%APPDATA%\agentmemory` and `~/.agentmemory`. This is the system of record for the learner profile and project rules.
- The inline `agent-memory` plugin: a separate store at `~/.claude/plugins/data/agent-memory-inline/memory.db`, skill `agent-memory:memory-search`.

MCP-only wiring for this project (no hooks, no auto-capture):

```bash
claude mcp add agentmemory --scope local -- npx -y @agentmemory/mcp@0.9.33
```

`--with-hooks` is not used. It installs 12 hooks that capture every session, which would fill memory with noise. Only five short, hand-written entries live in memory for this project, tagged `the-next-klopp`. Raw research never goes in.

The secret in `~/.agentmemory/secret` is read into a process variable only. It is never written to a file, a commit or chat.

### Verification (2026-11-27)

- Write path: REST (`POST /agentmemory/remember`, bearer auth read in-process). The MCP tools wired by the command above only appear in a new Claude Code session, so they were not available while writing. Each entry carries `project: the-next-klopp` and a `the-next-klopp` concept tag.
- Server: `GET /agentmemory/livez` returned status ok (viewer port 3113).
- Five entries stored, all paraphrased, none a research dump:

| Entry | Size (characters) |
|-------|-------------------|
| learner profile | 1320 |
| non-negotiables | 1078 |
| communication rules | 552 |
| model routing | 966 |
| decisions D6 D10 | 640 |

- Search is keyword BM25 (keyless mode). Compact search results carry ids and titles only, so `scripts/verify/memory.ts` reads the full content from `GET /agentmemory/memories?project=the-next-klopp` and matches by id.
- Query `the-next-klopp learner profile ADHD PFSA` returned the learner profile entry first (content contains PFSA).
- Query `the-next-klopp non-negotiables` returned the non-negotiables entry first (content contains non-negotiable).
- Check run: `node scripts/verify-setup.ts memory` prints `verify memory: ok`. It also fails if any stored entry reaches 4000 characters.
- MCP wiring: `claude mcp add agentmemory --scope local -- npx -y @agentmemory/mcp@0.9.33` was run from the repo root and reported success. The entry lives in `~/.claude.json` under this project, not in the repo. `--with-hooks` was not used.
- Mirror to the inline agent-memory plugin store: not mirrored. Its tools were not exposed to this executor session. The orchestrator can copy the five entries from agentmemory if it wants them there.
- Fix during writing: a backslash in the project path was dropped by the server on the first write (path showed as `E:To become`). The two affected entries were forgotten and re-stored with `E:/To become new klop`.
- Human check for a fresh session: ask "Recall the-next-klopp learner profile and project rules from agentmemory". The profile and rules should come back from memory, not from reading the brief.

## Known issues

- `uv self update` fails: uv was not installed by the standalone installer. Upgrade with `pip install --upgrade uv` or winget instead. Installed 0.12.5 works for the stub; `uv_build` is pinned `>=0.12,<0.13`. Widen it if uv moves to 0.13.
- Skills installed mid-session may not show in the skill list until Claude Code is restarted.
- Pushing `.github/workflows/*` needs the `workflow` token scope. The learner grants it themselves with `gh auth refresh -h github.com -s workflow`. Claude never handles the login.
- `uv sync` prints a harmless hardlink warning when cache and target are on different drives. Set `UV_LINK_MODE=copy` to silence it.

## GitHub

| Item | Value |
|------|-------|
| Repo | `ashayyan/the-next-klopp`, PUBLIC since 2026-11-28 (private before; see the [ADR 0007](decisions/0007-branch-protection.md) status note) |
| Default branch | `main` |
| Phase branches | `gsd/phase-{N}-{slug}`, one per phase |
| Token scopes (`gh auth status`) | `gist`, `read:org`, `repo`, `workflow` (the `workflow` scope is present, so workflow files can be pushed) |
| Account plan | `null` in the API (`gh api user`) |

Branch protection outcome ([ADR 0007](decisions/0007-branch-protection.md)):

- `PUT /branches/main/protection` with `.github/branch-protection.json` answered `HTTP/2.0 200 OK`. It was not refused.
- Confirmed with a GET: required checks `build,guards,lint,test,typecheck,windows-smoke`, up-to-date branch required, PR required with 0 approvals, admins enforced, force pushes off, deletions off.
- `POST /rulesets` with `.github/ruleset-main.json` answered `HTTP/2.0 201 Created`. It duplicated the classic rule, so it was deleted (`HTTP/2.0 204`). The payload stays in the repo as an alternative.
- Secret scanning: `security_and_analysis` is `null`, so GitHub secret scanning is not reported as available. Gitleaks over the full history in CI plus `scripts/guard-files.ts` are the controls.

Merge routine:

1. Work on the `gsd/phase-{N}-{slug}` branch and push it. The pre-push hook blocks direct pushes to `main`.
2. Open a PR to `main`.
3. Wait for all six checks (`lint`, `typecheck`, `test`, `build`, `guards`, `windows-smoke`) to be green.
4. Merge with `gh pr merge --merge`. Never push to `main` and never set `ALLOW_MAIN_PUSH`.

Release tags: one per shipped milestone, for example `v0.1-golden`, `v0.2-track1`.

## Deploy (Vercel)

The app is deployed to the learner's Vercel account. Every URL needs a Vercel login ([ADR 0004](decisions/0004-vercel-protection-all-deployments.md)). Team slugs, project ids and generated deployment hostnames are never written into this repo, because the repo is public. They live only in the git-ignored `test-results/vercel/` folder on this machine.

| Item | Value |
|------|-------|
| Project | `the-next-klopp` |
| Protection | Vercel Authentication, scope All Deployments (`ssoProtection.deploymentType` = `all`) |
| Password protection | none |
| Protection bypass secrets | none (and none may be created) |
| Build command | `npm run build:vercel` (from `vercel.json`): `node scripts/validate-content.ts`, `vite build`, then the bundle gate `scripts/check-bundle.ts` |
| Output | `dist` |
| Node | `24.x` (project setting) |
| Environment | `HUSKY=0` for production and preview (a build flag, not a secret) |
| Git | connected to `ashayyan/the-next-klopp`, production branch `main`. Pull requests get Git previews; `github.silent` keeps bot comments off the public repo |

### How protection was set (2026-11-28)

Protection was set before anything was deployed, so production was never public:

1. `vercel project create the-next-klopp` (creates the project, deploys nothing).
2. `vercel api /v9/projects/the-next-klopp -X PATCH --input deploy/vercel-protection.json`. The body is `{"ssoProtection":{"deploymentType":"all"}}`.
3. Read back with `vercel project protection the-next-klopp --json` and `vercel api /v9/projects/the-next-klopp`. Both showed `deploymentType` `all`, password protection `null` and zero bypass entries. Only after that read-back did anything deploy.
4. `vercel project update the-next-klopp --node-version 24.x --yes`, then `vercel env add HUSKY production --value 0 --no-sensitive` and the same for `preview`.
5. `vercel link --project the-next-klopp --yes`, then the first `vercel deploy --prod --yes`.
6. `vercel git connect --yes` answered "Connected". After that the read-back still showed `all`, no password and no bypass.

In Git Bash, `vercel api` needs `MSYS_NO_PATHCONV=1` in front. Otherwise Git Bash turns `/v9/projects/...` into a Windows path and the CLI answers "Invalid arguments".

`vercel link` also writes `.env.local` (it holds a short-lived `VERCEL_OIDC_TOKEN`) and adds `.vercel` and `.env*` to `.gitignore`. Our `.gitignore` already ignores `.vercel/` and `.env.*`, so undo that append with `git checkout -- .gitignore`. If you keep it, the `.env*` line would also ignore `.env.example`. `.vercelignore` keeps `.env.*` out of every CLI upload. Never open or print `.env.local`.

### Deploy commands

- Production: merge to `main` (Git deploy), or `vercel deploy --prod --yes` from a clean tree.
- Preview: open a pull request (Git preview), or `vercel deploy --yes`.
- CLI fallback: if the Git connection is ever removed, `vercel deploy --yes` (preview) and `vercel deploy --prod --yes` (production) still work, with the same `vercel.json` and the same protection. A CLI deploy uploads the working tree minus `.vercelignore`, so deploy from a committed, clean tree.
- Check a deployment is READY with `vercel inspect <url>` (read-only). `vercel inspect <url> --logs` shows the build log, including `bundle ok: N files`.

Never run `vercel curl`. It fetches or creates a protection bypass token and can add a bypass secret to the project, which would quietly weaken ADR 0004. Never run `vercel api --verbose` or `--generate=curl`, because they can print request headers. Never create shareable links.

### Protection smoke

`npm run smoke:protection -- [--redact] [--out test-results/<file>.json] <url>…` sends one unauthenticated GET per URL, with no cookie and no bypass header. It prints PROTECTED (401 or 403 without the app fingerprint, or a redirect to vercel.com), PUBLIC (the app HTML came back) or NOT PROVEN (anything else, such as a dead URL). It exits 1 unless every URL is PROTECTED. `--redact` replaces hostnames with `<deployment>`; `--out` writes only inside `test-results/`.

`npm run` echoes the full command line, URLs included, before the script runs. When the output will be shared, use `npm run --silent smoke:protection -- …` or `node scripts/smoke-protection.ts …`.

Results on 2026-11-28 (redacted):

| URL kind | Verdict | Status |
|----------|---------|--------|
| Production deployment URL `/` | PROTECTED | 302 redirect to Vercel login |
| Production deployment URL `/learn/fx-a-goal-in-ten-actions` (deep link) | PROTECTED | 302 redirect to Vercel login |
| Production deployment URL `/data/catalog.json` | PROTECTED | 302 redirect to Vercel login |
| Production domain `/` | PROTECTED | 302 redirect to Vercel login |
| Production domain `/learn/fx-a-goal-in-ten-actions` | PROTECTED | 302 redirect to Vercel login |
| Production domain `/data/catalog.json` | PROTECTED | 302 redirect to Vercel login |
| Every production alias (3 of 3) `/` | PROTECTED | 302 redirect to Vercel login |
| Preview deployment URL `/` | PROTECTED | 302 redirect to Vercel login |

Summary lines: production "3 of 3 URLs protected", production domain "3 of 3 URLs protected", preview "1 of 1 URLs protected". The Vercel build logs for both deployments show `bundle ok: 33 files`, so the bundle gate ran inside the deployed build.
