/**
 * Antigravity Companion Bridge Server (Zero-dependency Node.js)
 *
 * Receives JSON packets forwarded from the Android/iOS Companion App
 * (which talks to Huawei Watch Fit 4 via Huawei Wear Engine P2P) and
 * relays them to your Antigravity workflow / SDK / CLI webhook.
 *
 * Usage:
 *   PORT=8787 BRIDGE_TOKEN=secret node server.js
 */

const http = require('http');

const PORT = Number(process.env.PORT || 8787);
const BRIDGE_TOKEN = process.env.BRIDGE_TOKEN || '';

const state = {
  session: {
    id: 'sess-01',
    model: 'Gemini Neon',
    status: 'running',
    summary: 'Refactoring auth middleware'
  },
  approvals: [
    {
      id: 'apr-101',
      tool: 'run_command',
      command: 'npm test -- --watch=false',
      risk: 'low',
      timestamp: 'Baru saja'
    }
  ],
  tasks: [
    { id: 'tsk-1', title: 'Build Watch Fit 4 UI', agent: 'Orchestrator', progress: 82, status: 'running' },
    { id: 'tsk-2', title: 'Audit Firestore Rules', agent: 'Subagent', progress: 100, status: 'done' }
  ],
  eventLog: []
};

function sendJson(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(body));
}

function isAuthorized(req) {
  if (!BRIDGE_TOKEN) return true;
  const auth = req.headers.authorization || '';
  return auth === `Bearer ${BRIDGE_TOKEN}`;
}

const server = http.createServer((req, res) => {
  if (!isAuthorized(req)) {
    return sendJson(res, 401, { error: 'Unauthorized' });
  }

  if (req.method === 'GET' && req.url === '/api/watch/state') {
    return sendJson(res, 200, {
      v: 1,
      type: 'STATE_SYNC',
      ts: Date.now(),
      session: state.session,
      approvals: state.approvals,
      tasks: state.tasks
    });
  }

  if (req.method === 'POST' && req.url === '/api/watch/packet') {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 65536) req.destroy();
    });
    req.on('end', () => {
      try {
        const packet = JSON.parse(raw || '{}');
        state.eventLog.unshift({ receivedAt: new Date().toISOString(), packet });
        state.eventLog = state.eventLog.slice(0, 50);

        if (packet.type === 'APPROVAL_DECISION') {
          state.approvals = state.approvals.filter((a) => a.id !== packet.id);
          // Hook point: forward approval decision to Antigravity SDK / CLI hook
        } else if (packet.type === 'TASK_ACTION') {
          const target = state.tasks.find((t) => t.id === packet.id);
          if (target) {
            target.status = packet.action === 'pause' ? 'paused' : 'running';
          }
        } else if (packet.type === 'QUICK_PROMPT') {
          state.session.summary = `Prompt: ${packet.prompt}`;
          // Hook point: invoke `agy` CLI or Antigravity Python SDK here
        }

        return sendJson(res, 200, { ok: true, type: 'PONG', ts: Date.now(), state });
      } catch (err) {
        return sendJson(res, 400, { error: 'Invalid JSON packet' });
      }
    });
    return;
  }

  sendJson(res, 404, { error: 'Not Found' });
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`[Antigravity Bridge] Listening on http://127.0.0.1:${PORT}`);
});
