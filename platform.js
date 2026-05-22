/**
 * Detect what OS and shell we're running on.
 * Used by `pr doctor` and for any platform-specific behaviour later.
 */

function detectPlatform() {
  let os;
  switch (process.platform) {
    case 'darwin': os = 'macOS'; break;
    case 'win32': os = 'Windows'; break;
    case 'linux': os = 'Linux'; break;
    default: os = process.platform;
  }

  // Best-effort shell detection. Not perfect — PowerShell vs cmd is the main
  // distinction that matters on Windows, and on Unix-likes we just take $SHELL.
  let shell;
  if (process.platform === 'win32') {
    // PSModulePath is set in PowerShell sessions; PROMPT is typical of cmd.
    if (process.env.PSModulePath && process.env.PSModulePath.includes('WindowsPowerShell')) {
      shell = 'PowerShell';
    } else if (process.env.PSModulePath) {
      shell = 'PowerShell Core';
    } else {
      shell = 'cmd';
    }
  } else {
    shell = path.basename(process.env.SHELL || 'sh');
  }

  return { os, shell };
}

const path = require('path');

module.exports = { detectPlatform };
