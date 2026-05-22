# pr

A small cross-platform CLI that automates the repetitive parts of opening a pull request: running local checks, pushing the branch, filling the PR template, and assigning reviewers and labels.

Works on macOS, Linux, Windows (PowerShell and cmd). Single Node.js dependency-free codebase — no native modules, no install-time compilation, no surprises.

## What it does

Instead of this every time:

```
npm run lint
npm run typecheck
npm test
npm run build
git push -u origin my-branch
# open browser
# pick template
# write title
# extract ticket id from branch name and paste it in
# write summary by re-reading git log
# add reviewers
# add labels
# submit
```

You run:

```
pr
```

…and the same sequence happens in 5–10 seconds, with consistent titles, bodies, reviewers, and labels every time.

## Requirements

- **Node.js 18 or newer** — works on any platform Node runs on.
- **git** — obviously.
- **GitHub CLI (`gh`)** — for GitHub repos. Install from https://cli.github.com/, then `gh auth login`.
- **GitLab CLI (`glab`)** — for GitLab repos. Install from https://gitlab.com/gitlab-org/cli, then `glab auth login`.

Bitbucket is not currently supported (no good official CLI). If your team uses Bitbucket and you want this, open an issue.

## Installation

### Option 1 — `npm link` (recommended while you're iterating)

```bash
git clone <this-repo-url> pr
cd pr
npm link
```

That creates a global `pr` command pointing at your local checkout, so any changes you make are immediately live.

### Option 2 — install from a folder

```bash
git clone <this-repo-url> pr
cd pr
npm install -g .
```

### Option 3 — clone and use directly (no global install)

```bash
git clone <this-repo-url> ~/tools/pr
# Then add to your PATH, or alias it:
alias pr="node ~/tools/pr/bin/pr.js"
```

On Windows in PowerShell:

```powershell
Set-Alias pr "node C:\tools\pr\bin\pr.js"
```

### Verify it works

```bash
pr doctor
```

This checks that git, gh/glab, and authentication are all set up.

## Quick start

In any git repo:

```bash
# One-time setup per repo (creates .prrc.json):
pr init

# Edit .prrc.json to match your project's check commands

# From a feature branch:
pr
```

That's it.

## Configuration

Configuration lives in `.prrc.json` at the root of your repo. Run `pr init` to scaffold one. You can also keep a global `~/.prrc.json` for defaults across all your projects.

Both files are merged with built-in defaults; repo settings win over global, global wins over defaults.

### Example `.prrc.json`

```json
{
  "baseBranch": "main",
  "checks": {
    "lint": "npm run lint",
    "typecheck": "npm run typecheck",
    "test": "npm test",
    "build": null
  },
  "push": {
    "autoPush": true,
    "setUpstream": true
  },
  "pr": {
    "draft": false,
    "openInBrowser": true,
    "templatePath": ".github/pull_request_template.md",
    "titleFromBranch": true,
    "ticketPattern": "[A-Z]+-\\d+",
    "ticketUrlTemplate": "https://your-tracker.example.com/browse/{TICKET}"
  },
  "reviewers": {
    "default": ["@my-team/code-owners"],
    "byPath": {}
  },
  "labels": {
    "default": [],
    "byBranchPrefix": {
      "feature/": ["enhancement"],
      "fix/": ["bug"],
      "hotfix/": ["bug", "priority:high"],
      "chore/": ["chore"],
      "docs/": ["documentation"]
    }
  }
}
```

### Configuration keys

- **`baseBranch`** — the branch your PRs target. Default `main`.
- **`checks`** — an object whose keys are check names (any name you like) and values are the shell commands to run. Set a value to `null` to skip that check. The keys `lint`, `typecheck`, `test`, and `build` run in that order if present; anything else runs after, in declaration order.
- **`push.autoPush`** — whether to `git push` before creating the PR. Default `true`.
- **`push.setUpstream`** — whether to pass `-u` on push. Default `true`.
- **`pr.draft`** — open PRs as draft by default. Default `false`.
- **`pr.openInBrowser`** — open the new PR's URL in your default browser. Default `true`.
- **`pr.templatePath`** — path to your PR template, relative to the repo root. `pr` will also look in common fallback locations (`.github/PULL_REQUEST_TEMPLATE.md`, etc.) if the configured one isn't found.
- **`pr.titleFromBranch`** — if true, derive the title from the branch name when there are multiple commits.
- **`pr.ticketPattern`** — regex that extracts a ticket ID from the branch name. Default `[A-Z]+-\\d+` (matches things like `JIRA-123`, `ENG-45`).
- **`pr.ticketUrlTemplate`** — link template; `{TICKET}` is replaced with the matched ID.
- **`reviewers.default`** — list of reviewers added to every PR.
- **`labels.default`** — list of labels added to every PR.
- **`labels.byBranchPrefix`** — branch-prefix → label rules. The first matching prefix wins.

### PR template

