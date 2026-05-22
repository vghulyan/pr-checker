/**
 * Minimal argument parser. We avoid pulling in yargs/minimist/commander
 * to keep this dependency-free and easy to audit.
 *
 * Supports:
 *   --flag           → flags.flag = true
 *   --key value      → flags.key = "value"
 *   --key=value      → flags.key = "value"
 *   -k               → expanded via spec.aliases
 *
 * The spec lets the caller declare which flags are booleans (no value follows),
 * which take strings, and which can be repeated to build an array.
 */

function parseFlags(argv, spec = {}) {
  const booleans = new Set(spec.boolean || []);
  const strings = new Set(spec.string || []);
  const arrays = new Set(spec.array || []);
  const aliases = spec.aliases || {};

  const flags = {};
  const positional = [];

  for (let i = 0; i < argv.length; i++) {
    let arg = argv[i];

    if (arg.startsWith('--')) {
      let key = arg.slice(2);
      let value;
      if (key.includes('=')) {
        [key, value] = splitOnce(key, '=');
      }

      if (booleans.has(key)) {
        flags[key] = true;
      } else if (strings.has(key) || arrays.has(key)) {
        if (value === undefined) value = argv[++i];
        if (arrays.has(key)) {
          flags[key] = flags[key] || [];
          flags[key].push(value);
        } else {
          flags[key] = value;
        }
      } else {
        // Unknown long flag — assume boolean to be lenient.
        flags[key] = value === undefined ? true : value;
      }
    } else if (arg.startsWith('-') && arg.length > 1) {
      // Short flag(s). Could be combined like -abc, but we keep it simple.
      const shortKey = arg.slice(1);
      const longKey = aliases[shortKey] || shortKey;
      if (booleans.has(longKey)) {
        flags[longKey] = true;
      } else if (strings.has(longKey) || arrays.has(longKey)) {
        const value = argv[++i];
        if (arrays.has(longKey)) {
          flags[longKey] = flags[longKey] || [];
          flags[longKey].push(value);
        } else {
          flags[longKey] = value;
        }
      } else {
        flags[longKey] = true;
      }
    } else {
      positional.push(arg);
    }
  }

  flags._ = positional;
  return flags;
}

function splitOnce(s, sep) {
  const idx = s.indexOf(sep);
  if (idx === -1) return [s, undefined];
  return [s.slice(0, idx), s.slice(idx + 1)];
}

module.exports = { parseFlags };
