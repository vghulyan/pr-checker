#!/usr/bin/env node
/**
 * pr — the entry point.
 *
 * Cross-platform: this file is invoked as `pr` on macOS/Linux (via the shebang)
 * and as `pr.cmd` / `pr.ps1` on Windows (npm generates those shims automatically
 * when you `npm link` or install the package). On all platforms, npm/Node take
 * care of dispatch — you just type `pr <command>` and it works.
 */

const { run } = require('../src/index');

run(process.argv.slice(2)).catch((err) => {
  // Top-level error handler. Anything that bubbles up to here is unexpected.
  console.error('\n\x1b[31m✖ pr failed:\x1b[0m', err.message);
  if (process.env.PR_DEBUG) {
    console.error(err.stack);
  } else {
    console.error('  (set PR_DEBUG=1 for full stack trace)');
  }
  process.exit(1);
});
