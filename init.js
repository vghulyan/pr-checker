/**
 * init — write a .prrc.json starter config to the current repo.
 *
 * Doesn't overwrite an existing one. Picks sensible defaults.
 */

const fs = require('fs');
const path = require('path');

const TEMPLATE = {
  $schema: 'https://example.com/prrc-schema.json',
  baseBranch: 'main',
  checks: {
    lint: 'npm run lint',
    typecheck: 'npm run typecheck',
    test: 'npm test',
    build: null
  },
  push: {
    autoPush: true,
    setUpstream: true
  },
  pr: {
    draft: false,
    openInBrowser: true,
    templatePath: '.github/pull_request_template.md',
    titleFromBranch: true,
    ticketPattern: '[A-Z]+-\\d+',
    ticketUrlTemplate: 'https://your-tracker.example.com/browse/{TICKET}'
  },
  reviewers: {
    default: [],
    byPath: {}
  },
  labels: {
    default: [],
    byBranchPrefix: {
      'feature/': ['enhancement'],
      'fix/': ['bug'],
      'hotfix/': ['bug', 'priority:high'],
      'chore/': ['chore'],
      'docs/': ['documentation']
    }
  }
};

module.exports = async function init() {
  const target = path.join(process.cwd(), '.prrc.json');

  if (fs.existsSync(target)) {
    console.error(`✗ .prrc.json already exists at ${target}`);
    console.error('  Delete or edit it manually if you want to start over.');
    process.exit(1);
  }

  fs.writeFileSync(target, JSON.stringify(TEMPLATE, null, 2) + '\n', 'utf8');
  console.log(`✓ Created ${target}`);
  console.log('');
  console.log('Edit it to match your project:');
  console.log('  - Set "baseBranch" if your default isn\'t "main"');
  console.log('  - Set "checks" to the commands you run before pushing');
  console.log('     (use null to skip a step)');
  console.log('  - Set "pr.ticketPattern" / "pr.ticketUrlTemplate" for your tracker');
  console.log('  - Add reviewers and labels you want by default');
  console.log('');
  console.log('Then commit .prrc.json so your teammates pick it up too.');
};
