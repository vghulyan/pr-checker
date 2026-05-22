/**
 * Run the configured checks in sequence. Fail fast — if any check exits
 * non-zero, we stop and surface that error.
 *
 * Each check value can be:
 *   - a string ("npm run lint")  → split on spaces, run as cmd + args
 *   - null                       → skip silently
 *   - undefined                  → skip silently
 *
 * On Windows we rely on shell:true in the spawner to find .cmd shims for
 * npm/yarn/pnpm. Don't quote things weirdly in your config and you'll be
 * fine on all platforms.
 */

const { run } = require('./shell');

const DIM = '\x1b[2m';
const GREEN = '\x1b[32m';
const RED = '\x1b[31m';
const RESET = '\x1b[0m';

const CANONICAL_ORDER = ['lint', 'typecheck', 'test', 'build'];

async function runChecks(checks, opts = {}) {
  // Run in a stable, predictable order. Anything not in CANONICAL_ORDER runs after.
  const keys = [
    ...CANONICAL_ORDER.filter((k) => k in checks),
    ...Object.keys(checks).filter((k) => !CANONICAL_ORDER.includes(k))
  ];

  for (const key of keys) {
    const cmdString = checks[key];
    if (!cmdString) {
      console.log(`  ${DIM}- ${key}: skipped${RESET}`);
      continue;
    }

    process.stdout.write(`  - ${key}: ${DIM}${cmdString}${RESET} ... `);
    if (opts.dryRun) {
      console.log(`${DIM}[dry-run]${RESET}`);
      continue;
    }

    const [cmd, ...args] = splitCommand(cmdString);
    try {
      // We swap to runQuiet here to keep the output clean unless something fails.
      // If a check is failing, we want the full output — re-run loud.
      const { runQuiet } = require('./shell');
      await runQuiet(cmd, args);
      console.log(`${GREEN}ok${RESET}`);
    } catch (err) {
      console.log(`${RED}FAILED${RESET}\n`);
      if (err.stdout) process.stdout.write(err.stdout);
      if (err.stderr) process.stderr.write(err.stderr);
      throw new Error(`Check "${key}" failed: ${cmdString}`);
    }
  }
}

/**
 * Split a command string into [cmd, ...args].
 * Naive but works for the common cases (no nested quotes).
 */
function splitCommand(s) {
  const parts = [];
  let current = '';
  let inQuote = null;
  for (const ch of s) {
    if (inQuote) {
      if (ch === inQuote) inQuote = null;
      else current += ch;
    } else if (ch === '"' || ch === "'") {
      inQuote = ch;
    } else if (ch === ' ') {
      if (current) { parts.push(current); current = ''; }
    } else {
      current += ch;
    }
  }
  if (current) parts.push(current);
  return parts;
}

module.exports = { runChecks, splitCommand };
