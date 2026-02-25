const fs = require('fs');
const path = require('path');

/**
 * Workspace adapter — reads workspace files directly.
 * Stable, low coupling. All paths relative to the workspace root.
 */

function createWorkspaceAdapter(workspaceDir) {
  function safeStat(filePath) {
    try {
      return fs.statSync(filePath);
    } catch {
      return null;
    }
  }

  function safeReadFile(filePath) {
    try {
      return fs.readFileSync(filePath, 'utf8');
    } catch {
      return null;
    }
  }

  function safeReadJson(filePath) {
    try {
      const raw = fs.readFileSync(filePath, 'utf8');
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }

  function getHandoff() {
    const filePath = path.join(workspaceDir, 'HANDOFF.md');
    const content = safeReadFile(filePath);
    const stat = safeStat(filePath);

    if (!content || !stat) {
      return { content: null, modifiedAt: null, size: 0 };
    }

    // Parse structured fields from HANDOFF.md
    let currentWork = null;
    let stoppingPoint = null;
    const nextSteps = [];
    let openQuestions = 0;

    const lines = content.split('\n');
    let currentSection = null;

    for (const line of lines) {
      const headerMatch = line.match(/^##\s+(.+)/);
      if (headerMatch) {
        currentSection = headerMatch[1].toLowerCase().trim();
        continue;
      }

      const trimmed = line.trim();
      if (!trimmed) continue;

      if (currentSection && currentSection.includes('current work')) {
        if (!trimmed.startsWith('#') && !currentWork) {
          currentWork = trimmed.replace(/^[-*]\s*/, '');
        }
      } else if (currentSection && currentSection.includes('stopping point')) {
        if (!trimmed.startsWith('#') && !stoppingPoint) {
          stoppingPoint = trimmed.replace(/^[-*]\s*/, '');
        }
      } else if (currentSection && currentSection.includes('next step')) {
        if (trimmed.startsWith('-') || trimmed.startsWith('*')) {
          nextSteps.push(trimmed.replace(/^[-*]\s*/, ''));
        }
      } else if (currentSection && currentSection.includes('open question')) {
        if (trimmed.startsWith('-') || trimmed.startsWith('*')) {
          openQuestions++;
        }
      }
    }

    return {
      content,
      currentWork,
      stoppingPoint,
      nextSteps,
      openQuestions,
      size: Buffer.byteLength(content, 'utf8'),
      modifiedAt: stat.mtime.toISOString()
    };
  }

  function getHandoffScratch() {
    const filePath = path.join(workspaceDir, 'scratch', 'handoff-scratch.md');
    const content = safeReadFile(filePath);
    const stat = safeStat(filePath);

    if (!content || !stat) {
      return { content: null, modifiedAt: null };
    }

    return {
      content,
      modifiedAt: stat.mtime.toISOString()
    };
  }

  function getLiveSession() {
    const filePath = path.join(workspaceDir, 'scratch', 'live-session.json');
    const data = safeReadJson(filePath);
    const stat = safeStat(filePath);

    if (!data) {
      return {
        focus: null,
        topics: [],
        decisions: [],
        outcomes: [],
        updatedAt: null,
        sessionId: null
      };
    }

    return {
      sessionId: data.sessionId || null,
      focus: data.focus || null,
      topics: Array.isArray(data.topics) ? data.topics : [],
      decisions: Array.isArray(data.decisions) ? data.decisions : [],
      outcomes: Array.isArray(data.outcomes) ? data.outcomes : [],
      updatedAt: data.updatedAt || (stat ? stat.mtime.toISOString() : null)
    };
  }

  function getBootPayload() {
    const bootFiles = [
      { name: 'AGENTS.md', limit: 4000 },
      { name: 'HANDOFF.md', limit: 3000 },
      { name: 'MEMORY.md', limit: 2000 },
      { name: 'CLAUDE.md', limit: 5000 },
      { name: 'README.md', limit: 3000 }
    ];

    const files = [];
    let total = 0;

    for (const { name, limit } of bootFiles) {
      const filePath = path.join(workspaceDir, name);
      const stat = safeStat(filePath);
      if (stat) {
        const size = stat.size;
        total += size;
        files.push({ name, size, limit, over: size > limit });
      }
    }

    // Count memory files
    let memoryFiles = 0;
    const memoryDir = path.join(workspaceDir, 'memory');
    try {
      const entries = fs.readdirSync(memoryDir);
      memoryFiles = entries.filter(e => {
        try {
          return fs.statSync(path.join(memoryDir, e)).isFile();
        } catch {
          return false;
        }
      }).length;
    } catch {
      // memory dir may not exist
    }

    // Count skills
    let skills = 0;
    const skillsDir = path.join(workspaceDir, 'skills');
    try {
      const entries = fs.readdirSync(skillsDir);
      skills = entries.filter(e => {
        try {
          return fs.statSync(path.join(skillsDir, e)).isDirectory();
        } catch {
          return false;
        }
      }).length;
    } catch {
      // skills dir may not exist
    }

    return { files, total, memoryFiles, skills };
  }

  return {
    getHandoff,
    getHandoffScratch,
    getLiveSession,
    getBootPayload
  };
}

module.exports = { createWorkspaceAdapter };
