/**
 * Print version from package.json.
 */

const path = require('path');
const pkg = require(path.join(__dirname, '..', '..', 'package.json'));

module.exports = function version() {
  console.log(`pr v${pkg.version}`);
};
