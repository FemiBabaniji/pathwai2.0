import { buildMipadControlPlaneProof } from "@/lib/accelerator/mipad/control-plane-proof";

void main();

async function main() {
  const proof = await buildMipadControlPlaneProof();
  const events = proof.mcpTimeline.events as Array<{ summary: string; childLatch: string | null }>;

  process.stdout.write(`<!doctype html>
<html>
<head>
  <meta charset="utf-8">
  <title>Accelerator Control Primitive Operator Flow</title>
  <style>
    * { box-sizing: border-box; min-width: 0; overflow-wrap: anywhere; }
    html, body { margin: 0; max-width: 100%; overflow-x: hidden; }
    body { font-family: Inter, Arial, sans-serif; background: #f7f8f4; color: #172019; }
    main { width: min(1120px, 100%); margin: 0 auto; padding: 32px 18px; }
    section { border-top: 1px solid #d7dccf; padding: 22px 0; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 12px; }
    .tile { border: 1px solid #cbd2c3; border-radius: 8px; padding: 14px; background: white; }
    code { font-size: 12px; white-space: normal; }
  </style>
</head>
<body>
  <main>
    <h1>Accelerator Control Primitive Operator Flow</h1>
    <p>Operator opens Accelerator workspace and manages ${proof.portal.portalSlug} through headless control primitives.</p>
    <section class="grid">
      <article class="tile"><strong>Fixture portal</strong><br><code>${proof.portal.portalId}</code></article>
      <article class="tile"><strong>Primary object</strong><br>${proof.portal.primaryObjectClass}</article>
      <article class="tile"><strong>Request</strong><br><code>${proof.request.requestId}</code></article>
      <article class="tile"><strong>Status</strong><br>${proof.request.completionStatus}</article>
    </section>
    <section>
      <h2>Primitive Chain</h2>
      <ol>
        <li>release graph bound: ${proof.releaseGraph.releaseGraphId}</li>
        <li>request block sequence created</li>
        <li>request dispatched</li>
        <li>member response captured: ${proof.request.sourceEventId}</li>
        <li>completion evaluated: ${proof.request.nextAction}</li>
        <li>projection outbox materialized: ${proof.projection.materializedCount}</li>
        <li>runtime snapshot read: ${proof.runtimeSnapshot.transitionCount} transition</li>
        <li>MCP/AI timeline retrieved</li>
      </ol>
    </section>
    <section>
      <h2>AI/MCP Inspection Panel</h2>
      <p>Scoped context cites request ID, source event ID, primitive run ID, and release ID.</p>
      <ul>
        ${events.map((event) => `<li>${event.summary} <code>${event.childLatch ?? ""}</code></li>`).join("")}
      </ul>
    </section>
  </main>
</body>
</html>`);
}
