# BFN Founder Profile HTML Reference

This file preserves the user-provided HTML reference for the BFN founder-profile redesign.

Implementation note: use this as the canonical founder-facing profile reference while keeping existing live data, routing, controller behavior, and workspace paths intact.

```html
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>BFN — Amina Yusuf</title>
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;450;500;550&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet" />
<style>
  :root {
    --bg:            #FBFBFA;
    --surface:       #FFFFFF;
    --surface-alt:   #F6F5F2;
    --surface-hover: #F1F0EC;
    --ink:           #1B1B18;
    --ink-2:         #46443E;
    --ink-3:         #87857C;
    --ink-4:         #B6B3A8;
    --line:          rgba(27, 27, 24, 0.08);
    --line-2:        rgba(27, 27, 24, 0.14);
    --line-3:        rgba(27, 27, 24, 0.22);
    --ok:            #1F7A4D;
    --ok-soft:       #E5F1EA;
    --warn:          #B07300;
    --warn-soft:     #FBF3DF;
    --magic:         #5B3FCC;
    --magic-soft:    #F0EDFB;
    --radius:    6px;
    --radius-md: 8px;
    --radius-lg: 10px;
    --radius-xl: 14px;
  }
  * { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; }
  body {
    font-family: 'Inter', -apple-system, system-ui, sans-serif;
    font-feature-settings: 'cv11', 'ss01', 'ss03';
    -webkit-font-smoothing: antialiased;
    background: var(--bg);
    color: var(--ink);
    font-size: 13.5px;
    line-height: 1.55;
    letter-spacing: -0.005em;
  }
  .mono { font-family: 'JetBrains Mono', monospace; font-size: 12px; }
  button { font-family: inherit; font-size: inherit; cursor: pointer; }
  a { text-decoration: none; color: inherit; }

  /* TOP BAR */
  .top {
    display: flex; align-items: center; justify-content: space-between;
    padding: 12px 28px;
    border-bottom: 0.5px solid var(--line);
    background: var(--bg);
    position: sticky; top: 0; z-index: 5;
  }
  .top-l { display: flex; align-items: center; gap: 14px; min-width: 0; }
  .partner {
    display: inline-flex; align-items: center; gap: 8px;
    padding: 4px 10px;
    background: var(--surface);
    border: 0.5px solid var(--line);
    border-radius: var(--radius-md);
    font-size: 12px;
    color: var(--ink-2);
    font-weight: 500;
  }
  .partner .uoft { font-weight: 550; color: var(--ink); }
  .partner .div { width: 0.5px; height: 12px; background: var(--line-2); }
  .crumbs { display: flex; align-items: center; gap: 8px; font-size: 13px; color: var(--ink-3); }
  .crumbs .sep { color: var(--ink-4); }
  .crumbs .here { color: var(--ink); font-weight: 500; }
  .top-actions { display: flex; align-items: center; gap: 6px; }

  .btn {
    height: 30px; padding: 0 12px;
    font-size: 13px; font-weight: 450;
    color: var(--ink-2); background: var(--surface);
    border: 0.5px solid var(--line-2); border-radius: var(--radius);
    display: inline-flex; align-items: center; gap: 6px;
    box-shadow: 0 1px 0 rgba(27,27,24,0.02);
  }
  .btn:hover { background: var(--surface-hover); border-color: var(--line-3); color: var(--ink); }
  .btn-ghost { background: transparent; border-color: transparent; box-shadow: none; }
  .btn-ghost:hover { background: var(--surface-hover); color: var(--ink); }
  .btn-primary { background: var(--ink); border-color: var(--ink); color: #fff; }
  .btn-primary:hover { background: #000; }
  .btn-magic { color: var(--magic); }
  .btn-magic:hover { background: var(--magic-soft); border-color: rgba(91,63,204,0.25); color: var(--magic); }
  .btn .req-badge {
    margin-left: 4px; background: var(--ink); color: #fff;
    font-size: 10.5px; font-weight: 500;
    padding: 0 5px; border-radius: 9px; height: 14px;
    display: inline-flex; align-items: center;
    font-variant-numeric: tabular-nums;
  }
  .icon { width: 14px; height: 14px; stroke-width: 1.5; }

  /* PAGE */
  .page {
    max-width: 1100px;
    margin: 0 auto;
    padding: 28px 28px 80px;
    transition: filter 0.25s, transform 0.25s;
  }
  .page.layered { filter: blur(0.5px); }

  /* Hero (top of canvas, not a widget) */
  .hero {
    display: flex; align-items: flex-start; gap: 18px;
    margin-bottom: 28px;
  }
  .av-lg {
    width: 64px; height: 64px;
    border-radius: 14px;
    background: #EFE6D9;
    color: #6B4F20;
    display: grid; place-items: center;
    font-size: 22px; font-weight: 550;
    flex-shrink: 0;
    letter-spacing: -0.02em;
  }
  .hero-name {
    font-size: 22px; font-weight: 500;
    letter-spacing: -0.018em;
    margin: 0 0 3px;
    display: flex; align-items: center; gap: 10px;
  }
  .verified {
    display: inline-flex; align-items: center; gap: 4px;
    font-size: 11px;
    color: var(--ok);
    background: var(--ok-soft);
    padding: 2px 7px; border-radius: 999px;
    font-weight: 500;
  }
  .verified svg { width: 9px; height: 9px; stroke-width: 2.5; }
  .hero-role { font-size: 14px; color: var(--ink-2); margin: 0 0 10px; }
  .hero-meta {
    display: flex; align-items: center; gap: 12px;
    font-size: 12.5px; color: var(--ink-3);
    flex-wrap: wrap;
  }
  .hero-meta .item { display: inline-flex; align-items: center; gap: 5px; }
  .hero-meta .sep { color: var(--ink-4); }
  .stage-dot { width: 5px; height: 5px; border-radius: 50%; background: var(--warn); display: inline-block; }
  .stage-dot.live {
    background: var(--ok);
    box-shadow: 0 0 0 0 rgba(31,122,77,0.45);
    animation: dot-breathe 2.6s ease-in-out infinite;
  }
  @keyframes dot-breathe {
    0%, 100% { box-shadow: 0 0 0 0 rgba(31,122,77,0.45); }
    50%      { box-shadow: 0 0 0 4px rgba(31,122,77,0); }
  }

  /* ============ WIDGET SYSTEM ============ */
  .canvas {
    display: grid;
    grid-template-columns: repeat(6, 1fr);
    gap: 12px;
    grid-auto-rows: minmax(120px, auto);
  }

  .w {
    background: var(--surface);
    border: 0.5px solid var(--line);
    border-radius: var(--radius-lg);
    padding: 14px 16px;
    cursor: pointer;
    position: relative;
    transition: border-color 0.12s, transform 0.12s, box-shadow 0.12s;
    overflow: hidden;
    display: flex; flex-direction: column;
  }
  .w:hover {
    border-color: var(--line-3);
    box-shadow: 0 1px 2px rgba(27,27,24,0.04), 0 4px 12px rgba(27,27,24,0.04);
  }
  .w:hover .w-drill {
    color: var(--ink);
    background: var(--surface-alt);
  }

  .w-head {
    display: flex; align-items: center; justify-content: space-between;
    margin-bottom: 10px;
  }
  .w-head-l { display: flex; align-items: center; gap: 8px; min-width: 0; }
  .w-icon {
    width: 18px; height: 18px;
    color: var(--ink-3);
    display: grid; place-items: center;
    flex-shrink: 0;
  }
  .w-icon svg { width: 13px; height: 13px; stroke-width: 1.6; }
  .w-title {
    font-size: 11.5px;
    color: var(--ink-3);
    font-weight: 500;
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }
  .w-drill {
    width: 22px; height: 22px;
    border-radius: var(--radius);
    background: transparent;
    border: none;
    color: var(--ink-4);
    display: grid; place-items: center;
    transition: color 0.1s, background 0.1s;
  }
  .w-drill svg { width: 12px; height: 12px; stroke-width: 1.6; }

  .w-body { flex: 1; min-width: 0; }

  /* widget grid sizing */
  .w.span-6 { grid-column: span 6; }
  .w.span-4 { grid-column: span 4; }
  .w.span-3 { grid-column: span 3; }
  .w.span-2 { grid-column: span 2; }

  /* Widget content patterns */
  .w-headline {
    font-size: 16px;
    font-weight: 500;
    letter-spacing: -0.01em;
    margin: 0 0 4px;
  }
  .w-summary {
    font-size: 13px;
    color: var(--ink-2);
    line-height: 1.55;
    margin: 0;
  }
  .w-summary.muted { color: var(--ink-3); }

  /* Mini stat row */
  .w-stats {
    display: flex; gap: 18px;
    margin-top: 12px;
    padding-top: 12px;
    border-top: 0.5px solid var(--line);
  }
  .w-stat-l { font-size: 10.5px; color: var(--ink-3); letter-spacing: 0.04em; text-transform: uppercase; font-weight: 500; }
  .w-stat-v { font-size: 14px; color: var(--ink); font-weight: 500; margin-top: 2px; font-variant-numeric: tabular-nums; }

  /* Tag list */
  .w-tags { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 8px; }
  .w-tag {
    font-size: 11.5px;
    padding: 2px 7px;
    background: var(--surface-alt);
    border: 0.5px solid var(--line);
    border-radius: 4px;
    color: var(--ink-2);
  }

  /* Goal preview */
  .w-goals { display: flex; flex-direction: column; gap: 0; }
  .w-goal {
    display: grid; grid-template-columns: 16px 1fr auto;
    gap: 10px; padding: 8px 0;
    border-bottom: 0.5px solid var(--line);
    align-items: center;
  }
  .w-goal:last-child { border-bottom: none; }
  .w-goal-num { font-size: 11px; color: var(--ink-3); font-variant-numeric: tabular-nums; }
  .w-goal-text { font-size: 12.5px; color: var(--ink); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .w-goal-due { font-size: 11px; color: var(--ink-3); white-space: nowrap; }

  /* Doc preview */
  .w-docs { display: flex; flex-direction: column; gap: 0; }
  .w-doc {
    display: flex; align-items: center; gap: 10px;
    padding: 8px 0;
    border-bottom: 0.5px solid var(--line);
    font-size: 12.5px;
  }
  .w-doc:last-child { border-bottom: none; }
  .w-doc-icon { width: 22px; height: 22px; border-radius: 5px; background: var(--surface-alt); color: var(--ink-3); display: grid; place-items: center; flex-shrink: 0; }
  .w-doc-icon svg { width: 11px; height: 11px; }
  .w-doc-name { flex: 1; min-width: 0; color: var(--ink); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .w-doc-meta { font-size: 11px; color: var(--ink-3); }

  /* Lane (open to) */
  .w-lanes { display: flex; flex-direction: column; gap: 0; }
  .w-lane {
    display: grid; grid-template-columns: 18px 1fr auto;
    gap: 10px; padding: 9px 0;
    border-bottom: 0.5px solid var(--line);
    align-items: center;
  }
  .w-lane:last-child { border-bottom: none; }
  .w-lane svg.lane-i { width: 13px; height: 13px; color: var(--ink-3); stroke-width: 1.6; }
  .w-lane-name { font-size: 12.5px; color: var(--ink); }
  .w-lane-arrow { color: var(--ink-4); font-size: 12px; }

  /* Activity */
  .w-act { display: flex; flex-direction: column; gap: 0; }
  .w-act-row {
    display: grid; grid-template-columns: 12px 1fr auto;
    gap: 10px; padding: 7px 0;
    align-items: center;
    font-size: 12.5px;
  }
  .w-act-dot {
    width: 6px; height: 6px;
    border-radius: 50%;
    background: var(--ink-4);
    margin-left: 3px;
  }
  .w-act-dot.live { background: var(--ok); animation: dot-breathe 2.6s ease-in-out infinite; }
  .w-act-text { color: var(--ink-2); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .w-act-time { font-size: 11px; color: var(--ink-3); white-space: nowrap; }

  /* Bio widget */
  .w-bio {
    font-size: 14.5px;
    line-height: 1.65;
    color: var(--ink-2);
    margin: 0;
    font-style: italic;
  }
  .w-bio::before {
    content: '“';
    color: var(--ink-4);
    font-size: 28px;
    line-height: 0;
    vertical-align: -8px;
    margin-right: 4px;
    font-family: Georgia, serif;
    font-style: normal;
  }

  /* Glance KV */
  .w-kv {
    display: grid; grid-template-columns: 1fr auto;
    gap: 6px 16px;
    font-size: 12.5px;
  }
  .w-kv .k { color: var(--ink-3); }
  .w-kv .v { color: var(--ink); text-align: right; font-variant-numeric: tabular-nums; }

  /* ============ DRILL STACK ============ */
  .stack-scrim {
    position: fixed; inset: 0;
    background: rgba(20, 20, 18, 0.32);
    opacity: 0; pointer-events: none;
    transition: opacity 0.25s;
    z-index: 20;
    backdrop-filter: blur(2px);
  }
  .stack-scrim.show { opacity: 1; pointer-events: auto; }

  .layer {
    position: fixed;
    top: 0; right: 0; bottom: 0;
    width: min(640px, 92vw);
    background: var(--bg);
    border-left: 0.5px solid var(--line-2);
    transform: translateX(100%);
    transition: transform 0.3s cubic-bezier(0.2, 0.8, 0.2, 1);
    z-index: 30;
    display: flex;
    flex-direction: column;
    box-shadow: -16px 0 40px rgba(0,0,0,0.06);
  }
  .layer.show { transform: translateX(0); }
  .layer.pushed {
    /* Layer beneath an open child gets pushed back */
    transform: translateX(-32px);
    box-shadow: -16px 0 40px rgba(0,0,0,0.04);
  }
  .layer.pushed::after {
    content: '';
    position: absolute; inset: 0;
    background: rgba(20, 20, 18, 0.18);
    pointer-events: none;
    transition: opacity 0.25s;
  }

  /* Stack offset: each layer above sits at right=offset */
  .layer.l1 { z-index: 31; }
  .layer.l2 { z-index: 32; right: -16px; padding-right: 16px; }
  .layer.l3 { z-index: 33; right: -32px; padding-right: 32px; }

  .l-head {
    display: flex; align-items: center; justify-content: space-between;
    padding: 12px 18px;
    border-bottom: 0.5px solid var(--line);
    background: var(--bg);
  }
  .l-crumbs {
    display: flex; align-items: center; gap: 6px;
    font-size: 12.5px;
    color: var(--ink-3);
    min-width: 0;
    overflow: hidden;
  }
  .l-crumb {
    background: transparent; border: none;
    padding: 2px 6px; border-radius: 4px;
    color: var(--ink-3);
    font-family: inherit; font-size: 12.5px;
    white-space: nowrap;
  }
  .l-crumb:hover { background: var(--surface-hover); color: var(--ink); }
  .l-crumb.here { color: var(--ink); font-weight: 500; }
  .l-crumbs .sep { color: var(--ink-4); }
  .l-back {
    width: 26px; height: 26px;
    border: none; background: transparent;
    border-radius: var(--radius);
    color: var(--ink-3);
    display: grid; place-items: center;
    flex-shrink: 0;
  }
  .l-back:hover { background: var(--surface-hover); color: var(--ink); }
  .l-back svg { width: 13px; height: 13px; stroke-width: 1.8; }
  .l-actions { display: flex; gap: 4px; }

  .l-body {
    flex: 1; overflow: auto;
    padding: 22px 24px;
  }

  /* Layer content patterns */
  .l-title {
    font-size: 20px; font-weight: 500;
    letter-spacing: -0.015em;
    margin: 0 0 4px;
  }
  .l-sub {
    font-size: 13px;
    color: var(--ink-3);
    margin: 0 0 22px;
    line-height: 1.55;
  }
  .l-sec { margin-bottom: 22px; }
  .l-sec-h {
    font-size: 11px; color: var(--ink-3);
    font-weight: 500; letter-spacing: 0.04em;
    text-transform: uppercase;
    margin: 0 0 10px;
  }
  .l-dl {
    display: grid; grid-template-columns: 120px 1fr;
    gap: 8px 16px; font-size: 13px;
  }
  .l-dl dt { color: var(--ink-3); }
  .l-dl dd { color: var(--ink); margin: 0; }

  /* List inside layer (drillable rows) */
  .l-list {
    background: var(--surface);
    border: 0.5px solid var(--line);
    border-radius: var(--radius-md);
    overflow: hidden;
  }
  .l-row {
    display: grid;
    grid-template-columns: auto 1fr auto;
    gap: 12px;
    padding: 12px 14px;
    border-bottom: 0.5px solid var(--line);
    align-items: center;
    cursor: pointer;
  }
  .l-row:last-child { border-bottom: none; }
  .l-row:hover { background: var(--surface-alt); }
  .l-row-num {
    width: 22px; height: 22px;
    border-radius: 50%;
    background: var(--surface-alt);
    border: 0.5px solid var(--line);
    color: var(--ink-3);
    display: grid; place-items: center;
    font-size: 11px;
    font-variant-numeric: tabular-nums;
    flex-shrink: 0;
  }
  .l-row-name { font-size: 13px; color: var(--ink); font-weight: 500; }
  .l-row-sub { font-size: 11.5px; color: var(--ink-3); margin-top: 2px; }
  .l-row-arrow { color: var(--ink-4); font-size: 14px; }

  /* Doc icon in list */
  .l-row-icon {
    width: 28px; height: 28px;
    border-radius: 5px;
    background: var(--surface-alt);
    color: var(--ink-3);
    display: grid; place-items: center;
    flex-shrink: 0;
  }
  .l-row-icon svg { width: 13px; height: 13px; stroke-width: 1.6; }

  /* Goal detail content */
  .progress-bar {
    height: 4px;
    background: var(--surface-alt);
    border-radius: 999px;
    overflow: hidden;
    margin: 8px 0 6px;
  }
  .progress-bar > i {
    display: block; height: 100%;
    background: var(--ok);
    border-radius: 999px;
  }
  .milestones { display: flex; flex-direction: column; gap: 0; }
  .milestone {
    display: grid; grid-template-columns: 18px 1fr auto;
    gap: 10px; padding: 9px 0;
    border-bottom: 0.5px solid var(--line);
    font-size: 13px;
  }
  .milestone:last-child { border-bottom: none; }
  .milestone-check {
    width: 14px; height: 14px;
    border-radius: 4px;
    border: 0.5px solid var(--line-3);
    margin-top: 1px;
  }
  .milestone-check.done {
    background: var(--ok);
    border-color: var(--ok);
    display: grid; place-items: center;
  }
  .milestone-check.done::after { content: '✓'; color: #fff; font-size: 9px; }
  .milestone-name { color: var(--ink); }
  .milestone.done .milestone-name { color: var(--ink-3); text-decoration: line-through; }
  .milestone-due { font-size: 11.5px; color: var(--ink-3); }

  /* Update thread */
  .update {
    background: var(--surface);
    border: 0.5px solid var(--line);
    border-radius: var(--radius-md);
    padding: 12px 14px;
    margin-bottom: 10px;
  }
  .update-head {
    display: flex; align-items: center; gap: 10px;
    margin-bottom: 6px;
  }
  .update-av {
    width: 22px; height: 22px;
    border-radius: 50%;
    background: #EFE6D9;
    color: #6B4F20;
    display: grid; place-items: center;
    font-size: 9.5px;
    font-weight: 550;
  }
  .update-name { font-size: 12.5px; font-weight: 500; }
  .update-time { font-size: 11.5px; color: var(--ink-3); margin-left: auto; }
  .update-body { font-size: 13px; color: var(--ink-2); line-height: 1.55; }

  .l-foot {
    padding: 10px 18px;
    border-top: 0.5px solid var(--line);
    display: flex; gap: 6px; justify-content: flex-end;
    background: var(--bg);
  }

  /* ============ VENTURE BRIEF (L1 venture) ============ */
  .vb-top {
    display: flex; align-items: flex-start; gap: 14px;
    margin-bottom: 14px;
  }
  .vb-mark {
    width: 44px; height: 44px;
    border-radius: 10px;
    background: var(--surface);
    border: 0.5px solid var(--line-2);
    color: var(--ink);
    display: grid; place-items: center;
    font-size: 20px;
    font-weight: 550;
    flex-shrink: 0;
    letter-spacing: -0.02em;
    box-shadow: 0 1px 2px rgba(27,27,24,0.04);
  }
  .vb-eyebrow {
    font-size: 10.5px;
    color: var(--ink-3);
    font-weight: 500;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    margin-bottom: 2px;
  }
  .vb-name {
    font-size: 20px;
    font-weight: 500;
    letter-spacing: -0.018em;
    margin: 0 0 8px;
  }
  .vb-tags {
    display: flex; flex-wrap: wrap; gap: 4px;
  }
  .vb-tag {
    display: inline-flex; align-items: center;
    font-size: 11.5px;
    padding: 2px 8px;
    background: var(--surface-alt);
    border: 0.5px solid var(--line);
    border-radius: 4px;
    color: var(--ink-2);
  }

  .vb-summary {
    font-size: 13.5px;
    line-height: 1.6;
    color: var(--ink-2);
    margin: 0 0 18px;
  }

  .vb-seeking {
    background: var(--magic-soft);
    border: 0.5px solid rgba(91, 63, 204, 0.15);
    border-radius: var(--radius-md);
    padding: 12px 14px;
    margin-bottom: 22px;
  }
  .vb-seeking-h {
    font-size: 11px;
    color: var(--magic);
    font-weight: 500;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    margin-bottom: 4px;
  }
  .vb-seeking-body {
    font-size: 13px;
    color: var(--ink-2);
    margin: 0;
    line-height: 1.55;
  }

  .vb-sec { margin-bottom: 24px; }
  .vb-sec-h {
    font-size: 11px;
    color: var(--ink-3);
    font-weight: 500;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    margin: 0 0 10px;
    padding-bottom: 8px;
    border-bottom: 0.5px solid var(--line);
  }

  /* Two-column data list */
  .vb-dl {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 12px 24px;
    font-size: 13px;
    margin: 0;
  }
  .vb-dl dt {
    font-size: 11px;
    color: var(--ink-3);
    font-weight: 450;
    letter-spacing: 0.01em;
    margin-bottom: 2px;
  }
  .vb-dl dd {
    color: var(--ink);
    margin: 0 0 4px;
  }
  .vb-dl dt + dd { grid-column: auto; }

  /* Bio + Business model side-by-side */
  .vb-pair {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 18px;
  }
  .vb-pair-h {
    font-size: 11px;
    color: var(--ink-3);
    font-weight: 500;
    margin-bottom: 4px;
  }
  .vb-pair-body {
    font-size: 13px;
    color: var(--ink-2);
    line-height: 1.55;
    margin: 0;
  }

  /* Updates log */
  .vb-log { display: flex; flex-direction: column; }
  .vb-log-row {
    display: grid;
    grid-template-columns: 60px 1fr;
    gap: 16px;
    padding: 10px 0;
    border-bottom: 0.5px solid var(--line);
  }
  .vb-log-row:last-child { border-bottom: none; }
  .vb-log-date {
    font-size: 11.5px;
    color: var(--ink-3);
    font-variant-numeric: tabular-nums;
    padding-top: 1px;
  }
  .vb-log-title {
    font-size: 13px;
    color: var(--ink);
  }
  .vb-log-meta {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-top: 3px;
    font-size: 11.5px;
    color: var(--ink-3);
    flex-wrap: wrap;
  }
  .vb-log-tag {
    display: inline-flex; align-items: center; gap: 4px;
    padding: 1px 6px;
    border-radius: 4px;
    font-size: 10.5px;
    font-weight: 500;
    background: var(--surface-alt);
    color: var(--ink-2);
    border: 0.5px solid var(--line);
  }
  .vb-log-tag-magic {
    background: var(--magic-soft);
    color: var(--magic);
    border-color: rgba(91,63,204,0.18);
  }
  .vb-log-tag-magic svg { width: 9px; height: 9px; stroke-width: 2; }

  .vb-log-more {
    margin-top: 10px;
    background: transparent; border: none;
    color: var(--ink-3);
    font-size: 12.5px;
    padding: 4px 0;
  }
  .vb-log-more:hover { color: var(--ink); }

  /* Links list */
  .vb-links { display: flex; flex-direction: column; }
  .vb-link {
    display: grid;
    grid-template-columns: 16px 1fr auto auto;
    gap: 12px;
    align-items: center;
    padding: 10px 0;
    border-bottom: 0.5px solid var(--line);
    font-size: 13px;
    color: var(--ink);
    cursor: pointer;
  }
  .vb-link:last-child { border-bottom: none; }
  .vb-link:hover { background: var(--surface-alt); margin: 0 -8px; padding: 10px 8px; }
  .vb-link svg { width: 14px; height: 14px; color: var(--ink-3); }
  .vb-link-name { color: var(--ink); }
  .vb-link-meta { font-size: 11.5px; color: var(--ink-3); }
  .vb-link-arrow { color: var(--ink-4); font-size: 13px; }
</style>
</head>
<body>

<!-- TOP BAR -->
<div class="top">
  <div class="top-l">
    <div class="partner">
      <span class="uoft">U of T</span>
      <span class="div"></span>
      <span>BFN Incubator</span>
    </div>
    <div class="crumbs">
      <span>Directory</span>
      <span class="sep">/</span>
      <span class="here">Amina Yusuf</span>
    </div>
  </div>
  <div class="top-actions">
    <button class="btn btn-magic">
      <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M12 3l1.5 4.5L18 9l-4.5 1.5L12 15l-1.5-4.5L6 9l4.5-1.5L12 3z"/></svg>
      Ask AI
    </button>
    <button class="btn btn-ghost">Share</button>
    <button class="btn">Discord</button>
    <button class="btn">Requests <span class="req-badge">1</span></button>
  </div>
</div>

<!-- PAGE -->
<div class="page" id="page">

  <!-- HERO -->
  <div class="hero">
    <div class="av-lg">AY</div>
    <div style="min-width:0; flex:1;">
      <h1 class="hero-name">
        Amina Yusuf
        <span class="verified">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M5 12l5 5L20 7"/></svg>
          Verified
        </span>
      </h1>
      <p class="hero-role">Founder, Northline Carbon Labs</p>
      <div class="hero-meta">
        <span class="item">Toronto, ON</span>
        <span class="sep">·</span>
        <span class="item"><span class="stage-dot"></span>Pilot stage</span>
        <span class="sep">·</span>
        <span class="item">U of T · Cohort 7</span>
        <span class="sep">·</span>
        <span class="item" style="color: var(--ok);"><span class="stage-dot live"></span>Active 12m ago</span>
      </div>
    </div>
  </div>

  <!-- WIDGET CANVAS -->
  <div class="canvas">

    <!-- Bio (full row) -->
    <div class="w span-6" data-widget="bio">
      <div class="w-head">
        <div class="w-head-l">
          <span class="w-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M21 11.5a8.38 8.38 0 01-.9 3.8 8.5 8.5 0 01-7.6 4.7 8.38 8.38 0 01-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 01-.9-3.8 8.5 8.5 0 014.7-7.6 8.38 8.38 0 013.8-.9h.5a8.48 8.48 0 018 8v.5z"/></svg></span>
          <span class="w-title">Founder note</span>
        </div>
        <button class="w-drill"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M7 17l10-10M7 7h10v10"/></svg></button>
      </div>
      <p class="w-bio">I expect honest feedback, warm introductions where there is real fit, and practical mentor support on industrial sales and supply-chain partnerships.</p>
    </div>

    <!-- Venture (4 cols) -->
    <div class="w span-4" data-widget="venture">
      <div class="w-head">
        <div class="w-head-l">
          <span class="w-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/></svg></span>
          <span class="w-title">Venture</span>
        </div>
        <button class="w-drill"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M7 17l10-10M7 7h10v10"/></svg></button>
      </div>
      <div class="w-body">
        <h3 class="w-headline">Northline Carbon Labs</h3>
        <p class="w-summary muted">Helps manufacturers measure emissions across purchasing, production, and fulfillment.</p>
        <div class="w-tags">
          <span class="w-tag">Climate Tech</span>
          <span class="w-tag">Industrial SaaS</span>
          <span class="w-tag">Supply Chain</span>
        </div>
      </div>
    </div>

    <!-- Open to (2 cols) -->
    <div class="w span-2" data-widget="open-to">
      <div class="w-head">
        <div class="w-head-l">
          <span class="w-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M12 5v14M5 12h14"/></svg></span>
          <span class="w-title">Open to</span>
        </div>
        <button class="w-drill"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M7 17l10-10M7 7h10v10"/></svg></button>
      </div>
      <div class="w-body">
        <div class="w-lanes">
          <div class="w-lane"><svg class="lane-i" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/></svg><span class="w-lane-name">Co-founder</span><span class="w-lane-arrow">›</span></div>
          <div class="w-lane"><svg class="lane-i" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6"/></svg><span class="w-lane-name">Investors</span><span class="w-lane-arrow">›</span></div>
          <div class="w-lane"><svg class="lane-i" viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="12" cy="8" r="5"/><path d="M3 21a9 9 0 0118 0"/></svg><span class="w-lane-name">Mentors</span><span class="w-lane-arrow">›</span></div>
          <div class="w-lane"><svg class="lane-i" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/></svg><span class="w-lane-name">Pilot partners</span><span class="w-lane-arrow">›</span></div>
        </div>
      </div>
    </div>

    <!-- Goals (3 cols) -->
    <div class="w span-3" data-widget="goals">
      <div class="w-head">
        <div class="w-head-l">
          <span class="w-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg></span>
          <span class="w-title">Program goals</span>
        </div>
        <button class="w-drill"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M7 17l10-10M7 7h10v10"/></svg></button>
      </div>
      <div class="w-body">
        <div class="w-goals">
          <div class="w-goal"><span class="w-goal-num">1</span><span class="w-goal-text">Convert two pilots to paid contracts</span><span class="w-goal-due">Jun</span></div>
          <div class="w-goal"><span class="w-goal-num">2</span><span class="w-goal-text">Supplier onboarding workflow</span><span class="w-goal-due">Aug</span></div>
          <div class="w-goal"><span class="w-goal-num">3</span><span class="w-goal-text">First strategic channel partner</span><span class="w-goal-due">Oct</span></div>
        </div>
      </div>
    </div>

    <!-- Documents (3 cols) -->
    <div class="w span-3" data-widget="documents">
      <div class="w-head">
        <div class="w-head-l">
          <span class="w-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><path d="M14 2v6h6"/></svg></span>
          <span class="w-title">Documents</span>
        </div>
        <button class="w-drill"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M7 17l10-10M7 7h10v10"/></svg></button>
      </div>
      <div class="w-body">
        <div class="w-docs">
          <div class="w-doc"><div class="w-doc-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><path d="M14 2v6h6"/></svg></div><span class="w-doc-name">Pitch deck Q1 2026</span><span class="w-doc-meta">PDF</span></div>
          <div class="w-doc"><div class="w-doc-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/></svg></div><span class="w-doc-name">One-pager · CO₂ measurement</span><span class="w-doc-meta">PDF</span></div>
          <div class="w-doc"><div class="w-doc-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 21V9"/></svg></div><span class="w-doc-name">Pilot results · Hatch &amp; ARC</span><span class="w-doc-meta">Sheet</span></div>
        </div>
      </div>
    </div>

    <!-- Glance (2 cols) -->
    <div class="w span-2" data-widget="glance">
      <div class="w-head">
        <div class="w-head-l">
          <span class="w-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="12" cy="12" r="10"/><path d="M12 7v5l3 2"/></svg></span>
          <span class="w-title">At a glance</span>
        </div>
        <button class="w-drill"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M7 17l10-10M7 7h10v10"/></svg></button>
      </div>
      <div class="w-body">
        <div class="w-kv">
          <span class="k">Joined</span><span class="v">Jan 2026</span>
          <span class="k">Cohort</span><span class="v">U of T · C7</span>
          <span class="k">Readiness</span><span class="v" style="color:var(--ok);">92 / 100</span>
          <span class="k">Last raise</span><span class="v">$750k</span>
        </div>
      </div>
    </div>

    <!-- Activity (2 cols) -->
    <div class="w span-2" data-widget="activity">
      <div class="w-head">
        <div class="w-head-l">
          <span class="w-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg></span>
          <span class="w-title">Activity</span>
        </div>
        <button class="w-drill"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M7 17l10-10M7 7h10v10"/></svg></button>
      </div>
      <div class="w-body">
        <div class="w-act">
          <div class="w-act-row"><span class="w-act-dot live"></span><span class="w-act-text">Updated pitch deck</span><span class="w-act-time">2d</span></div>
          <div class="w-act-row"><span class="w-act-dot"></span><span class="w-act-text">Goal 1 in progress</span><span class="w-act-time">5d</span></div>
          <div class="w-act-row"><span class="w-act-dot"></span><span class="w-act-text">Joined Cohort 7</span><span class="w-act-time">3w</span></div>
        </div>
      </div>
    </div>

    <!-- Team (2 cols) -->
    <div class="w span-2" data-widget="team">
      <div class="w-head">
        <div class="w-head-l">
          <span class="w-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/></svg></span>
          <span class="w-title">Team</span>
        </div>
        <button class="w-drill"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M7 17l10-10M7 7h10v10"/></svg></button>
      </div>
      <div class="w-body">
        <div style="display: flex; align-items: center; gap: 6px;">
          <div class="av-mini" style="width:24px;height:24px;border-radius:50%;background:#EFE6D9;color:#6B4F20;display:grid;place-items:center;font-size:10px;font-weight:550;">AY</div>
          <div class="av-mini" style="width:24px;height:24px;border-radius:50%;background:#DEE6F0;color:#294166;display:grid;place-items:center;font-size:10px;font-weight:550;margin-left:-6px;border:1.5px solid var(--surface);">SO</div>
          <div class="av-mini" style="width:24px;height:24px;border-radius:50%;background:#E5E1EE;color:#443873;display:grid;place-items:center;font-size:10px;font-weight:550;margin-left:-6px;border:1.5px solid var(--surface);">JM</div>
          <span style="font-size: 12.5px; color: var(--ink-3); margin-left: 6px;">3 people</span>
        </div>
        <p class="w-summary muted" style="font-size:12px; margin-top:10px;">Hiring engineering #2</p>
      </div>
    </div>

  </div>

</div>

<!-- ============ DRILL STACK ============ -->
<div class="stack-scrim" id="stack-scrim"></div>

<!-- Layer 1 -->
<aside class="layer l1" id="layer-1">
  <div class="l-head">
    <div style="display:flex; align-items:center; gap: 8px; min-width: 0;">
      <button class="l-back" id="l1-back"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M18 6L6 18M6 6l12 12"/></svg></button>
      <div class="l-crumbs" id="l1-crumbs">
        <button class="l-crumb">Profile</button>
        <span class="sep">/</span>
        <button class="l-crumb here" id="l1-title">Goals</button>
      </div>
    </div>
    <div class="l-actions"><button class="btn btn-ghost" style="height:26px; font-size:12.5px;">Open full</button></div>
  </div>
  <div class="l-body" id="l1-body"></div>
</aside>

<!-- Layer 2 -->
<aside class="layer l2" id="layer-2">
  <div class="l-head">
    <div style="display:flex; align-items:center; gap: 8px; min-width: 0;">
      <button class="l-back" id="l2-back"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M15 18l-6-6 6-6"/></svg></button>
      <div class="l-crumbs" id="l2-crumbs">
        <button class="l-crumb">Profile</button>
        <span class="sep">/</span>
        <button class="l-crumb" id="l2-parent">Goals</button>
        <span class="sep">/</span>
        <button class="l-crumb here" id="l2-title">Goal 1</button>
      </div>
    </div>
  </div>
  <div class="l-body" id="l2-body"></div>
</aside>

<!-- Layer 3 -->
<aside class="layer l3" id="layer-3">
  <div class="l-head">
    <div style="display:flex; align-items:center; gap: 8px; min-width: 0;">
      <button class="l-back" id="l3-back"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M15 18l-6-6 6-6"/></svg></button>
      <div class="l-crumbs" id="l3-crumbs">
        <button class="l-crumb">…</button>
        <span class="sep">/</span>
        <button class="l-crumb" id="l3-parent">Goal 1</button>
        <span class="sep">/</span>
        <button class="l-crumb here" id="l3-title">Update</button>
      </div>
    </div>
  </div>
  <div class="l-body" id="l3-body"></div>
</aside>

<script>
/* =========================
   STACK MACHINE
========================= */
const page  = document.getElementById('page');
const scrim = document.getElementById('stack-scrim');
const L = [
  document.getElementById('layer-1'),
  document.getElementById('layer-2'),
  document.getElementById('layer-3'),
];
const stack = []; // entries: { id, payload, render: fn(level) }

function renderStack() {
  // close any layers above current depth
  L.forEach((el, i) => {
    if (i < stack.length) {
      el.classList.add('show');
      // pushed = there's a layer above me
      el.classList.toggle('pushed', i < stack.length - 1);
    } else {
      el.classList.remove('show', 'pushed');
    }
  });
  // dim page when anything is open
  if (stack.length > 0) {
    page.classList.add('layered');
    scrim.classList.add('show');
  } else {
    page.classList.remove('layered');
    scrim.classList.remove('show');
  }
  // render current top layer
  if (stack.length > 0) {
    const top = stack[stack.length - 1];
    const level = stack.length - 1;
    top.render(level);
  }
}

function push(entry) {
  if (stack.length >= 3) stack.pop(); // cap at 3
  stack.push(entry);
  renderStack();
}
function popTo(depth) {
  while (stack.length > depth) stack.pop();
  renderStack();
}
function pop() { popTo(stack.length - 1); }
function popAll() { popTo(0); }

/* Back / scrim handlers */
document.getElementById('l1-back').addEventListener('click', () => popTo(0));
document.getElementById('l2-back').addEventListener('click', () => popTo(1));
document.getElementById('l3-back').addEventListener('click', () => popTo(2));
scrim.addEventListener('click', popAll);
document.addEventListener('keydown', e => { if (e.key === 'Escape') pop(); });

/* =========================
   WIDGETS -> LAYER 1
========================= */
const WIDGETS = {

  bio: {
    title: 'Founder note',
    parent: 'Profile',
    body: () => `
      <h2 class="l-title">What I'm looking for</h2>
      <p class="l-sub">Amina's working agreement with the BFN network.</p>

      <div class="l-sec">
        <div class="l-sec-h">Direct quote</div>
        <p style="font-size:15px; line-height:1.65; color: var(--ink); font-style: italic;">
          “I expect honest feedback, warm introductions where there is real fit, and practical mentor support on industrial sales and supply-chain partnerships.”
        </p>
      </div>

      <div class="l-sec">
        <div class="l-sec-h">Working style</div>
        <dl class="l-dl">
          <dt>Cadence</dt><dd>Weekly async, monthly live</dd>
          <dt>Channels</dt><dd>Email, Discord, scheduled calls</dd>
          <dt>Response time</dt><dd>Within 48h on weekdays</dd>
          <dt>Time zone</dt><dd>Toronto (UTC−5)</dd>
        </dl>
      </div>
    `
  },

  venture: {
    title: 'Northline Carbon Labs',
    parent: 'Profile',
    body: () => `
      <!-- Top: name + tags + summary -->
      <div class="vb-top">
        <div class="vb-mark">N</div>
        <div style="min-width:0; flex:1;">
          <div class="vb-eyebrow">Venture brief</div>
          <h2 class="vb-name">Northline Carbon Labs Inc.</h2>
          <div class="vb-tags">
            <span class="vb-tag"><span class="stage-dot"></span>Pilot</span>
            <span class="vb-tag">Climate Tech</span>
            <span class="vb-tag">Industrial SaaS</span>
            <span class="vb-tag">Supply Chain</span>
          </div>
        </div>
      </div>

      <p class="vb-summary">Northline Carbon Labs helps manufacturers measure emissions across purchasing, production, and fulfillment, then translates that data into practical actions teams can take this quarter. The platform combines supplier data collection, plant-level workflow tooling, and executive-ready reporting so climate action becomes part of day-to-day operations.</p>

      <!-- Currently seeking -->
      <div class="vb-seeking">
        <div class="vb-seeking-h">Currently seeking</div>
        <p class="vb-seeking-body">Industrial SaaS pricing, climate-tech fundraising, B2B operations sales, and implementation design for manufacturing customers.</p>
      </div>

      <!-- About section -->
      <div class="vb-sec">
        <div class="vb-sec-h">About</div>
        <dl class="vb-dl">
          <dt>Founder</dt><dd>Amina Yusuf</dd>
          <dt>Role</dt><dd>Co-founder &amp; CEO</dd>
          <dt>Stage</dt><dd><span class="stage-dot" style="margin-right:6px;"></span>Pilot · 2 paid pilots</dd>
          <dt>Revenue</dt><dd>Pilot revenue · ~$8k MRR</dd>
          <dt>Program</dt><dd>U of T · Cohort 7</dd>
          <dt>Profile</dt><dd style="color:var(--ok); font-weight:500;">Network-ready · 92 / 100</dd>
        </dl>
      </div>

      <!-- Bio + Business model side-by-side -->
      <div class="vb-sec">
        <div class="vb-sec-h">Working agreement</div>
        <div class="vb-pair">
          <div>
            <div class="vb-pair-h">Bio</div>
            <p class="vb-pair-body">I expect honest feedback, warm introductions where there is real fit, practical mentor support on commercial strategy, and a peer community that pushes each other toward measurable progress.</p>
          </div>
          <div>
            <div class="vb-pair-h">Business model</div>
            <p class="vb-pair-body">Annual SaaS subscription priced by facility count and reporting complexity, with optional onboarding and supplier-data integration services.</p>
          </div>
        </div>
      </div>

      <!-- Community help lanes -->
      <div class="vb-sec">
        <div class="vb-sec-h">Community help · 3 lanes open</div>
        <div class="l-list">
          <div class="l-row" data-drill="lane-product">
            <div class="l-row-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M12 2l3 7h7l-5.5 4.5L18 21l-6-4-6 4 1.5-7.5L2 9h7z"/></svg></div>
            <div>
              <div class="l-row-name">Product &amp; tech strategy</div>
              <div class="l-row-sub">Reviewers for the supplier-data pipeline architecture and prioritization</div>
            </div>
            <span class="l-row-arrow">›</span>
          </div>
          <div class="l-row" data-drill="lane-gtm">
            <div class="l-row-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M3 11l18-7-7 18-2.5-7.5L3 11z"/></svg></div>
            <div>
              <div class="l-row-name">Go-to-market &amp; sales</div>
              <div class="l-row-sub">Operators who've sold into procurement-led industrial buyers</div>
            </div>
            <span class="l-row-arrow">›</span>
          </div>
          <div class="l-row" data-drill="lane-fundraising">
            <div class="l-row-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6"/></svg></div>
            <div>
              <div class="l-row-name">Financial planning &amp; fundraising</div>
              <div class="l-row-sub">Climate-tech investors and CFO-style operators for the seed round prep</div>
            </div>
            <span class="l-row-arrow">›</span>
          </div>
        </div>
      </div>

      <!-- Updates log (no internal field names) -->
      <div class="vb-sec">
        <div class="vb-sec-h">Updates log</div>
        <div class="vb-log">
          <div class="vb-log-row">
            <div class="vb-log-date">May 4</div>
            <div>
              <div class="vb-log-title">AI proposal confirmed across 3 widgets</div>
              <div class="vb-log-meta">
                <span class="vb-log-tag vb-log-tag-magic">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3l1.5 4.5L18 9l-4.5 1.5L12 15l-1.5-4.5L6 9l4.5-1.5L12 3z"/></svg>
                  AI suggested
                </span>
                <span>Founder accepted</span>
              </div>
            </div>
          </div>
          <div class="vb-log-row">
            <div class="vb-log-date">May 3</div>
            <div>
              <div class="vb-log-title">Founder identity updated</div>
              <div class="vb-log-meta">
                <span>Edited bio · added social links</span>
              </div>
            </div>
          </div>
          <div class="vb-log-row">
            <div class="vb-log-date">May 3</div>
            <div>
              <div class="vb-log-title">Pitch deck updated</div>
              <div class="vb-log-meta">
                <span>v3.1 · replaced market sizing slide</span>
              </div>
            </div>
          </div>
          <div class="vb-log-row">
            <div class="vb-log-date">Apr 22</div>
            <div>
              <div class="vb-log-title">Hatch contract signed</div>
              <div class="vb-log-meta">
                <span>Goal 1 milestone</span>
              </div>
            </div>
          </div>
        </div>
        <button class="vb-log-more">View all 24 events →</button>
      </div>

      <!-- Links & media -->
      <div class="vb-sec">
        <div class="vb-sec-h">Links &amp; media</div>
        <div class="vb-links">
          <a class="vb-link">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15.3 15.3 0 014 10 15.3 15.3 0 01-4 10 15.3 15.3 0 01-4-10 15.3 15.3 0 014-10z"/></svg>
            <span class="vb-link-name">northlinecarbonlabs.com</span>
            <span class="vb-link-arrow">↗</span>
          </a>
          <a class="vb-link">
            <svg viewBox="0 0 24 24" fill="currentColor"><path d="M20.5 2h-17A1.5 1.5 0 002 3.5v17A1.5 1.5 0 003.5 22h17a1.5 1.5 0 001.5-1.5v-17A1.5 1.5 0 0020.5 2zM8 19H5v-9h3zM6.5 8.25A1.75 1.75 0 118.3 6.5a1.78 1.78 0 01-1.8 1.75zM19 19h-3v-4.74c0-1.42-.6-1.93-1.38-1.93A1.74 1.74 0 0013 14.19a.66.66 0 000 .14V19h-3v-9h2.9v1.3a3.11 3.11 0 012.7-1.4c1.55 0 3.36.86 3.36 3.66z"/></svg>
            <span class="vb-link-name">Company on LinkedIn</span>
            <span class="vb-link-arrow">↗</span>
          </a>
          <a class="vb-link">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><path d="M14 2v6h6"/></svg>
            <span class="vb-link-name">Pitch deck Q1 2026</span>
            <span class="vb-link-meta">PDF · 4.2 MB</span>
            <span class="vb-link-arrow">↗</span>
          </a>
          <a class="vb-link">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2"/></svg>
            <span class="vb-link-name">2-min product demo</span>
            <span class="vb-link-meta">Loom · 2:14</span>
            <span class="vb-link-arrow">↗</span>
          </a>
        </div>
      </div>
    `
  },

  'open-to': {
    title: 'Open to introductions',
    parent: 'Profile',
    body: () => `
      <h2 class="l-title">Open to introductions</h2>
      <p class="l-sub">Tap a lane to see who Amina wants to meet.</p>

      <div class="l-list">
        <div class="l-row" data-drill="lane-cofounder">
          <div class="l-row-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/></svg></div>
          <div><div class="l-row-name">Co-founder</div><div class="l-row-sub">Technical or operating support for the next phase</div></div>
          <span class="l-row-arrow">›</span>
        </div>
        <div class="l-row" data-drill="lane-investors">
          <div class="l-row-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6"/></svg></div>
          <div><div class="l-row-name">Investors</div><div class="l-row-sub">Pre-seed and seed investors with climate / industrial thesis</div></div>
          <span class="l-row-arrow">›</span>
        </div>
        <div class="l-row" data-drill="lane-mentors">
          <div class="l-row-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="12" cy="8" r="5"/><path d="M3 21a9 9 0 0118 0"/></svg></div>
          <div><div class="l-row-name">Mentors</div><div class="l-row-sub">Founders and operators on industrial sales and partnerships</div></div>
          <span class="l-row-arrow">›</span>
        </div>
        <div class="l-row" data-drill="lane-pilots">
          <div class="l-row-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/></svg></div>
          <div><div class="l-row-name">Pilot partners</div><div class="l-row-sub">Manufacturers in cement, steel, or chemicals open to a 90-day pilot</div></div>
          <span class="l-row-arrow">›</span>
        </div>
      </div>
    `
  },

  goals: {
    title: 'Program goals',
    parent: 'Profile',
    body: () => `
      <h2 class="l-title">Program goals</h2>
      <p class="l-sub">Three milestones Amina set with her cohort.</p>

      <div class="l-list">
        <div class="l-row" data-drill="goal-1">
          <div class="l-row-num">1</div>
          <div>
            <div class="l-row-name">Convert two pilot manufacturers into annual paid contracts</div>
            <div class="l-row-sub">Due June · 60% complete</div>
          </div>
          <span class="l-row-arrow">›</span>
        </div>
        <div class="l-row" data-drill="goal-2">
          <div class="l-row-num">2</div>
          <div>
            <div class="l-row-name">Launch supplier-emissions onboarding workflow for all pilot accounts</div>
            <div class="l-row-sub">Due August · 30% complete</div>
          </div>
          <span class="l-row-arrow">›</span>
        </div>
        <div class="l-row" data-drill="goal-3">
          <div class="l-row-num">3</div>
          <div>
            <div class="l-row-name">Close first strategic channel partner in industrial sustainability consulting</div>
            <div class="l-row-sub">Due October · Not started</div>
          </div>
          <span class="l-row-arrow">›</span>
        </div>
      </div>
    `
  },

  documents: {
    title: 'Documents',
    parent: 'Profile',
    body: () => `
      <h2 class="l-title">Documents</h2>
      <p class="l-sub">Public materials shared with the BFN network.</p>

      <div class="l-list">
        <div class="l-row" data-drill="doc-deck">
          <div class="l-row-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><path d="M14 2v6h6"/></svg></div>
          <div><div class="l-row-name">Pitch deck Q1 2026</div><div class="l-row-sub">PDF · 4.2 MB · Updated 2d ago</div></div>
          <span class="l-row-arrow">›</span>
        </div>
        <div class="l-row" data-drill="doc-onepager">
          <div class="l-row-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/></svg></div>
          <div><div class="l-row-name">One-pager · Industrial CO₂ measurement</div><div class="l-row-sub">PDF · 880 KB · Updated 3w ago</div></div>
          <span class="l-row-arrow">›</span>
        </div>
        <div class="l-row" data-drill="doc-pilots">
          <div class="l-row-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 21V9"/></svg></div>
          <div><div class="l-row-name">Pilot results · Hatch &amp; ARC</div><div class="l-row-sub">Sheet · public · Updated 1w ago</div></div>
          <span class="l-row-arrow">›</span>
        </div>
      </div>
    `
  },

  glance: {
    title: 'At a glance',
    parent: 'Profile',
    body: () => `
      <h2 class="l-title">At a glance</h2>
      <p class="l-sub">Quick facts about Amina and Northline.</p>
      <dl class="l-dl">
        <dt>Joined BFN</dt><dd>January 2026</dd>
        <dt>Cohort</dt><dd>U of T · Cohort 7</dd>
        <dt>Profile readiness</dt><dd style="color: var(--ok); font-weight: 500;">92 / 100</dd>
        <dt>Last raise</dt><dd>$750k pre-seed · Aug 2025</dd>
        <dt>Languages</dt><dd>English, Hausa</dd>
        <dt>Time zone</dt><dd>Toronto (UTC−5)</dd>
        <dt>Calendar</dt><dd>Office hours Tue 2–4pm</dd>
      </dl>
    `
  },

  activity: {
    title: 'Activity',
    parent: 'Profile',
    body: () => `
      <h2 class="l-title">Activity</h2>
      <p class="l-sub">What Amina has done recently in BFN.</p>

      <div class="l-list">
        <div class="l-row" data-drill="act-deck">
          <div class="l-row-icon" style="background:transparent; border: 0.5px solid var(--line-2);"><span style="width:6px;height:6px;border-radius:50%;background:var(--ok);box-shadow:0 0 0 0 rgba(31,122,77,0.45);animation:dot-breathe 2.6s ease-in-out infinite;"></span></div>
          <div><div class="l-row-name">Updated pitch deck</div><div class="l-row-sub">2 days ago · v3.1</div></div>
          <span class="l-row-arrow">›</span>
        </div>
        <div class="l-row" data-drill="act-goal">
          <div class="l-row-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/></svg></div>
          <div><div class="l-row-name">Marked Goal 1 in progress</div><div class="l-row-sub">5 days ago</div></div>
          <span class="l-row-arrow">›</span>
        </div>
        <div class="l-row">
          <div class="l-row-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/></svg></div>
          <div><div class="l-row-name">Joined Cohort 7</div><div class="l-row-sub">3 weeks ago</div></div>
        </div>
        <div class="l-row">
          <div class="l-row-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M5 12l5 5L20 7"/></svg></div>
          <div><div class="l-row-name">Completed onboarding</div><div class="l-row-sub">3 weeks ago</div></div>
        </div>
      </div>
    `
  },

  team: {
    title: 'Team',
    parent: 'Profile',
    body: () => WIDGETS.venture.body() // reuse: clicking team or venture shows venture detail with team list
  }
};

/* Layer 2 content (drilling INSIDE a layer 1) */
const SUB = {
  'goal-1': {
    parent: 'Goals',
    title: 'Goal 1',
    body: () => `
      <h2 class="l-title">Convert two pilots to paid contracts</h2>
      <p class="l-sub">Owner: Amina · Due June · 60% complete</p>

      <div class="progress-bar"><i style="width:60%;"></i></div>

      <div class="l-sec">
        <div class="l-sec-h">Milestones</div>
        <div class="milestones">
          <div class="milestone done">
            <span class="milestone-check done"></span>
            <span class="milestone-name">Renew Hatch as paid pilot extension</span>
            <span class="milestone-due">Mar 14</span>
          </div>
          <div class="milestone done">
            <span class="milestone-check done"></span>
            <span class="milestone-name">Land first paid contract (Hatch)</span>
            <span class="milestone-due">Apr 22</span>
          </div>
          <div class="milestone">
            <span class="milestone-check"></span>
            <span class="milestone-name">Convert ARC pilot to annual</span>
            <span class="milestone-due">May 30</span>
          </div>
          <div class="milestone">
            <span class="milestone-check"></span>
            <span class="milestone-name">Confirm renewal motion repeatable</span>
            <span class="milestone-due">Jun 15</span>
          </div>
        </div>
      </div>

      <div class="l-sec">
        <div class="l-sec-h">Updates · 2</div>
        <div class="update" data-drill="update-1">
          <div class="update-head">
            <div class="update-av">AY</div>
            <div class="update-name">Amina</div>
            <div class="update-time">2 days ago</div>
          </div>
          <div class="update-body">Hatch contract signed for 12-month term. Working on ARC procurement timeline this week. <span style="color:var(--ink-3);">Click to read full update →</span></div>
        </div>
        <div class="update" data-drill="update-2">
          <div class="update-head">
            <div class="update-av">AY</div>
            <div class="update-name">Amina</div>
            <div class="update-time">2 weeks ago</div>
          </div>
          <div class="update-body">Hatch decision committee meets next Tuesday. Sent updated proposal with pricing tiers.</div>
        </div>
      </div>

      <div class="l-sec">
        <div class="l-sec-h">Blockers</div>
        <p style="font-size: 13px; color: var(--ink-3); margin: 0;">None reported.</p>
      </div>
    `
  },
  'goal-2': {
    parent: 'Goals',
    title: 'Goal 2',
    body: () => `
      <h2 class="l-title">Supplier onboarding workflow</h2>
      <p class="l-sub">Owner: Sade · Due August · 30% complete</p>
      <div class="progress-bar"><i style="width:30%;"></i></div>
      <div class="l-sec">
        <div class="l-sec-h">Milestones</div>
        <div class="milestones">
          <div class="milestone done"><span class="milestone-check done"></span><span class="milestone-name">Spec complete</span><span class="milestone-due">Apr 1</span></div>
          <div class="milestone"><span class="milestone-check"></span><span class="milestone-name">First account migrated</span><span class="milestone-due">Jun 1</span></div>
          <div class="milestone"><span class="milestone-check"></span><span class="milestone-name">All pilot accounts migrated</span><span class="milestone-due">Aug 15</span></div>
        </div>
      </div>
    `
  },
  'goal-3': {
    parent: 'Goals',
    title: 'Goal 3',
    body: () => `
      <h2 class="l-title">First strategic channel partner</h2>
      <p class="l-sub">Owner: Amina · Due October · Not started</p>
      <div class="progress-bar"><i style="width:0%;"></i></div>
      <p style="font-size:13px; color:var(--ink-2);">Target: an industrial sustainability consultancy with existing manufacturing clients.</p>
    `
  },
  'team-amina': {
    parent: 'Team',
    title: 'Amina Yusuf',
    body: () => `
      <h2 class="l-title">Amina Yusuf</h2>
      <p class="l-sub">Co-founder &amp; CEO · Northline Carbon Labs</p>
      <dl class="l-dl">
        <dt>Background</dt><dd>Hatch (industrial), ARC Resources</dd>
        <dt>Joined</dt><dd>Founded · Aug 2024</dd>
        <dt>Email</dt><dd>amina@northlinecarbonlabs.com</dd>
      </dl>
    `
  },
  'team-sade': {
    parent: 'Team',
    title: 'Sade Okafor',
    body: () => `
      <h2 class="l-title">Sade Okafor</h2>
      <p class="l-sub">Co-founder &amp; CTO · Northline Carbon Labs</p>
      <dl class="l-dl">
        <dt>Background</dt><dd>Shopify infra, ex-Google Cloud</dd>
        <dt>Joined</dt><dd>Founded · Aug 2024</dd>
      </dl>
    `
  },
  'team-james': {
    parent: 'Team',
    title: 'James Mensah',
    body: () => `
      <h2 class="l-title">James Mensah</h2>
      <p class="l-sub">Engineering #1 · Northline Carbon Labs</p>
      <dl class="l-dl">
        <dt>Background</dt><dd>Stripe, ex-Wealthsimple</dd>
        <dt>Joined</dt><dd>Jan 2025</dd>
      </dl>
    `
  },
  'lane-cofounder': {
    parent: 'Open to',
    title: 'Co-founder',
    body: () => `
      <h2 class="l-title">Co-founder</h2>
      <p class="l-sub">What Amina is looking for in a co-founder.</p>
      <div class="l-sec">
        <div class="l-sec-h">Criteria</div>
        <p style="font-size:13px;color:var(--ink-2); line-height: 1.6;">Technical or operating leader with industrial domain experience. Comfortable with long sales cycles and procurement-led buyers. Toronto preferred.</p>
      </div>
      <div class="l-sec">
        <div class="l-sec-h">Suggested matches · 3</div>
        <div class="l-list">
          <div class="l-row"><div class="l-row-icon" style="background:#DEE6F0;color:#294166;border-radius:50%;">RA</div><div><div class="l-row-name">Renee Adeyemi</div><div class="l-row-sub">VP Eng · former B2B SaaS founder</div></div><span class="l-row-arrow">›</span></div>
          <div class="l-row"><div class="l-row-icon" style="background:#DEEAE2;color:#1F4F38;border-radius:50%;">JT</div><div><div class="l-row-name">Jordan Taylor</div><div class="l-row-sub">Industrial GTM · 12 yrs Hatch</div></div><span class="l-row-arrow">›</span></div>
          <div class="l-row"><div class="l-row-icon" style="background:#F0E5D9;color:#6E4F1A;border-radius:50%;">OO</div><div><div class="l-row-name">Olu Onyeka</div><div class="l-row-sub">Ex-COO · industrial automation</div></div><span class="l-row-arrow">›</span></div>
        </div>
      </div>
    `
  },
  'lane-investors': {
    parent: 'Open to',
    title: 'Investors',
    body: () => `
      <h2 class="l-title">Investors</h2>
      <p class="l-sub">Pre-seed and seed-stage investors aligned with mission.</p>
      <div class="l-sec">
        <div class="l-sec-h">Thesis fit</div>
        <p style="font-size:13px;color:var(--ink-2); line-height: 1.6;">Climate tech, industrial software, supply chain. Comfort with hardware-adjacent SaaS and 12+ month sales cycles.</p>
      </div>
      <div class="l-sec">
        <div class="l-sec-h">Stage</div>
        <p style="font-size:13px;color:var(--ink-2);">Series Seed (closing $2.5M target Q3 2026)</p>
      </div>
    `
  },
  'lane-mentors': {
    parent: 'Open to', title: 'Mentors',
    body: () => `<h2 class="l-title">Mentors</h2><p class="l-sub">Founders and operators on industrial sales and partnerships.</p>`
  },
  'lane-pilots': {
    parent: 'Open to', title: 'Pilot partners',
    body: () => `<h2 class="l-title">Pilot partners</h2><p class="l-sub">Manufacturers in cement, steel, or chemicals open to a 90-day pilot.</p>`
  },
  'lane-product': {
    parent: 'Northline', title: 'Product & tech strategy',
    body: () => `
      <h2 class="l-title">Product &amp; tech strategy</h2>
      <p class="l-sub">Looking for reviewers on the supplier-data pipeline and prioritization choices.</p>
      <div class="l-sec">
        <div class="l-sec-h">Specifically</div>
        <p style="font-size:13px; color:var(--ink-2); line-height: 1.6;">Architecture review for the supplier ingestion pipeline (Postgres + Airflow), prioritization help for the upcoming reporting v2 build, and feedback on whether to fork the API for Hatch's custom request.</p>
      </div>
      <div class="l-sec">
        <div class="l-sec-h">Suggested matches · 2</div>
        <div class="l-list">
          <div class="l-row"><div class="l-row-icon" style="background:#DEEAE2;color:#1F4F38;border-radius:50%;">RA</div><div><div class="l-row-name">Renee Adeyemi</div><div class="l-row-sub">VP Eng · BFN mentor</div></div><span class="l-row-arrow">›</span></div>
          <div class="l-row"><div class="l-row-icon" style="background:#DEE6F0;color:#294166;border-radius:50%;">PK</div><div><div class="l-row-name">Priya Kumar</div><div class="l-row-sub">Staff eng · Stripe data platform</div></div><span class="l-row-arrow">›</span></div>
        </div>
      </div>
    `
  },
  'lane-gtm': {
    parent: 'Northline', title: 'Go-to-market & sales',
    body: () => `
      <h2 class="l-title">Go-to-market &amp; sales</h2>
      <p class="l-sub">Operators who've sold into procurement-led industrial buyers.</p>
      <div class="l-sec">
        <div class="l-sec-h">Specifically</div>
        <p style="font-size:13px; color:var(--ink-2); line-height: 1.6;">Pricing and packaging review for annual contracts, advice on procurement security questionnaires, and intros to industrial buyers in cement, steel, or chemicals.</p>
      </div>
    `
  },
  'lane-fundraising': {
    parent: 'Northline', title: 'Financial planning & fundraising',
    body: () => `
      <h2 class="l-title">Financial planning &amp; fundraising</h2>
      <p class="l-sub">Climate-tech investors and CFO operators for seed round prep.</p>
      <div class="l-sec">
        <div class="l-sec-h">Stage</div>
        <p style="font-size:13px; color:var(--ink-2);">Targeting Series Seed Q3 2026 · $2.5M raise.</p>
      </div>
    `
  },
  'doc-deck': {
    parent: 'Documents',
    title: 'Pitch deck Q1 2026',
    body: () => `
      <h2 class="l-title">Pitch deck Q1 2026</h2>
      <p class="l-sub">PDF · 4.2 MB · Updated 2 days ago by Amina</p>
      <div style="background:var(--surface); border: 0.5px solid var(--line); border-radius: var(--radius-md); height: 280px; display:grid; place-items:center; color:var(--ink-3); margin-top: 12px;">PDF preview</div>
      <div style="display:flex; gap:6px; margin-top: 12px;">
        <button class="btn">Download</button>
        <button class="btn btn-ghost">Open in new tab</button>
      </div>
    `
  },
  'doc-onepager': { parent: 'Documents', title: 'One-pager', body: () => `<h2 class="l-title">One-pager · CO₂ measurement</h2>` },
  'doc-pilots':   { parent: 'Documents', title: 'Pilot results', body: () => `<h2 class="l-title">Pilot results · Hatch &amp; ARC</h2>` },
  'act-deck':     { parent: 'Activity', title: 'Pitch deck update', body: () => `<h2 class="l-title">Updated pitch deck</h2><p class="l-sub">v3.1 · 2 days ago</p>` },
  'act-goal':     { parent: 'Activity', title: 'Goal update',       body: () => `<h2 class="l-title">Marked Goal 1 in progress</h2><p class="l-sub">5 days ago</p>` },
};

/* Layer 3 (third doll) */
const SUB2 = {
  'update-1': {
    parent: 'Goal 1',
    title: 'Update',
    body: () => `
      <h2 class="l-title">Hatch contract signed</h2>
      <p class="l-sub">Posted by Amina · 2 days ago</p>
      <div class="l-sec">
        <p style="font-size: 14px; color: var(--ink); line-height: 1.65;">
          Signed the 12-month Hatch agreement late Friday. Total contract value $48k, recognized monthly. ARC procurement timeline still pending — finance review locked for Tuesday.
        </p>
        <p style="font-size: 14px; color: var(--ink); line-height: 1.65;">
          Risks: ARC has flagged an internal budget review that could push timing into Q3. Mitigation is to keep their pilot active rather than let it lapse.
        </p>
      </div>
      <div class="l-sec">
        <div class="l-sec-h">Comments · 2</div>
        <div class="update">
          <div class="update-head"><div class="update-av" style="background:#DEEAE2;color:#1F4F38;">JT</div><div class="update-name">Jordan Taylor</div><div class="update-time">1d ago</div></div>
          <div class="update-body">Huge. Want to chat about the ARC timeline pushback — happy to share what worked at Hatch on similar deals.</div>
        </div>
        <div class="update">
          <div class="update-head"><div class="update-av">AY</div><div class="update-name">Amina</div><div class="update-time">22h ago</div></div>
          <div class="update-body">Yes please — DMing you for Wednesday.</div>
        </div>
      </div>
    `
  },
  'update-2': {
    parent: 'Goal 1', title: 'Update',
    body: () => `<h2 class="l-title">Hatch decision committee</h2><p class="l-sub">Posted 2 weeks ago</p>`
  }
};

/* =========================
   WIRE WIDGETS -> L1
========================= */
document.querySelectorAll('[data-widget]').forEach(w => {
  w.addEventListener('click', e => {
    const key = w.dataset.widget;
    const def = WIDGETS[key];
    if (!def) return;
    push({
      id: key,
      render: (level) => {
        document.getElementById('l1-title').textContent = def.title;
        document.getElementById('l1-crumbs').innerHTML = `
          <button class="l-crumb">${def.parent}</button>
          <span class="sep">/</span>
          <button class="l-crumb here">${def.title}</button>
        `;
        document.getElementById('l1-body').innerHTML = def.body();
        wireDrills('#l1-body', SUB, pushSub);
        // crumbs back-handler
        document.querySelectorAll('#l1-crumbs .l-crumb:not(.here)').forEach(b => {
          b.addEventListener('click', () => popTo(0));
        });
      }
    });
  });
});

/* L2 push */
function pushSub(key) {
  const def = SUB[key];
  if (!def) return;
  push({
    id: key,
    render: (level) => {
      document.getElementById('l2-title').textContent = def.title;
      document.getElementById('l2-parent').textContent = def.parent;
      document.getElementById('l2-body').innerHTML = def.body();
      wireDrills('#l2-body', SUB2, pushSub2);
      document.querySelectorAll('#l2-crumbs .l-crumb').forEach((b, i) => {
        b.addEventListener('click', () => popTo(i));
      });
    }
  });
}

/* L3 push */
function pushSub2(key) {
  const def = SUB2[key];
  if (!def) return;
  push({
    id: key,
    render: (level) => {
      document.getElementById('l3-title').textContent = def.title;
      document.getElementById('l3-parent').textContent = def.parent;
      document.getElementById('l3-body').innerHTML = def.body();
      document.querySelectorAll('#l3-crumbs .l-crumb').forEach((b, i) => {
        b.addEventListener('click', () => popTo(i));
      });
    }
  });
}

function wireDrills(scope, dict, push) {
  document.querySelectorAll(`${scope} [data-drill]`).forEach(el => {
    el.addEventListener('click', () => push(el.dataset.drill));
  });
}
</script>

</body>
</html>
```
