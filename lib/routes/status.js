/**
 * GET /api/status — returns complete dashboard state.
 */

function createStatusRoute(workspaceAdapter, openclawAdapter) {
  return function handleStatus(req, res) {
    const session = openclawAdapter.getSessionInfo();
    const context = openclawAdapter.getTokenUsage();
    const live = workspaceAdapter.getLiveSession();
    const handoff = workspaceAdapter.getHandoff();
    const handoffScratch = workspaceAdapter.getHandoffScratch();
    const boot = workspaceAdapter.getBootPayload();
    const stats = openclawAdapter.getMessageStats();

    const body = {
      session,
      context,
      live: {
        focus: live.focus,
        topics: live.topics,
        decisions: live.decisions,
        outcomes: live.outcomes,
        updatedAt: live.updatedAt
      },
      handoff: {
        currentWork: handoff.currentWork || null,
        stoppingPoint: handoff.stoppingPoint || null,
        nextSteps: handoff.nextSteps || [],
        openQuestions: handoff.openQuestions || 0,
        size: handoff.size || 0,
        modifiedAt: handoff.modifiedAt
      },
      handoffScratch: {
        content: handoffScratch.content,
        modifiedAt: handoffScratch.modifiedAt
      },
      boot,
      stats
    };

    res.writeHead(200, {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-cache'
    });
    res.end(JSON.stringify(body));
  };
}

module.exports = { createStatusRoute };
