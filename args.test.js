/**
 * Minimal tests using Node's built-in test runner (no external deps).
 * Run with: node --test test/
 */

const { test } = require('node:test');
const assert = require('node:assert');

const { parseFlags } = require('../src/lib/args');
const { humaniseBranchName, extractTicket } = require('../src/lib/template');
const { splitCommand } = require('../src/lib/checks');

test('parseFlags: boolean flag', () => {
  const f = parseFlags(['--draft'], { boolean: ['draft'] });
  assert.strictEqual(f.draft, true);
});

test('parseFlags: string flag with space-separated value', () => {
  const f = parseFlags(['--base', 'develop'], { string: ['base'] });
  assert.strictEqual(f.base, 'develop');
});

test('parseFlags: string flag with equals-separated value', () => {
  const f = parseFlags(['--base=develop'], { string: ['base'] });
  assert.strictEqual(f.base, 'develop');
});

test('parseFlags: array flag accepts multiple values', () => {
  const f = parseFlags(
    ['--reviewer', 'alice', '--reviewer', 'bob'],
    { array: ['reviewer'] }
  );
  assert.deepStrictEqual(f.reviewer, ['alice', 'bob']);
});

test('parseFlags: short alias', () => {
  const f = parseFlags(['-d'], { boolean: ['draft'], aliases: { d: 'draft' } });
  assert.strictEqual(f.draft, true);
});

test('humaniseBranchName: strips prefix and replaces separators', () => {
  assert.strictEqual(humaniseBranchName('feature/JIRA-123-add-login'), 'JIRA 123 add login');
  assert.strictEqual(humaniseBranchName('fix/the_bug'), 'the bug');
});

test('extractTicket: pulls ticket id from branch', () => {
  assert.strictEqual(extractTicket('feature/JIRA-123-add-login', '[A-Z]+-\\d+'), 'JIRA-123');
  assert.strictEqual(extractTicket('feature/no-ticket-here', '[A-Z]+-\\d+'), null);
});

test('extractTicket: returns null for missing pattern', () => {
  assert.strictEqual(extractTicket('feature/x', null), null);
});

test('splitCommand: simple command', () => {
  assert.deepStrictEqual(splitCommand('npm run lint'), ['npm', 'run', 'lint']);
});

test('splitCommand: handles quoted args', () => {
  assert.deepStrictEqual(
    splitCommand('echo "hello world"'),
    ['echo', 'hello world']
  );
});
