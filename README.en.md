# Master AI Harness (Claude Code + Google Antigravity)

> 🌐 **Language / Idioma:** English · [Español](README.md)

A **100% project-agnostic, configurable AI harness**. Every project-specific definition lives in a single file: **`PROJECT.md`**. This repository is the **master source**: you improve the harness once here and then **promote** it to each project.

## Initialize a new project (from the remote repo)

Recommended way to start a project **from scratch** using the remote repo `https://github.com/theghost1980/master-ai-harness`.

### 1. Bring the harness from the remote repo

Clone the master repo into a temporary folder and copy its contents to the **root of your project**:

```bash
# bash / Git Bash
git clone https://github.com/theghost1980/master-ai-harness.git .harness-src
cp -R .harness-src/harness/. .                  # brings .agent/, .claude/, .githooks/, CLAUDE.md, LEARNINGS.md, HARNESS-SYNC-LOG.md
cp .harness-src/PROJECT.template.md PROJECT.md
cp .harness-src/roadmap.template.md roadmap.md
cp .harness-src/gitignore.template .gitignore   # optional; or merge it into your existing .gitignore
rm -rf .harness-src
```

```powershell
# PowerShell
git clone https://github.com/theghost1980/master-ai-harness.git .harness-src
Copy-Item -Recurse -Force .harness-src/harness/.agent, .harness-src/harness/.claude, .harness-src/harness/.githooks, .harness-src/harness/CLAUDE.md, .harness-src/harness/LEARNINGS.md, .harness-src/harness/HARNESS-SYNC-LOG.md .
Copy-Item -Force .harness-src/PROJECT.template.md PROJECT.md
Copy-Item -Force .harness-src/roadmap.template.md roadmap.md
Copy-Item -Force .harness-src/gitignore.template .gitignore   # optional
Remove-Item -Recurse -Force .harness-src
```

When done, your project **root** contains:

```
your-project/
├── .agent/            # rules and workflows (harness)
├── .claude/           # settings, hooks and skills (harness)
├── .githooks/         # pre-commit that stops private files (harness)
├── CLAUDE.md          # agent entry point
├── LEARNINGS.md       # base universal learnings + your project's
├── HARNESS-SYNC-LOG.md# harness sync log
├── PROJECT.md         # ← instantiated from PROJECT.template.md (fill it in)
├── roadmap.md         # ← instantiated from roadmap.template.md
└── .gitignore         # ← optional, from gitignore.template
```

> If your project already has a `.claude/` folder or a `.gitignore`, **merge** instead of overwriting.

### 2. Fill in `PROJECT.md` and understand `LEARNINGS.md` and `HARNESS-SYNC-LOG.md`

- **`PROJECT.md`:** the only project-specific file. Fill it with the stack, `Package Manager`, design tokens, business rules, default mode and **verification commands** (without them, no task can be marked as verified). Record the **master repo URL** (`https://github.com/theghost1980/master-ai-harness`) here for future syncs.
- **`LEARNINGS.md`:** ships with the **base of universal learnings** from the harness. **Add your project's** traps and decisions here (max. 3 lines per lesson, with Human Dev approval). Project-specific lessons stay in your local repository.
- **`HARNESS-SYNC-LOG.md`:** keep it **clean** as the harness sync log (one entry each time you adopt changes from the master repo).

### 3. Verify the hooks and start working

```bash
# In your project (harness files at the root):
node .claude/hooks/test-hooks.mjs

# In the master repo:
npm run test:hooks
```

If everything passes, start working: `CLAUDE.md` imports the *always-on* rules, `PROJECT.md` and `LEARNINGS.md`, so Claude Code loads them in every session (check with `/context`). Keep both files short: their content always takes up context.

### 4. Enable the `pre-commit` hook (recommended)

Claude Code hooks only stop the AI. This one also stops your own commits when they include private files (`.env`, keys, `_docs/`, `*SECRET*`). It checks names only, not contents. Enable it **once per clone**:

```bash
git config core.hooksPath                 # if it prints something, you already use other hooks: stop here
git config core.hooksPath .githooks
git add --chmod=+x .githooks/pre-commit   # so it also works on Linux and macOS
```

> **Already using Husky or other git hooks?** `core.hooksPath` would disable them, including any in `.git/hooks/`. In that case leave it alone and add `node .claude/hooks/check-staged.js` to your own `pre-commit`.