Put a markdown file at `.github/pull_request_template.md` (the GitHub convention; it works for `pr` too). When opening a PR, `pr` will prepend its auto-generated summary and then include your template body verbatim, so the team's checklist still gets surfaced for every PR.

A starter template is in `templates/pull_request_template.md` — copy it to your repo if you don't have one yet.

## Commands

### `pr create` (default if no command given)

The main command. Walks through: check git state → run checks → push → build title/body → call `gh` or `glab` to open the PR.

Options:

- `--draft` — open as draft
- `--no-checks` — skip local checks
- `--no-push` — don't push (useful when already pushed)
- `--base <branch>` — override the target branch
- `--title <text>` — override the auto-generated title
- `--reviewer <username>` — add a reviewer (repeatable)
- `--label <name>` — add a label (repeatable)
- `--dry-run` — preview without doing anything

### `pr init`

Scaffold a `.prrc.json` in the current repo. Won't overwrite an existing one.

### `pr doctor`

Diagnose your environment: Node version, git, gh/glab, auth status, current repo and remote. Run this if something isn't working.

### `pr help`, `pr version`

Self-explanatory.

## How it picks a title and body

**Title**:
1. If you passed `--title`, that wins.
2. If you have exactly one new commit, the title is that commit's subject.
3. Otherwise, the title comes from the branch name with the prefix stripped and dashes turned into spaces.

So a branch called `feature/JIRA-123-add-login` with three commits would produce a PR titled "JIRA 123 add login".

**Body**:
1. A `## Summary` section with:
   - A ticket link (if `ticketPattern` matches the branch and `ticketUrlTemplate` is configured).
   - A bullet list of commits since the base branch.
2. A `---` separator.
3. Your repo's PR template appended verbatim.

## Platform-specific notes

### Windows (PowerShell or cmd)

Works the same as everywhere else. npm's bin shims handle the `.cmd` / `.ps1` wrappers automatically when you `npm link` or `npm install -g`. No need to do anything special.

If you'd rather not install globally, the alias approach works in both shells:

```powershell
# PowerShell
function pr { node C:\path\to\pr\bin\pr.js @args }

# Or add to your PowerShell $PROFILE:
Set-Alias pr "C:\path\to\pr\bin\pr.js"
```

```bat
:: cmd — create a pr.bat in a directory that's in PATH
@echo off
node C:\path\to\pr\bin\pr.js %*
```

### macOS / Linux

Standard stuff. If you don't want a global install, add `~/tools/pr/bin` to your PATH or alias `pr` in your `.bashrc` / `.zshrc`.

## Why no `package-lock.json` in this repo?

`pr` is dependency-free. There's literally nothing to lock. The `package.json` `dependencies` block is empty — everything uses Node's built-in modules (`child_process`, `fs`, `path`, etc.). This makes the tool faster to install, easier to audit, and immune to npm supply-chain shenanigans.

If you add a dependency later, add a `package-lock.json` (and remove it from `.gitignore`).

## Project layout

```
.
├── bin/
│   └── pr.js              # the executable entry point
├── src/
│   ├── index.js           # command router
│   ├── commands/
│   │   ├── create.js      # the main "open a PR" command
│   │   ├── init.js        # scaffold .prrc.json
│   │   ├── doctor.js      # environment diagnostic
│   │   ├── help.js
│   │   └── version.js
│   └── lib/
│       ├── args.js        # argv parser
│       ├── checks.js      # runs the lint/test/build sequence
│       ├── config.js      # loads & merges .prrc.json files
│       ├── git.js         # thin wrappers around git
│       ├── host.js        # detect GitHub/GitLab and dispatch
│       ├── platform.js    # OS / shell detection
│       ├── shell.js       # cross-platform child_process helpers
│       └── template.js    # build PR title and body
├── templates/
│   └── pull_request_template.md  # starter template for your repo
├── test/
│   └── args.test.js       # tests, using Node's built-in test runner
├── .gitignore
├── LICENSE
├── package.json
└── README.md
```

## Development

```bash
# Run the tests
npm test

# Run the CLI without installing
node bin/pr.js doctor
node bin/pr.js help

# Make a global symlink for live development
npm link
pr doctor
```

## Adding your own commands

The router in `src/index.js` is a small object literal — drop a new handler into `src/commands/` and register it. Each command is just an async function that takes the remaining argv.

## Roadmap ideas

Things that aren't in v0.1 but would be nice:

- Bitbucket support (via REST API since there's no official CLI)
- `pr status` — show open PR status (checks, reviews) for the current branch
- `pr ready` — mark a draft as ready for review
- `pr sync` — rebase / merge the base branch into the current one
- `pr stack` — work with stacked PRs
- Reviewer auto-assignment by file ownership (read CODEOWNERS)
- Auto-screenshot upload from a known folder (e.g. `pr-assets/`)
- Conventional commits → categorised PR body (Features / Fixes / Chores)
- Per-repo `.prrc.json` schema validation with a helpful error message

PRs welcome 🙃

## License

MIT — see [LICENSE](LICENSE).
