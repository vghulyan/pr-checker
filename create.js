/**
 * create — the main command. Sequence:
 *   1. Load config
 *   2. Verify we're in a git repo on a non-base branch
 *   3. Run local checks (lint, typecheck, test, build) — fail fast
 *   4. Push the branch (with --set-upstream if new)
 *   5. Detect host (GitHub/GitLab/Bitbucket) and run platform-specific PR creation
 */

const fs = require('fs');
const path = require('path');
const { parseFlags } = require('../lib/args');
const { loadConfig } = require('../lib/config');
const { runChecks } = require('../lib/checks');
const { gitInfo, pushCurrentBranch, getCommitsSince } = require('../lib/git');
const { detectHost, createPullRequest } = require('../lib/host');
const { buildPrBody, buildPrTitle } = require('../lib/template');

const CYAN = '\x1b[36m';
const GREEN = '\x1b[32m';
const YELLOW = '\x1b[33m';
const DIM = '\x1b[2m';
const RESET = '\x1b[0m';

const FLAG_SPEC = {
  boolean: ['draft', 'no-checks', 'no-push', 'dry-run', 'help'],
  string: ['base', 'title'],
  array: ['reviewer', 'label'],
  aliases: { d: 'draft', h: 'help' }
};

module.exports = async function create(args) {
  const flags = parseFlags(args, FLAG_SPEC);

  if (flags.help) {
    require('./help')();
    return;
  }

  // -- 1. Load config -------------------------------------------------------
  const config = loadConfig(process.cwd());

  // -- 2. Verify git state --------------------------------------------------
  console.log(`${CYAN}→${RESET} Checking git state...`);
  const info = await gitInfo();

  const baseBranch = flags.base || config.baseBranch || 'main';

  if (info.branch === baseBranch) {
    throw new Error(`You're on the base branch (${baseBranch}). Create a feature branch first.`);
  }

  if (info.dirty) {
    throw new Error('You have uncommitted changes. Commit or stash them before opening a PR.');
  }

  console.log(`  branch:    ${info.branch}`);
  console.log(`  base:      ${baseBranch}`);
  console.log(`  remote:    ${info.remoteUrl}`);

  // -- 3. Run checks --------------------------------------------------------
  if (flags['no-checks']) {
    console.log(`${YELLOW}!${RESET} Skipping checks (--no-checks)`);
  } else {
    console.log(`\n${CYAN}→${RESET} Running checks...`);
    await runChecks(config.checks || {}, { dryRun: flags['dry-run'] });
  }

  // -- 4. Push --------------------------------------------------------------
  if (flags['no-push']) {
    console.log(`${YELLOW}!${RESET} Skipping push (--no-push)`);
  } else {
    console.log(`\n${CYAN}→${RESET} Pushing ${info.branch} to origin...`);
    if (flags['dry-run']) {
      console.log(`  ${DIM}[dry-run] would run: git push -u origin ${info.branch}${RESET}`);
    } else {
      await pushCurrentBranch(info.branch, config.push || {});
    }
  }

  // -- 5. Build PR title/body and create -----------------------------------
  console.log(`\n${CYAN}→${RESET} Building pull request...`);
  const host = detectHost(info.remoteUrl);
  console.log(`  host: ${host}`);

  const commits = await getCommitsSince(baseBranch, info.branch);
  const title = flags.title || buildPrTitle(info.branch, commits, config);
  const body = buildPrBody(info.branch, commits, config);

  // Reviewers and labels: combine flags + config defaults + branch-prefix rules
  const reviewers = [
    ...(flags.reviewer || []),
    ...((config.reviewers && config.reviewers.default) || [])
  ];
  const labels = [
    ...(flags.label || []),
    ...((config.labels && config.labels.default) || []),
    ...labelsForBranch(info.branch, (config.labels && config.labels.byBranchPrefix) || {})
  ];

  console.log(`  title:     ${title}`);
  if (reviewers.length) console.log(`  reviewers: ${reviewers.join(', ')}`);
  if (labels.length) console.log(`  labels:    ${labels.join(', ')}`);

  if (flags['dry-run']) {
    console.log(`\n${DIM}--- PR body would be ---${RESET}`);
    console.log(body);
    console.log(`${DIM}------------------------${RESET}\n`);
    console.log(`${YELLOW}!${RESET} Dry run complete. Nothing was created.`);
    return;
  }

  const result = await createPullRequest(host, {
    title,
    body,
    baseBranch,
    headBranch: info.branch,
    reviewers: dedupe(reviewers),
    labels: dedupe(labels),
    draft: flags.draft || (config.pr && config.pr.draft) || false,
    openInBrowser: config.pr ? config.pr.openInBrowser !== false : true
  });

  console.log(`\n${GREEN}✓ PR created${RESET}`);
  if (result.url) console.log(`  ${result.url}`);
};

function labelsForBranch(branch, rules) {
  for (const prefix of Object.keys(rules)) {
    if (branch.startsWith(prefix)) return rules[prefix];
  }
  return [];
}

function dedupe(arr) {
  return [...new Set(arr)];
}
