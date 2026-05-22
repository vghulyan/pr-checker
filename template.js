/**
 * Build PR title and body from branch name, commits, and config.
 *
 * - Title: comes from --title flag, or the first commit subject, or a humanised
 *   form of the branch name.
 * - Body: starts from the repo's PR template (.github/pull_request_template.md
 *   by default), then prepends a summary section with ticket links and commits.
 */

const fs = require('fs');
const path = require('path');
const { findRepoRoot } = require('./config');

function buildPrTitle(branch, commits, config) {
  // Prefer the most recent (last in the array? log returns newest first) commit subject if it's
  // descriptive. Most teams' first commit is the meaningful one for single-commit PRs.
  if (commits.length === 1) return commits[0].subject;

  // Otherwise humanise the branch name: feature/JIRA-123-add-login → "JIRA-123 add login"
  return humaniseBranchName(branch);
}

function humaniseBranchName(branch) {
  // Strip the prefix (feature/, fix/, etc.)
  const withoutPrefix = branch.replace(/^[^/]+\//, '');
  // Replace dashes/underscores with spaces
  return withoutPrefix.replace(/[-_]+/g, ' ').trim();
}

function buildPrBody(branch, commits, config) {
  const ticket = extractTicket(branch, config.pr && config.pr.ticketPattern);
  const ticketUrl = ticket && config.pr && config.pr.ticketUrlTemplate
    ? config.pr.ticketUrlTemplate.replace('{TICKET}', ticket)
    : null;

  const sections = [];

  // Summary section — what changed
  sections.push('## Summary');
  if (ticket) {
    sections.push(ticketUrl ? `- Ticket: [${ticket}](${ticketUrl})` : `- Ticket: ${ticket}`);
  }
  if (commits.length) {
    sections.push('');
    sections.push('### Commits');
    sections.push(commits.map((c) => `- \`${c.hash}\` ${c.subject}`).join('\n'));
  }

  // Append the repo's own PR template, if present
  const templateBody = loadRepoTemplate(config);
  if (templateBody) {
    sections.push('');
    sections.push('---');
    sections.push('');
    sections.push(templateBody.trim());
  }

  return sections.join('\n');
}

function extractTicket(branch, pattern) {
  if (!pattern) return null;
  try {
    const re = new RegExp(pattern);
    const m = branch.match(re);
    return m ? m[0] : null;
  } catch {
    return null;
  }
}

function loadRepoTemplate(config) {
  const repoRoot = findRepoRoot(process.cwd());
  if (!repoRoot) return null;

  const templatePath = (config.pr && config.pr.templatePath) || '.github/pull_request_template.md';
  // Try the configured path, then a few common alternatives
  const candidates = [
    path.join(repoRoot, templatePath),
    path.join(repoRoot, '.github', 'pull_request_template.md'),
    path.join(repoRoot, '.github', 'PULL_REQUEST_TEMPLATE.md'),
    path.join(repoRoot, 'docs', 'pull_request_template.md'),
    path.join(repoRoot, '.gitlab', 'merge_request_templates', 'default.md')
  ];

  for (const c of candidates) {
    try {
      if (fs.existsSync(c)) return fs.readFileSync(c, 'utf8');
    } catch {
      // ignore and continue
    }
  }
  return null;
}

module.exports = { buildPrTitle, buildPrBody, extractTicket, humaniseBranchName };
