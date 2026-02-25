const http = require('http');
const fs = require('fs');
const path = require('path');
const { createWorkspaceAdapter } = require('./adapters/workspace');
const { createOpenClawAdapter } = require('./adapters/openclaw');
const { createStatusRoute } = require('./routes/status');
const { createHandoffRoute } = require('./routes/handoff');

function createServer(config) {
  const {
    port = 8111,
    workspaceDir,
    openclawDir,
    sessionKey
  } = config;

  const workspaceAdapter = createWorkspaceAdapter(workspaceDir);
  const openclawAdapter = createOpenClawAdapter(openclawDir, sessionKey);

  const statusHandler = createStatusRoute(workspaceAdapter, openclawAdapter);
  const handoffHandler = createHandoffRoute(workspaceAdapter);

  const htmlPath = path.join(__dirname, '..', 'public', 'index.html');

  const server = http.createServer((req, res) => {
    const url = new URL(req.url, `http://${req.headers.host}`);
    const pathname = url.pathname;

    if (pathname === '/' && req.method === 'GET') {
      try {
        const html = fs.readFileSync(htmlPath, 'utf8');
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(html);
      } catch (err) {
        res.writeHead(500, { 'Content-Type': 'text/plain' });
        res.end('Dashboard HTML not found');
      }
    } else if (pathname === '/api/status' && req.method === 'GET') {
      try {
        statusHandler(req, res);
      } catch (err) {
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Internal error reading status' }));
      }
    } else if (pathname === '/api/handoff' && req.method === 'GET') {
      try {
        handoffHandler(req, res);
      } catch (err) {
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Internal error reading handoff' }));
      }
    } else {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('Not Found');
    }
  });

  return {
    start() {
      return new Promise((resolve, reject) => {
        server.listen(port, () => {
          console.log(`Buffer Dashboard running at http://localhost:${port}`);
          console.log(`  Workspace: ${workspaceDir}`);
          console.log(`  OpenClaw:  ${openclawDir}`);
          resolve(server);
        });
        server.on('error', reject);
      });
    },
    stop() {
      return new Promise((resolve) => {
        server.close(resolve);
      });
    }
  };
}

module.exports = { createServer };
