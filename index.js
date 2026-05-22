/**
 * src/index.js — command router.
 *
 * Parses the top-level subcommand and dispatches. Keeping this lean so it's
 * easy to add new commands later (e.g. `pr status`, `pr ready`, `pr sync`).
 */

const create = require('./commands/create');
const help = require('./commands/help');
const doctor = require('./commands/doctor');
const init = require('./commands/init');
const version = require('./commands/version');

const COMMANDS = {
  create,
  c: create,           // shorthand
  '': create,          // default: bare `pr` runs `pr create`
  help,
  '--help': help,
  '-h': help,
  doctor,
  init,
  version,
  '--version': version,
  '-v': version,
};

async function run(argv) {
  const [cmd = '', ...rest] = argv;
  const handler = COMMANDS[cmd];

  if (!handler) {
    console.error(`Unknown command: ${cmd}`);
    console.error(`Run "pr help" to see available commands.`);
    process.exit(1);
  }

  await handler(rest);
}

module.exports = { run };
