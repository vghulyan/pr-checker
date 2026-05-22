/**
 * Config loading. Three sources, merged in order (later wins):
 *   1. Built-in defaults
 *   2. ~/.prrc.json   (global / user-level defaults)
 *   3. <repoRoot>/.prrc.json  (per-repo)
 *
 * No fancy schema validation — we just trust the JSON. If you typo a key,
 * the relevant feature silently falls back to the default. That's the trade
 * for keeping this dependency-free.
 */

const fs = require('fs');
const path = require('path');
const os = require('os');

const DEFAULTS = {
  baseBranch: 'main',
  checks: {},
  push: { autoPush: true, setUpstream: true },
  pr: {
    draft: false,
    openInBrowser: true,
    templatePath: '.github/pull_request_template.md',
    titleFromBranch: true,
    ticketPattern: '[A-Z]+-\\d+',
    ticketUrlTemplate: null
  },
  reviewers: { default: [], byPath: {} },
  labels: { default: [], byBranchPrefix: {} }
};

function loadConfig(cwd) {
  let merged = clone(DEFAULTS);

  const global = readJsonIfExists(path.join(os.homedir(), '.prrc.json'));
  if (global) merged = deepMerge(merged, global);

  const repoRoot = findRepoRoot(cwd);
  if (repoRoot) {
    const repoConfig = readJsonIfExists(path.join(repoRoot, '.prrc.json'));
    if (repoConfig) merged = deepMerge(merged, repoConfig);
  }

  return merged;
}

function readJsonIfExists(file) {
  try {
    if (!fs.existsSync(file)) return null;
    const text = fs.readFileSync(file, 'utf8');
    return JSON.parse(text);
  } catch (err) {
    console.error(`! Failed to read ${file}: ${err.message}`);
    return null;
  }
}

function findRepoRoot(start) {
  let dir = start;
  while (true) {
    if (fs.existsSync(path.join(dir, '.git'))) return dir;
    const parent = path.dirname(dir);
    if (parent === dir) return null;
    dir = parent;
  }
}

function clone(v) {
  return JSON.parse(JSON.stringify(v));
}

function deepMerge(a, b) {
  if (!isObject(a) || !isObject(b)) return b;
  const out = { ...a };
  for (const k of Object.keys(b)) {
    if (isObject(a[k]) && isObject(b[k])) {
      out[k] = deepMerge(a[k], b[k]);
    } else {
      out[k] = b[k];
    }
  }
  return out;
}

function isObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v);
}

module.exports = { loadConfig, findRepoRoot };
