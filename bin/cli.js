#!/usr/bin/env node

const path = require('path');
const os = require('os');
const { createServer } = require('../lib/server');

function parseArgs(argv) {
  const args = {};
  for (let i = 2; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--port' && argv[i + 1]) {
      args.port = parseInt(argv[i + 1], 10);
      i++;
    } else if (arg === '--workspace' && argv[i + 1]) {
      args.workspace = argv[i + 1];
      i++;
    } else if (arg === '--openclaw-dir' && argv[i + 1]) {
      args.openclawDir = argv[i + 1];
      i++;
    } else if (arg === '--session-key' && argv[i + 1]) {
      args.sessionKey = argv[i + 1];
      i++;
    } else if (arg === '--help' || arg === '-h') {
      args.help = true;
    }
  }
  return args;
}

function printHelp() {
  console.log(`
buffer-dashboard — Real-time dashboard for OpenClaw agents

Usage:
  buffer-dashboard [options]

Options:
  --port <number>          Port to listen on (default: 8111, env: PORT)
  --workspace <path>       Workspace directory (default: ~/.openclaw/workspace, env: OPENCLAW_WORKSPACE)
  --openclaw-dir <path>    OpenClaw directory (default: ~/.openclaw, env: OPENCLAW_DIR)
  --session-key <key>      Session key to monitor (default: auto-detect, env: SESSION_KEY)
  -h, --help               Show this help message
`);
}

const args = parseArgs(process.argv);

if (args.help) {
  printHelp();
  process.exit(0);
}

const homeDir = os.homedir();
const config = {
  port: args.port || parseInt(process.env.PORT, 10) || 8111,
  workspaceDir: args.workspace || process.env.OPENCLAW_WORKSPACE || path.join(homeDir, '.openclaw', 'workspace'),
  openclawDir: args.openclawDir || process.env.OPENCLAW_DIR || path.join(homeDir, '.openclaw'),
  sessionKey: args.sessionKey || process.env.SESSION_KEY || null
};

const server = createServer(config);

server.start().catch((err) => {
  console.error(`Failed to start: ${err.message}`);
  process.exit(1);
});

process.on('SIGINT', () => {
  server.stop().then(() => process.exit(0));
});
process.on('SIGTERM', () => {
  server.stop().then(() => process.exit(0));
});