## Key Features
- **Centralized Configuration (`PROJECT.md`):** define the project name, stack, package manager (`pnpm`, `npm`, `bun`, etc.) and domain rules there. Hooks read `PROJECT.md` dynamically to detect contradictions.
- **Stop on Contradictions:** if a library/command conflicts with `PROJECT.md`, the agent stops and asks the Human Dev. The `guard-bash` hook blocks, for example, using `npm` when `PROJECT.md` declares `pnpm`.
- **Build vs. Install Policy:** requires auditing vulnerabilities and real need before installing. Prefers mature libraries for what is hard to get right (cryptography, authentication, dates, parsing) and in-house code for what is small and easy to test.
- **Coding patterns:** the `coding-patterns` skill gives shared criteria for writing and reviewing code in any language: errors, permissions, concurrency, tests and typical AI mistakes.
- **Secret Protection:** blocks reading/editing `.env*` and private keys both in file tools and in PowerShell/Bash commands, and prevents dumping environment variables or leaking `.env` via the terminal. Each project can declare more **paths forbidden to the AI** in `PROJECT.md` (on the `Rutas prohibidas para la IA` line), and an optional `pre-commit` keeps private files out of git.
- **Human Control:** `git commit`, `git push`, opening or merging PRs, publishing packages, discarding changes and deleting folders other than build artifacts **ask for your confirmation**. Force pushes, `reset --hard`, history rewrites, CLI deploys and destructive SQL stay **blocked**: you run those yourself.
- **Hook limits:** they reduce accidents, they are **not a sandbox**. A custom script can get around them; pair them with your client's sandbox, least-privilege credentials, and branch protection + CI.
- **Commands:** `/implement-feature`, `/harness-review`, `/security-audit`, `/mvp-readiness` and `/promote-harness`. The review one is not called `/review` because that name belongs to Claude Code's own reviewer.
- **Evidence-based verification:** no task counts as done without a real check. `node .claude/scripts/verify.mjs` runs the commands you declare in `PROJECT.md` and sums up the result in a few lines. **Savings mode** (`Ahorro`) runs the quick check; **Full mode** (`Completo`) runs the whole suite plus `/harness-review`. Sensitive changes (permissions, money, migrations) always go through the full check.
- **MVP Closure:** the agent detects MVP closure, runs `/mvp-readiness` and guides the sync according to your role (owner vs. adopter).

## Repository structure

The key is to distinguish **`master-ai-harness/`** (the master repo) from **`harness/`** (what gets copied to each project):

```
master-ai-harness/                 # Master repo (this repository)
├── README.md                      # Spanish version
├── README.en.md                   # This file (EN)
├── CONTRIBUTING.md                # How to contribute agnostic changes
├── LICENSE
├── .gitignore
├── .github/
│   ├── workflows/hooks-test.yml        # CI: hooks tests + JSON validation
│   └── branch-protection-main.json     # `main` protection for `gh api`
├── PROJECT.template.md            # Template → copied as PROJECT.md
├── roadmap.template.md            # Template → copied as roadmap.md
├── gitignore.template             # Template → copied as .gitignore
├── package.json                   # `test:hooks` and `test:refs` scripts (master repo convenience)
├── scripts/check-harness.mjs      # Validates imports, commands and references
└── harness/                       # ← THIS is what gets copied to a project
    ├── CLAUDE.md
    ├── LEARNINGS.md
    ├── HARNESS-SYNC-LOG.md
    ├── .githooks/pre-commit       # stops commits with private files
    ├── .agent/
    │   ├── rules/harness-maestro.md
    │   └── workflows/
    │       ├── implement-feature.md
    │       ├── review.md
    │       ├── security-audit.md
    │       ├── mvp-readiness.md
    │       └── promote-harness.md
    └── .claude/
        ├── settings.json
        ├── hooks/
        │   ├── guard-bash.js          # decides on Bash and PowerShell commands
        │   ├── guard-secret-files.js  # decides on file reads/edits
        │   ├── shell-parse.js         # splits the line into real commands
        │   ├── protected-paths.js     # which files are private
        │   ├── hook-io.js             # allow/ask/block contract
        │   ├── check-staged.js        # what the pre-commit runs
        │   ├── package.json           # CommonJS even in ESM projects
        │   └── test-hooks.mjs
        ├── scripts/verify.mjs         # verification with condensed output
        └── skills/
            ├── architecture-dry/SKILL.md
            ├── coding-patterns/SKILL.md
            ├── db-script-recipe/SKILL.md
            ├── numeric-integrity/SKILL.md
            ├── task-closure/SKILL.md
            ├── mvp-audit/SKILL.md
            │   # Commands: they point to .agent/workflows/
            ├── implement-feature/SKILL.md
            ├── harness-review/SKILL.md
            ├── security-audit/SKILL.md
            ├── mvp-readiness/SKILL.md
            └── promote-harness/SKILL.md
```

