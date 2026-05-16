import pino from 'pino';
import { Writable } from 'node:stream';
import { platform } from 'node:os';
import { execSync } from 'node:child_process';

// On Windows, pino.destination(2) writes raw bytes to fd 2, which
// Windows cmd.exe / PowerShell may misinterpret as GBK instead of UTF-8,
// causing Chinese text to garbled. We work around this by:
// 1. Setting the console code page to UTF-8
// 2. Using a proper Node.js stream instead of a raw file descriptor
if (platform() === 'win32') {
  try {
    execSync('chcp 65001', { stdio: 'ignore' });
  } catch {
    // may already be UTF-8 (Windows Terminal, VS Code terminal)
  }
}

const verbose = process.argv.includes('--verbose') || process.argv.includes('-v');
const level = process.env.LOG_LEVEL || (verbose ? 'info' : 'silent');

// Use a Node.js Writable stream to stderr instead of pino.destination(2).
// This routes output through Node's stream layer which preserves UTF-8
// encoding and plays better with pipe-based consumers like pino-pretty.
const dest = new Writable({
  write(chunk: Buffer, _encoding: string, callback: (error?: Error | null) => void) {
    process.stderr.write(chunk, callback);
  },
  final(callback: (error?: Error | null) => void) {
    // Don't close stderr — it's shared with other consumers
    callback();
  },
});

export const logger = pino(
  {
    level,
    name: 'mercury',
  },
  dest,
);