const fs = require('fs');
const path = require('path');

/**
 * OpenClaw adapter — isolated coupling to OpenClaw internals.
 * All OpenClaw internal paths live here. When OpenClaw provides
 * a proper API, swap this adapter.
 */

function createOpenClawAdapter(openclawDir, sessionKey) {
  const sessionsDir = path.join(openclawDir, 'agents', 'main', 'sessions');
  const sessionsPath = path.join(sessionsDir, 'sessions.json');

  function safeReadJson(filePath) {
    try {
      return JSON.parse(fs.readFileSync(filePath, 'utf8'));
    } catch {
      return null;
    }
  }

  function getActiveSession() {
    const sessions = safeReadJson(sessionsPath);
    if (!sessions || typeof sessions !== 'object') return null;

    if (sessionKey && sessions[sessionKey]) {
      return { key: sessionKey, ...sessions[sessionKey] };
    }

    // Auto-detect: find most recently updated session
    let latest = null;
    let latestTime = 0;

    for (const [key, session] of Object.entries(sessions)) {
      if (!session || typeof session !== 'object' || !session.sessionId) continue;
      const updated = typeof session.updatedAt === 'number'
        ? session.updatedAt
        : new Date(session.updatedAt || 0).getTime();
      if (updated > latestTime) {
        latestTime = updated;
        latest = { key, ...session };
      }
    }

    return latest;
  }

  /**
   * Context window sizes by model. Extend as needed.
   */
  const CONTEXT_WINDOWS = {
    'claude-opus-4-6': 1000000,
    'claude-sonnet-4-5': 1000000,
    'claude-sonnet-4-6': 1000000,
    'claude-haiku-4-5': 200000,
  };

  function getSessionInfo() {
    const session = getActiveSession();
    if (!session) {
      return { id: null, model: null, contextWindow: null, startedAt: null, updatedAt: null };
    }

    const model = session.model || null;
    const contextWindow = model ? (CONTEXT_WINDOWS[model] || 200000) : null;

    return {
      id: session.sessionId || null,
      model,
      contextWindow,
      startedAt: session.createdAt || session.startedAt || null,
      updatedAt: session.updatedAt || null
    };
  }

  function _readJsonl(sessionId) {
    if (!sessionId) return [];
    const jsonlPath = path.join(sessionsDir, `${sessionId}.jsonl`);
    try {
      const content = fs.readFileSync(jsonlPath, 'utf8');
      const lines = content.trim().split('\n');
      const entries = [];
      for (const line of lines) {
        if (!line.trim()) continue;
        try { entries.push(JSON.parse(line)); } catch {}
      }
      return entries;
    } catch {
      return [];
    }
  }

  function getTokenUsage() {
    const session = getActiveSession();
    if (!session) {
      return { used: 0, percentage: 0, zone: 'green', breakdown: { input: 0, cacheRead: 0, cacheWrite: 0, output: 0 } };
    }

    const entries = _readJsonl(session.sessionId);
    let input = 0, cacheRead = 0, cacheWrite = 0, output = 0;

    // Use the LATEST message's usage — each turn reports what was sent to the model
    for (const entry of entries) {
      const usage = entry.message?.usage || entry.usage;
      if (usage) {
        input = usage.input || usage.input_tokens || 0;
        cacheRead = usage.cacheRead || usage.cache_read_input_tokens || 0;
        cacheWrite = usage.cacheWrite || usage.cache_creation_input_tokens || 0;
        output = usage.output || usage.output_tokens || 0;
      }
    }

    const contextWindow = getSessionInfo().contextWindow || 200000;
    const used = input + cacheRead + cacheWrite + output;
    const percentage = contextWindow > 0 ? (used / contextWindow) * 100 : 0;

    let zone = 'green';
    if (percentage >= 50) zone = 'red';
    else if (percentage >= 40) zone = 'orange';
    else if (percentage >= 25) zone = 'yellow';

    return {
      used,
      percentage: Math.round(percentage * 10) / 10,
      zone,
      breakdown: { input, cacheRead, cacheWrite, output }
    };
  }

  function getMessageStats() {
    const session = getActiveSession();
    if (!session) return { userMessages: 0, assistantMessages: 0, toolCalls: 0 };

    const entries = _readJsonl(session.sessionId);
    let userMessages = 0, assistantMessages = 0, toolCalls = 0;

    for (const entry of entries) {
      if (entry.type === 'message' && entry.message) {
        const role = entry.message.role;
        if (role === 'user') userMessages++;
        else if (role === 'assistant') assistantMessages++;

        // Count tool_use blocks
        if (Array.isArray(entry.message.content)) {
          for (const block of entry.message.content) {
            if (block.type === 'tool_use') toolCalls++;
          }
        }
      }
    }

    return { userMessages, assistantMessages, toolCalls };
  }

  return { getSessionInfo, getTokenUsage, getMessageStats };
}

module.exports = { createOpenClawAdapter };