## MVP closure cycle

1. **Detection:** when the main block of `roadmap.md` is complete (or you ask to close/ship the MVP), the agent stops and activates the **`/mvp-readiness`** workflow (backed by the `mvp-audit` skill).
2. **Audit:** a report classified as (`[BLOQUEANTE MVP]`, `[RIESGO PROD]`, `[MEJORA]`, `[OK]`) is delivered and critical findings are resolved.
3. **Record:** learnings are written to **`LEARNINGS.md`** (max. 3 lines per entry, with Human Dev approval). If the harness is affected, it is logged in **`HARNESS-SYNC-LOG.md`**.
4. **Submit, according to your role:**
   - **Owner of the master repo (`theghost1980/master-ai-harness`):** consolidate the universal lessons into `LEARNINGS.md`, update `HARNESS-SYNC-LOG.md` and the agnostic harness files, and send them to the remote via **branch + Pull Request** for review before merging.
   - **Other users / adopters:** keep your project-specific learnings in your local `LEARNINGS.md` (and/or `PROJECT.md`). If you want to contribute universal improvements or agnostic learnings, open a **Pull Request** against `master-ai-harness` following [`CONTRIBUTING.md`](./CONTRIBUTING.md), without leaking private data or business-specific rules.

Example branch + PR (owner):

```bash
git switch -c harness/improve-<topic>
# ... apply agnostic changes (rules, workflows, skills, hooks) ...
git add <files>
git commit -m "harness: <improvement>"
git push -u origin harness/improve-<topic>
# open a Pull Request against main
```

The PR must pass CI (`Hooks Test`) and be reviewed/approved by the Human Dev before merging. The agent **does not** run `commit`, `push` or merge without explicit authorization.

## Contributing (agnostic changes)

See **[`CONTRIBUTING.md`](./CONTRIBUTING.md)** for the detailed flow. Quick rules:
- Nothing project-specific, no private local paths, no personal data.
- Never include secrets (`.env*`, keys, credentials).
- Keep the essential rules and the automatic MVP-closure detection intact.
- Every hook change must come with its test in `test-hooks.mjs`.

## Requirements
- **Node.js 18+** (hooks and `test-hooks.mjs`; CI uses Node 20).
- **Claude Code 2.1.295+**: `settings.json` uses `onFailure: "block"` so a failing hook blocks instead of letting the action through.
- When updating the harness in a project, copy `.agent/`, `.claude/`, `.githooks/` and `CLAUDE.md` **together**. Keep your own `PROJECT.md` and `LEARNINGS.md`, and merge if you customized `CLAUDE.md` or `settings.json`.
- An agent client compatible with rules/skills/hooks (e.g. Claude Code).

## Run the hooks locally
```bash
# In the master repo:
node harness/.claude/hooks/test-hooks.mjs
# or
npm run test:hooks

# In an adopted project (files at the root):
node .claude/hooks/test-hooks.mjs
```

## Continuous Integration
The `.github/workflows/hooks-test.yml` workflow runs the hooks suite, checks with `npm run test:refs` that imports, workflows and commands exist, and validates `package.json`, `harness/.claude/hooks/package.json`, `harness/.claude/settings.json` and `.github/branch-protection-main.json` on every **push to `main`** and every **pull request**.

## `main` branch protection (master repo)
The `.github/branch-protection-main.json` file defines `main` branch protection (pull request required, force pushes blocked and the **`Hooks Test`** status check required). Apply it with:

```bash
gh api --method PUT repos/{owner}/{repo}/branches/main/protection \
  --input .github/branch-protection-main.json
```

See `CONTRIBUTING.md` for the alternative web UI path.

## Recommended GitHub configuration

- **About (description + Topics):**
  ```bash
  gh repo edit theghost1980/master-ai-harness \
    --description "Agnostic AI harness (Claude Code + Google Antigravity): reusable rules, workflows, skills and hooks per project." \
    --add-topic ai --add-topic ai-agents --add-topic harness --add-topic claude-code \
    --add-topic antigravity --add-topic guardrails --add-topic developer-tools
  ```
  (or via web: repo → ⚙️ **About** → *Description* / *Topics*).
- **`main` protection:** pull request required, force pushes blocked and the `Hooks Test` status check required (see previous section).
- **CI:** `.github/workflows/hooks-test.yml` runs on push to `main` and on every Pull Request.
