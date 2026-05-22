/**
 * Thin wrappers around git commands we need. We shell out rather than using
 * a library (nodegit / isomorphic-git) to keep the dependency footprint at
 * exactly zero.
 */

const { run, runQuiet } = require('./shell');

async function gitInfo() {
  // Are we in a repo?
  try {
    await runQuiet('git', ['rev-parse', '--is-inside-work-tree']);
  } catch {
    throw new Error('Not inside a git repository.');
  }

  const branch = (await runQuiet('git', ['rev-parse', '--abbrev-ref', 'HEAD'])).stdout.trim();

  let remoteUrl = '';
  try {
    remoteUrl = (await runQuiet('git', ['remote', 'get-url', 'origin'])).stdout.trim();
  } catch {
    throw new Error('No "origin" remote configured. Add one with: git remote add origin <url>');
  }

  // Dirty working tree?
  const status = (await runQuiet('git', ['status', '--porcelain'])).stdout.trim();
  const dirty = status.length > 0;

  return { branch, remoteUrl, dirty };
}

async function pushCurrentBranch(branch, pushOpts = {}) {
  const args = ['push'];
  if (pushOpts.setUpstream !== false) args.push('-u');
  args.push('origin', branch);
  await run('git', args);
}

/**
 * List commits on the current branch that aren't on the base branch.
 * Returns an array of { hash, subject } objects, newest first.
 */
async function getCommitsSince(baseBranch, headBranch) {
  // Fetch base branch first to make sure we have it locally for comparison.
  try {
    await runQuiet('git', ['fetch', 'origin', baseBranch, '--quiet']);
  } catch {
    // Non-fatal: maybe offline, maybe no such remote branch. Fall through.
  }

  const range = `origin/${baseBranch}..${headBranch}`;
  try {
    const { stdout } = await runQuiet('git', ['log', '--pretty=format:%h%x09%s', range]);
    return stdout
      .split('\n')
      .filter(Boolean)
      .map((line) => {
        const [hash, ...rest] = line.split('\t');
        return { hash, subject: rest.join('\t') };
      });
  } catch {
    // Fall back to listing commits not yet pushed
    try {
      const { stdout } = await runQuiet('git', ['log', '--pretty=format:%h%x09%s', '-n', '20', headBranch]);
      return stdout
        .split('\n')
        .filter(Boolean)
        .map((line) => {
          const [hash, ...rest] = line.split('\t');
          return { hash, subject: rest.join('\t') };
        });
    } catch {
      return [];
    }
  }
}

module.exports = { gitInfo, pushCurrentBranch, getCommitsSince };
