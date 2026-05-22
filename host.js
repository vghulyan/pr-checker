/**
 * Detect which hosting platform the repo points at, and dispatch PR creation
 * to the right tool:
 *   - GitHub  → `gh pr create`
 *   - GitLab  → `glab mr create`
 *   - Bitbucket → not officially supported; we surface a clear error and a hint.
 */

const { run, runQuiet, which } = require('./shell');

function detectHost(remoteUrl) {
  if (/github\.com/i.test(remoteUrl)) return 'github';
  if (/gitlab\b/i.test(remoteUrl)) return 'gitlab';
  if (/bitbucket\.org/i.test(remoteUrl)) return 'bitbucket';
  return 'unknown';
}

async function createPullRequest(host, opts) {
  switch (host) {
    case 'github': return createGithubPr(opts);
    case 'gitlab': return createGitlabMr(opts);
    case 'bitbucket':
      throw new Error(
        'Bitbucket is not supported yet. Open the PR manually:\n' +
        '  https://bitbucket.org/<workspace>/<repo>/pull-requests/new'
      );
    default:
      throw new Error(`Could not detect a supported host from remote URL.`);
  }
}

async function createGithubPr(opts) {
  if (!await which('gh')) {
    throw new Error('GitHub CLI (gh) is not installed. Install from https://cli.github.com/');
  }

  const args = ['pr', 'create',
    '--base', opts.baseBranch,
    '--head', opts.headBranch,
    '--title', opts.title,
    '--body', opts.body
  ];
  if (opts.draft) args.push('--draft');
  for (const r of opts.reviewers || []) args.push('--reviewer', r);
  for (const l of opts.labels || []) args.push('--label', l);

  // Capture the URL gh prints on success
  const { stdout } = await runQuiet('gh', args);
  const url = (stdout || '').trim().split('\n').pop();

  if (opts.openInBrowser && url) {
    await openUrl(url).catch(() => { /* best effort */ });
  }

  return { url };
}

async function createGitlabMr(opts) {
  if (!await which('glab')) {
    throw new Error('GitLab CLI (glab) is not installed. Install from https://gitlab.com/gitlab-org/cli');
  }

  const args = ['mr', 'create',
    '--target-branch', opts.baseBranch,
    '--source-branch', opts.headBranch,
    '--title', opts.title,
    '--description', opts.body,
    '--yes'
  ];
  if (opts.draft) args.push('--draft');
  for (const r of opts.reviewers || []) args.push('--reviewer', r);
  for (const l of opts.labels || []) args.push('--label', l);

  const { stdout } = await runQuiet('glab', args);
  // glab prints the MR URL near the end of its output
  const urlMatch = (stdout || '').match(/https?:\/\/\S+/);
  const url = urlMatch ? urlMatch[0] : null;

  if (opts.openInBrowser && url) {
    await openUrl(url).catch(() => {});
  }

  return { url };
}

/**
 * Cross-platform "open URL in default browser".
 */
async function openUrl(url) {
  if (process.platform === 'darwin') return run('open', [url]);
  if (process.platform === 'win32') return run('cmd', ['/c', 'start', '', url]);
  return run('xdg-open', [url]); // Linux
}

module.exports = { detectHost, createPullRequest };
