/**
 * doctor — verifies the user's environment.
 *
 * Checks for required tools and reports what's missing. Doesn't fix anything,
 * just diagnoses. Useful as a first run to spot issues like "you don't have gh
 * installed" or "you're not authenticated".
 */

const { which, run, runQuiet } = require('../lib/shell');
const { detectPlatform } = require('../lib/platform');

const RED = '\x1b[31m';
const GREEN = '\x1b[32m';
const YELLOW = '\x1b[33m';
const DIM = '\x1b[2m';
const RESET = '\x1b[0m';

function ok(label, detail) {
  console.log(`  ${GREEN}✓${RESET} ${label}${detail ? `  ${DIM}${detail}${RESET}` : ''}`);
}

function warn(label, detail) {
  console.log(`  ${YELLOW}!${RESET} ${label}${detail ? `  ${DIM}${detail}${RESET}` : ''}`);
}

function bad(label, detail) {
  console.log(`  ${RED}✗${RESET} ${label}${detail ? `  ${DIM}${detail}${RESET}` : ''}`);
}

module.exports = async function doctor() {
  console.log('\nChecking your environment...\n');

  const platform = detectPlatform();
  ok('Platform', `${platform.os} (${platform.shell})`);

  // Node version
  const nodeVersion = process.versions.node;
  const major = parseInt(nodeVersion.split('.')[0], 10);
  if (major >= 18) {
    ok('Node.js', `v${nodeVersion}`);
  } else {
    bad('Node.js', `v${nodeVersion} — pr requires Node 18 or newer`);
  }

  // git
  const gitPath = await which('git');
  if (gitPath) {
    const { stdout } = await runQuiet('git', ['--version']);
    ok('git', stdout.trim());
  } else {
    bad('git', 'not found in PATH — install from https://git-scm.com/');
  }

  // gh (GitHub CLI)
  const ghPath = await which('gh');
  if (ghPath) {
    const { stdout } = await runQuiet('gh', ['--version']);
    const firstLine = stdout.split('\n')[0].trim();
    ok('gh (GitHub CLI)', firstLine);

    // Check auth status
    try {
      await runQuiet('gh', ['auth', 'status']);
      ok('gh auth', 'authenticated');
    } catch {
      warn('gh auth', 'not authenticated — run: gh auth login');
    }
  } else {
    warn('gh (GitHub CLI)', 'not found — required for GitHub PRs. Install: https://cli.github.com/');
  }

  // glab (GitLab CLI) — optional
  const glabPath = await which('glab');
  if (glabPath) {
    const { stdout } = await runQuiet('glab', ['--version']);
    ok('glab (GitLab CLI)', stdout.split('\n')[0].trim());
  } else {
    warn('glab (GitLab CLI)', 'not found — only needed if you use GitLab. Install: https://gitlab.com/gitlab-org/cli');
  }

  // Are we inside a git repo?
  try {
    await runQuiet('git', ['rev-parse', '--is-inside-work-tree']);
    ok('Current directory', 'inside a git repository');

    // Detect remote
    try {
      const { stdout } = await runQuiet('git', ['remote', 'get-url', 'origin']);
      const url = stdout.trim();
      const host = url.match(/github\.com/) ? 'GitHub' :
                   url.match(/gitlab/) ? 'GitLab' :
                   url.match(/bitbucket/) ? 'Bitbucket' :
                   'unknown';
      ok('Remote', `${host} (${url})`);
    } catch {
      warn('Remote', 'no "origin" remote configured');
    }
  } catch {
    warn('Current directory', 'not inside a git repository (only relevant for "pr create")');
  }

  console.log('\nDone.\n');
};
