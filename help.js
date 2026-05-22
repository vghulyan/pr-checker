/**
 * Help text. Plain prose, no fancy formatting — looks fine in any terminal.
 */

const HELP = `
pr — automate pull request creation

USAGE
  pr [command] [options]

COMMANDS
  create    Run checks, push branch, open a PR (default if no command given)
  init      Create a .prrc.json config file in the current repo
  doctor    Check that required tools (git, gh/glab) are installed
  help      Show this help
  version   Show version

CREATE OPTIONS
  --draft           Open the PR as a draft
  --no-checks       Skip local checks (lint/typecheck/test/build)
  --no-push         Don't push the branch (assume it's already pushed)
  --base <branch>   Target branch (default: main, or as configured)
  --title <text>    Override auto-generated title
  --reviewer <u>    Add a reviewer (can be passed multiple times)
  --label <name>    Add a label (can be passed multiple times)
  --dry-run         Show what would happen without doing it

EXAMPLES
  pr                          Default: run checks and open a PR
  pr create --draft           Open as a draft
  pr create --dry-run         Preview without doing anything
  pr create --no-checks       Skip checks (e.g. for a docs-only change)
  pr doctor                   Check your environment is set up

CONFIGURATION
  Per-repo config lives in .prrc.json at the repo root.
  Run "pr init" to scaffold one.

  Global defaults can go in ~/.prrc.json (any platform).

ENVIRONMENT
  PR_DEBUG=1        Show full stack traces on errors

See README.md for full documentation.
`;

module.exports = function help() {
  console.log(HELP.trim());
};
