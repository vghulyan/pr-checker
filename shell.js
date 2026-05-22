/**
 * Cross-platform process spawning.
 *
 * The tricky bit: on Windows, executables like `gh`, `npm`, `git` may be
 * `.exe`, `.cmd`, `.bat`, or `.ps1`. Node's spawn() with `shell: true`
 * handles this correctly across all platforms, at the cost of a slight
 * security implication if you ever pass user-controlled strings as args
 * (we don't — everything here is from config files or git).
 *
 * Exports:
 *   run(cmd, args, opts)       — inherits stdio, throws on non-zero exit
 *   runQuiet(cmd, args, opts)  — captures stdout/stderr, throws on non-zero
 *   which(cmd)                 — returns path if found in PATH, else null
 */

const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

const IS_WINDOWS = process.platform === 'win32';

function run(cmd, args = [], opts = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, {
      stdio: 'inherit',
      shell: IS_WINDOWS, // needed for .cmd / .bat / .ps1 on Windows
      ...opts,
    });

    child.on('error', reject);
    child.on('close', (code) => {
      if (code === 0) resolve({ code });
      else reject(new Error(`${cmd} ${args.join(' ')} exited with code ${code}`));
    });
  });
}

function runQuiet(cmd, args = [], opts = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, {
      stdio: ['ignore', 'pipe', 'pipe'],
      shell: IS_WINDOWS,
      ...opts,
    });

    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (d) => { stdout += d.toString(); });
    child.stderr.on('data', (d) => { stderr += d.toString(); });

    child.on('error', reject);
    child.on('close', (code) => {
      if (code === 0) resolve({ code, stdout, stderr });
      else {
        const err = new Error(`${cmd} ${args.join(' ')} exited with code ${code}`);
        err.stdout = stdout;
        err.stderr = stderr;
        err.code = code;
        reject(err);
      }
    });
  });
}

/**
 * Locate an executable in PATH. Returns full path or null.
 * Manual implementation so we don't add a `which` dependency.
 */
async function which(cmd) {
  const pathEnv = process.env.PATH || '';
  const sep = IS_WINDOWS ? ';' : ':';
  const exts = IS_WINDOWS
    ? (process.env.PATHEXT || '.EXE;.CMD;.BAT;.COM').split(';')
    : [''];

  const dirs = pathEnv.split(sep);
  for (const dir of dirs) {
    if (!dir) continue;
    for (const ext of exts) {
      const full = path.join(dir, cmd + ext);
      try {
        const stat = fs.statSync(full);
        if (stat.isFile()) return full;
      } catch {
        // not found, keep looking
      }
    }
  }
  return null;
}

module.exports = { run, runQuiet, which, IS_WINDOWS };
