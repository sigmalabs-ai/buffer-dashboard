/**
 * GET /api/handoff — returns raw HANDOFF.md content.
 */

function createHandoffRoute(workspaceAdapter) {
  return function handleHandoff(req, res) {
    const handoff = workspaceAdapter.getHandoff();

    const body = {
      content: handoff.content || null,
      modifiedAt: handoff.modifiedAt || null
    };

    res.writeHead(200, {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-cache'
    });
    res.end(JSON.stringify(body));
  };
}

module.exports = { createHandoffRoute };
