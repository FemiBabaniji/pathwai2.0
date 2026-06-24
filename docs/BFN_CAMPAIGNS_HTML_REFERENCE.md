# BFN Campaigns HTML Reference

This file preserves the user-provided HTML reference for the BFN campaigns redesign.

Implementation note: use this as the structural and interaction reference while keeping all existing data-backed campaign targeting, scheduling, and send behavior working.

```html
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>BFN — Campaigns</title>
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
    line-height: 1.5;
    letter-spacing: -0.005em;
  }
  .mono { font-family: 'JetBrains Mono', monospace; font-size: 12px; }
  button { font-family: inherit; font-size: inherit; cursor: pointer; }
  input, select, textarea { font-family: inherit; }
  input:focus, select:focus, textarea:focus { outline: none; }

  .app { display: grid; grid-template-columns: 240px 1fr; min-height: 100vh; }

  /* SIDEBAR */
  .side { border-right: 0.5px solid var(--line); background: var(--bg); padding: 14px 10px; display: flex; flex-direction: column; gap: 18px; position: sticky; top: 0; height: 100vh; }
  .ws { display: flex; align-items: center; gap: 10px; padding: 6px 8px; border-radius: var(--radius); cursor: pointer; }
  .ws:hover { background: var(--surface-hover); }
  .ws-logo { width: 26px; height: 26px; border-radius: 6px; background: var(--ink); color: #fff; display: grid; place-items: center; font-weight: 550; font-size: 12px; }
  .ws-name { font-weight: 500; font-size: 13px; }
  .ws-sub { font-size: 11px; color: var(--ink-3); }
  .ws-caret { margin-left: auto; color: var(--ink-3); font-size: 11px; }
  .nav-section { display: flex; flex-direction: column; gap: 1px; }
  .nav-item { display: flex; align-items: center; gap: 9px; padding: 5px 10px; border-radius: var(--radius); color: var(--ink-2); font-size: 13px; font-weight: 450; cursor: pointer; }
  .nav-item:hover { background: var(--surface-hover); }
  .nav-item.active { background: var(--surface); color: var(--ink); font-weight: 500; box-shadow: 0 0 0 0.5px var(--line-2), 0 1px 2px rgba(27,27,24,0.04); }
  .nav-icon { width: 14px; height: 14px; opacity: 0.85; flex-shrink: 0; }
  .side-foot { margin-top: auto; padding: 6px 8px; display: flex; align-items: center; gap: 8px; font-size: 12px; cursor: pointer; border-radius: var(--radius); }
  .side-foot:hover { background: var(--surface-hover); }
  .side-foot .me { width: 22px; height: 22px; border-radius: 50%; background: #D9D3C2; color: #5C4F1A; display: grid; place-items: center; font-size: 10px; font-weight: 550; }
  .side-foot .me-name { font-size: 12px; color: var(--ink); }
  .side-foot .me-email { font-size: 11px; color: var(--ink-3); }

  /* MAIN */
  main { display: flex; flex-direction: column; min-width: 0; background: var(--bg); }
  .top { display: flex; align-items: center; justify-content: space-between; padding: 14px 28px; border-bottom: 0.5px solid var(--line); position: sticky; top: 0; z-index: 10; background: var(--bg); }
  .crumbs { display: flex; align-items: center; gap: 8px; font-size: 13px; color: var(--ink-3); }
  .crumbs .sep { color: var(--ink-4); }
  .crumbs .here { color: var(--ink); font-weight: 500; }
  .crumbs .back { display: inline-flex; align-items: center; gap: 4px; color: var(--ink-3); padding: 2px 6px; border-radius: 4px; background: transparent; border: none; font-family: inherit; font-size: 13px; }
  .crumbs .back:hover { background: var(--surface-hover); color: var(--ink); }
  .partner { display: inline-flex; align-items: center; gap: 6px; padding: 2px 8px; background: var(--surface-alt); border-radius: 4px; font-size: 11px; color: var(--ink-2); font-weight: 500; letter-spacing: 0.02em; }
  .top-actions { display: flex; align-items: center; gap: 6px; }
  .btn { height: 28px; padding: 0 11px; font-size: 13px; font-weight: 450; color: var(--ink-2); background: var(--surface); border: 0.5px solid var(--line-2); border-radius: var(--radius); display: inline-flex; align-items: center; gap: 6px; box-shadow: 0 1px 0 rgba(27,27,24,0.02); }
  .btn:hover { background: var(--surface-hover); border-color: var(--line-3); color: var(--ink); }
  .btn-ghost { background: transparent; border-color: transparent; box-shadow: none; }
  .btn-ghost:hover { background: var(--surface-hover); color: var(--ink); }
  .btn-primary { background: var(--ink); border-color: var(--ink); color: #fff; }
  .btn-primary:hover { background: #000; color: #fff; }
  .icon { width: 14px; height: 14px; stroke-width: 1.5; }

  /* PAGE */
  .page { padding: 28px 28px 80px; max-width: 980px; }
  .page-h { font-size: 22px; font-weight: 500; letter-spacing: -0.018em; margin: 0 0 4px; }
  .page-sub { font-size: 13px; color: var(--ink-3); margin: 0 0 22px; max-width: 56ch; }

  /* Tab rail (My / Templates) */
  .pg-tabs { display: flex; gap: 4px; border-bottom: 0.5px solid var(--line); margin-bottom: 22px; }
  .pg-tab {
    padding: 8px 12px 10px;
    font-size: 13px;
    color: var(--ink-3);
    background: transparent; border: none;
    border-bottom: 1.5px solid transparent;
    margin-bottom: -0.5px;
    display: inline-flex; align-items: center; gap: 7px;
    font-weight: 450;
  }
  .pg-tab:hover { color: var(--ink); }
  .pg-tab.active { color: var(--ink); font-weight: 500; border-bottom-color: var(--ink); }
  .pg-tab .ct { font-size: 11px; color: var(--ink-4); font-variant-numeric: tabular-nums; }
  .pg-tab.active .ct { color: var(--ink-3); }

  /* CARD GRID */
  .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
  .card {
    position: relative;
    background: var(--surface);
    border: 0.5px solid var(--line);
    border-radius: var(--radius-lg);
    padding: 18px 18px 22px;
    cursor: pointer;
    transition: border-color 0.12s;
  }
  .card:hover { border-color: var(--line-3); }
  .card-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; margin-bottom: 18px; }
  .card-name { font-size: 14px; font-weight: 500; margin: 0; letter-spacing: -0.005em; }
  .card-status {
    font-size: 11.5px;
    color: var(--ink-3);
    display: inline-flex; align-items: center; gap: 5px;
    flex-shrink: 0;
  }
  .card-status .sdot { width: 5px; height: 5px; border-radius: 50%; }
  .sdot-active { background: var(--ok); }
  .sdot-inactive { background: var(--ink-4); }
  .card-meta {
    display: flex; align-items: center; gap: 14px;
    font-size: 11.5px; color: var(--ink-3);
    margin-bottom: 18px;
  }
  .card-meta b { color: var(--ink-2); font-weight: 500; font-variant-numeric: tabular-nums; }
  .card-more {
    width: 22px; height: 22px;
    border: none; background: transparent;
    border-radius: var(--radius);
    color: var(--ink-3);
    display: grid; place-items: center;
    flex-shrink: 0;
    position: relative;
  }
  .card-more:hover { background: var(--surface-alt); color: var(--ink); }

  /* Node chain inside card */
  .chain {
    display: flex; flex-direction: column;
    align-items: center;
    gap: 0;
    padding: 4px 0;
  }
  .node {
    width: 100%;
    max-width: 220px;
    background: var(--surface);
    border: 0.5px solid var(--line-2);
    border-radius: var(--radius-md);
    padding: 9px 12px 9px 32px;
    font-size: 12.5px;
    color: var(--ink);
    position: relative;
    text-align: left;
  }
  .node-icon {
    position: absolute;
    left: 8px;
    top: 50%;
    transform: translateY(-50%);
    width: 18px; height: 18px;
    border-radius: 5px;
    display: grid; place-items: center;
  }
  .node-icon svg { width: 10px; height: 10px; stroke-width: 1.6; }
  .node-icon.trigger { background: var(--surface-alt); color: var(--ink-2); }
  .node-icon.action  { background: var(--surface-alt); color: var(--ink-2); }
  .node-icon.outcome { background: var(--magic-soft); color: var(--magic); }
  .node-name {
    font-size: 12.5px;
    color: var(--ink);
    font-weight: 450;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .node-sub {
    font-size: 10.5px;
    color: var(--ink-3);
    margin-top: 1px;
    letter-spacing: 0.02em;
    text-transform: uppercase;
    font-weight: 500;
  }
  .conn {
    width: 0.5px;
    height: 14px;
    background: var(--line-2);
  }

  /* Card menu (popup) */
  .menu {
    position: absolute;
    top: 36px;
    right: 12px;
    min-width: 160px;
    background: var(--surface);
    border: 0.5px solid var(--line-2);
    border-radius: var(--radius-md);
    box-shadow: 0 8px 24px rgba(0,0,0,0.08), 0 2px 6px rgba(0,0,0,0.04);
    padding: 4px;
    display: none;
    z-index: 20;
  }
  .menu.show { display: block; }
  .menu-item {
    display: flex; align-items: center; gap: 10px;
    width: 100%;
    padding: 6px 10px;
    border: none; background: transparent;
    border-radius: 4px;
    font-size: 12.5px;
    color: var(--ink-2);
    text-align: left;
    font-family: inherit;
  }
  .menu-item:hover { background: var(--surface-alt); color: var(--ink); }
  .menu-item.danger:hover { background: #FBEEEC; color: #8E2A1E; }
  .menu-item svg { width: 12px; height: 12px; stroke-width: 1.6; opacity: 0.7; }
  .menu-divider { height: 0.5px; background: var(--line); margin: 4px 0; }

  /* ============ CANVAS VIEW ============ */
  .canvas-page { display: flex; flex-direction: column; height: calc(100vh - 57px); }
  .canvas-bar {
    display: flex; align-items: center; justify-content: space-between;
    padding: 10px 28px;
    border-bottom: 0.5px solid var(--line);
    background: var(--bg);
  }
  .cb-l { display: flex; align-items: center; gap: 10px; min-width: 0; }
  .cb-title { font-size: 14px; font-weight: 500; }
  .cb-stat {
    font-size: 12px;
    color: var(--ink-3);
    display: inline-flex; align-items: center; gap: 5px;
  }
  .cb-r { display: flex; align-items: center; gap: 8px; }

  /* Toggle (Active/Inactive) */
  .togpair { display: inline-flex; align-items: center; gap: 8px; }
  .togpair span { font-size: 12.5px; color: var(--ink-3); }
  .togpair span.on { color: var(--ink); font-weight: 500; }
  .toggle { position: relative; display: inline-block; width: 28px; height: 16px; }
  .toggle input { opacity: 0; width: 0; height: 0; }
  .track { position: absolute; inset: 0; background: #DBD9D2; border-radius: 999px; transition: 0.15s; }
  .track::before { content: ''; position: absolute; left: 2px; top: 2px; width: 12px; height: 12px; background: #fff; border-radius: 50%; transition: 0.15s ease; box-shadow: 0 1px 2px rgba(0,0,0,0.18); }
  .toggle input:checked + .track { background: var(--ok); }
  .toggle input:checked + .track::before { transform: translateX(12px); }

  /* Inactive notice strip */
  .canvas-notice {
    background: var(--warn-soft);
    border-bottom: 0.5px solid rgba(176,115,0,0.18);
    padding: 8px 28px;
    font-size: 12.5px;
    color: #6E4900;
    display: flex; align-items: center; gap: 8px;
  }
  .canvas-notice svg { width: 13px; height: 13px; }

  /* Canvas surface with dot grid */
  .canvas {
    flex: 1;
    overflow: auto;
    background-color: var(--bg);
    background-image: radial-gradient(circle, rgba(27,27,24,0.07) 0.7px, transparent 0.7px);
    background-size: 18px 18px;
    background-position: 0 0;
    position: relative;
  }
  .canvas-inner {
    min-height: 100%;
    padding: 60px 40px 120px;
    display: flex; flex-direction: column; align-items: center;
  }

  /* Big nodes on canvas */
  .cnode {
    width: 320px;
    background: var(--surface);
    border: 0.5px solid var(--line-2);
    border-radius: var(--radius-md);
    padding: 14px 16px 14px 48px;
    position: relative;
    cursor: pointer;
    transition: border-color 0.12s, box-shadow 0.12s;
    box-shadow: 0 1px 2px rgba(27,27,24,0.04);
  }
  .cnode:hover { border-color: var(--line-3); }
  .cnode.selected {
    border-color: var(--ink);
    box-shadow: 0 0 0 3px rgba(27,27,24,0.06), 0 1px 2px rgba(27,27,24,0.04);
  }
  .cnode .node-icon {
    width: 24px; height: 24px;
    left: 12px;
    border-radius: 6px;
  }
  .cnode .node-icon svg { width: 13px; height: 13px; }
  .cnode-label {
    font-size: 10.5px;
    color: var(--ink-3);
    letter-spacing: 0.04em;
    text-transform: uppercase;
    font-weight: 500;
    margin-bottom: 2px;
  }
  .cnode-name {
    font-size: 13.5px;
    color: var(--ink);
    font-weight: 500;
  }
  .cnode-stats {
    display: grid; grid-template-columns: 1fr 1fr;
    gap: 0;
    margin-top: 12px;
    border-top: 0.5px solid var(--line);
    padding-top: 10px;
  }
  .cnode-stats.single { grid-template-columns: 1fr; }
  .cnode-stat-label {
    font-size: 10.5px;
    color: var(--ink-3);
    letter-spacing: 0.04em;
    text-transform: uppercase;
    font-weight: 500;
  }
  .cnode-stat-value {
    font-size: 13px;
    color: var(--ink);
    font-variant-numeric: tabular-nums;
    margin-top: 2px;
  }
  .cnode-port-dot {
    position: absolute;
    width: 8px; height: 8px;
    border-radius: 50%;
    background: var(--ok);
    left: 12px; top: 12px;
  }

  /* Vertical connector with + button */
  .cconn {
    width: 0.5px;
    height: 32px;
    background: var(--line-2);
    position: relative;
  }
  .cplus {
    position: absolute;
    top: 50%; left: 50%;
    transform: translate(-50%, -50%);
    width: 22px; height: 22px;
    border-radius: 50%;
    background: var(--surface);
    border: 0.5px solid var(--line-2);
    color: var(--ink-3);
    display: grid; place-items: center;
    cursor: pointer;
    opacity: 0;
    transition: opacity 0.15s, color 0.15s, border-color 0.15s;
  }
  .cconn:hover .cplus { opacity: 1; }
  .cplus:hover { color: var(--ink); border-color: var(--line-3); }
  .cplus svg { width: 11px; height: 11px; stroke-width: 1.8; }

  /* Footer pager (bottom-right of canvas) */
  .canvas-pager {
    position: fixed;
    bottom: 24px;
    right: 24px;
    display: flex; align-items: center; gap: 6px;
    background: var(--surface);
    border: 0.5px solid var(--line-2);
    border-radius: 999px;
    padding: 4px;
    box-shadow: 0 4px 12px rgba(0,0,0,0.06);
    z-index: 5;
  }
  .canvas-pager button {
    width: 28px; height: 28px;
    border: none; background: transparent;
    border-radius: 50%;
    color: var(--ink-2);
    display: grid; place-items: center;
  }
  .canvas-pager button:hover { background: var(--surface-alt); color: var(--ink); }
  .canvas-pager button svg { width: 13px; height: 13px; stroke-width: 2; }
  .canvas-pager .pos {
    font-size: 12px;
    color: var(--ink-3);
    font-variant-numeric: tabular-nums;
    padding: 0 8px;
  }

  /* ============ NODE CONFIG DRAWER ============ */
  .scrim {
    position: fixed; inset: 0;
    background: rgba(20, 20, 18, 0.18);
    opacity: 0; pointer-events: none;
    transition: opacity 0.2s;
    z-index: 100;
    backdrop-filter: blur(2px);
  }
  .scrim.show { opacity: 1; pointer-events: auto; }
  .drawer {
    position: fixed;
    top: 0; right: 0; bottom: 0;
    width: min(440px, 92vw);
    background: var(--bg);
    border-left: 0.5px solid var(--line-2);
    transform: translateX(100%);
    transition: transform 0.26s cubic-bezier(0.2, 0.8, 0.2, 1);
    z-index: 101;
    display: flex; flex-direction: column;
    box-shadow: -16px 0 40px rgba(0,0,0,0.06);
  }
  .drawer.show { transform: translateX(0); }
  .drw-head {
    display: flex; align-items: center; justify-content: space-between;
    padding: 12px 18px;
    border-bottom: 0.5px solid var(--line);
  }
  .drw-head-l { display: flex; align-items: center; gap: 10px; min-width: 0; }
  .drw-close { width: 24px; height: 24px; border: none; background: transparent; border-radius: var(--radius); color: var(--ink-3); display: grid; place-items: center; font-size: 16px; }
  .drw-close:hover { background: var(--surface-hover); color: var(--ink); }
  .drw-icon {
    width: 24px; height: 24px;
    border-radius: 6px;
    display: grid; place-items: center;
    background: var(--surface-alt); color: var(--ink-2);
    flex-shrink: 0;
  }
  .drw-icon.outcome { background: var(--magic-soft); color: var(--magic); }
  .drw-icon svg { width: 12px; height: 12px; stroke-width: 1.6; }
  .drw-title { min-width: 0; }
  .drw-label { font-size: 10.5px; color: var(--ink-3); letter-spacing: 0.04em; text-transform: uppercase; font-weight: 500; }
  .drw-name { font-size: 13.5px; font-weight: 500; }
  .drw-body { flex: 1; overflow: auto; padding: 18px; }

  .field { margin-bottom: 18px; }
  .field-label { font-size: 12px; color: var(--ink-2); font-weight: 500; margin-bottom: 5px; display: block; }
  .field-hint { font-size: 11.5px; color: var(--ink-3); margin-top: 4px; }
  .input {
    width: 100%;
    height: 32px;
    padding: 0 10px;
    font-size: 13px;
    color: var(--ink);
    background: var(--surface);
    border: 0.5px solid var(--line-2);
    border-radius: var(--radius);
  }
  .input:focus { border-color: var(--ink-3); box-shadow: 0 0 0 3px rgba(27,27,24,0.06); }
  .sel {
    width: 100%;
    height: 32px;
    padding: 0 26px 0 10px;
    font-size: 13px;
    color: var(--ink);
    background: var(--surface);
    border: 0.5px solid var(--line-2);
    border-radius: var(--radius);
    appearance: none;
    background-image: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='10' height='10' viewBox='0 0 10 10'><path d='M2.5 4l2.5 2.5L7.5 4' stroke='%2387857C' fill='none' stroke-width='1.2' stroke-linecap='round'/></svg>");
    background-repeat: no-repeat;
    background-position: right 8px center;
  }
  .seg-row { display: inline-flex; background: var(--surface-alt); border-radius: var(--radius); padding: 2px; }
  .seg-row button { padding: 5px 11px; font-size: 12.5px; color: var(--ink-2); background: transparent; border: none; border-radius: 4px; font-weight: 450; }
  .seg-row button.active { background: var(--surface); color: var(--ink); font-weight: 500; box-shadow: 0 0 0 0.5px var(--line-2); }
  .ta {
    width: 100%;
    min-height: 96px;
    padding: 8px 10px;
    font-size: 13px;
    color: var(--ink);
    background: var(--surface);
    border: 0.5px solid var(--line-2);
    border-radius: var(--radius);
    resize: vertical;
    line-height: 1.5;
    font-family: inherit;
  }
  .ta:focus { border-color: var(--ink-3); box-shadow: 0 0 0 3px rgba(27,27,24,0.06); }

  .stat-pair {
    display: grid; grid-template-columns: 1fr 1fr;
    gap: 10px;
    margin-bottom: 20px;
  }
  .stat-card {
    background: var(--surface);
    border: 0.5px solid var(--line);
    border-radius: var(--radius-md);
    padding: 10px 12px;
  }
  .stat-card .lbl { font-size: 10.5px; color: var(--ink-3); letter-spacing: 0.04em; text-transform: uppercase; font-weight: 500; }
  .stat-card .val { font-size: 18px; font-weight: 500; margin-top: 4px; font-variant-numeric: tabular-nums; }

  .drw-foot {
    padding: 10px 18px;
    border-top: 0.5px solid var(--line);
    display: flex; gap: 6px; justify-content: space-between;
    background: var(--bg);
  }

  .view-hide { display: none !important; }
</style>
</head>
<body>

<div class="app">

  <!-- SIDEBAR -->
  <aside class="side">
    <div class="ws">
      <div class="ws-logo">B</div>
      <div>
        <div class="ws-name">BFN Incubator</div>
        <div class="ws-sub">U of T · Founder ops</div>
      </div>
      <span class="ws-caret">⌄</span>
    </div>
    <div class="nav-section">
      <a class="nav-item">
        <svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg>
        Directory
      </a>
      <a class="nav-item active">
        <svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M3 11l18-7-7 18-2.5-7.5L3 11z"/></svg>
        Campaigns
      </a>
      <a class="nav-item">
        <svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M12 4v16M4 12h16"/></svg>
        Matches
      </a>
      <a class="nav-item">
        <svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>
        Activity
      </a>
    </div>
    <div class="nav-section">
      <a class="nav-item">
        <svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 11-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 11-4 0v-.09a1.65 1.65 0 00-1-1.51 1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 11-2.83-2.83l.06-.06A1.65 1.65 0 005.4 15a1.65 1.65 0 00-1.51-1H3a2 2 0 110-4h.09A1.65 1.65 0 005.6 9 1.65 1.65 0 005.27 7.18l-.06-.06a2 2 0 112.83-2.83l.06.06A1.65 1.65 0 009.91 4.6 1.65 1.65 0 0011 3.09V3a2 2 0 114 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 112.83 2.83l-.06.06a1.65 1.65 0 00-.33 1.82 1.65 1.65 0 001.51 1H21a2 2 0 110 4h-.09a1.65 1.65 0 00-1.51 1z"/></svg>
        Settings
      </a>
    </div>
    <div class="side-foot">
      <div class="me">FB</div>
      <div>
        <div class="me-name">Femi Babaniji</div>
        <div class="me-email">ofbabaniji@gmail.com</div>
      </div>
    </div>
  </aside>

  <!-- MAIN -->
  <main>

    <!-- ===== INDEX VIEW ===== -->
    <div id="view-index">
      <div class="top">
        <div class="crumbs">
          <span class="partner">U of T</span>
          <span>BFN Incubator</span>
          <span class="sep">/</span>
          <span class="here">Campaigns</span>
        </div>
        <div class="top-actions">
          <button class="btn btn-ghost">
            <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3"/></svg>
            Export
          </button>
          <button class="btn btn-primary">
            <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M12 5v14M5 12h14"/></svg>
            New campaign
          </button>
        </div>
      </div>

      <section class="page">
        <h1 class="page-h">Campaigns</h1>
        <p class="page-sub">Founder communications that keep the network current.</p>

        <div class="pg-tabs">
          <button class="pg-tab active">
            <svg style="width:13px;height:13px;" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M13 2L3 14h7l-1 8 10-12h-7l1-8z"/></svg>
            My campaigns <span class="ct">4</span>
          </button>
          <button class="pg-tab">
            <svg style="width:13px;height:13px;" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z"/><path d="M3.27 6.96L12 12.01l8.73-5.05M12 22.08V12"/></svg>
            Templates
          </button>
        </div>

        <div class="grid">

          <!-- Card 1: Portal-ready (Active) -->
          <div class="card" data-open="portal-ready">
            <div class="card-head">
              <h2 class="card-name">Portal-ready notification</h2>
              <div style="display: flex; align-items: center; gap: 8px;">
                <span class="card-status"><span class="sdot sdot-active"></span>Active</span>
                <button class="card-more" data-menu>
                  <svg style="width:14px;height:14px;" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="6" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="18" cy="12" r="1"/></svg>
                </button>
                <div class="menu">
                  <button class="menu-item">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M12 20h9M16.5 3.5a2.121 2.121 0 113 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>
                    Edit
                  </button>
                  <button class="menu-item">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="12" cy="12" r="10"/><path d="M16 12l-4-4-4 4"/></svg>
                    Set inactive
                  </button>
                  <button class="menu-item">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/></svg>
                    Duplicate
                  </button>
                  <div class="menu-divider"></div>
                  <button class="menu-item danger">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M3 6h18M8 6V4a2 2 0 012-2h4a2 2 0 012 2v2M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/></svg>
                    Delete
                  </button>
                </div>
              </div>
            </div>

            <div class="card-meta">
              <span><b>4</b> in flight</span>
              <span><b>12</b> completed</span>
            </div>

            <div class="chain">
              <div class="node">
                <div class="node-icon trigger"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M18 8a6 6 0 10-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9z"/></svg></div>
                <div class="node-sub">Trigger</div>
                <div class="node-name">Readiness clears 65</div>
              </div>
              <div class="conn"></div>
              <div class="node">
                <div class="node-icon action"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 8l9 6 9-6M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/></svg></div>
                <div class="node-sub">Action</div>
                <div class="node-name">Send portal-ready email</div>
              </div>
              <div class="conn"></div>
              <div class="node">
                <div class="node-icon outcome"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3l1.5 4.5L18 9l-4.5 1.5L12 15l-1.5-4.5L6 9l4.5-1.5L12 3z"/></svg></div>
                <div class="node-sub">Outcome</div>
                <div class="node-name">Unlock visibility</div>
              </div>
            </div>
          </div>

          <!-- Card 2: Sparse-profile (Active) -->
          <div class="card" data-open="sparse-nudge">
            <div class="card-head">
              <h2 class="card-name">Sparse-profile nudge</h2>
              <div style="display: flex; align-items: center; gap: 8px;">
                <span class="card-status"><span class="sdot sdot-active"></span>Active</span>
                <button class="card-more" data-menu>
                  <svg style="width:14px;height:14px;" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="6" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="18" cy="12" r="1"/></svg>
                </button>
              </div>
            </div>
            <div class="card-meta">
              <span><b>11</b> in flight</span>
              <span><b>3</b> completed</span>
            </div>
            <div class="chain">
              <div class="node">
                <div class="node-icon trigger"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="10"/><path d="M12 6v6M12 18h.01"/></svg></div>
                <div class="node-sub">Trigger</div>
                <div class="node-name">Profile fields &lt; 60%</div>
              </div>
              <div class="conn"></div>
              <div class="node">
                <div class="node-icon action"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 8l9 6 9-6M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/></svg></div>
                <div class="node-sub">Action</div>
                <div class="node-name">Send nudge email + DM</div>
              </div>
              <div class="conn"></div>
              <div class="node">
                <div class="node-icon outcome"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12l5 5L20 7"/></svg></div>
                <div class="node-sub">Outcome</div>
                <div class="node-name">Profile updated</div>
              </div>
            </div>
          </div>

          <!-- Card 3: Context refresh (Inactive / draft) -->
          <div class="card" data-open="context-refresh">
            <div class="card-head">
              <h2 class="card-name">Context refresh request</h2>
              <div style="display: flex; align-items: center; gap: 8px;">
                <span class="card-status"><span class="sdot sdot-inactive"></span>Inactive</span>
                <button class="card-more" data-menu>
                  <svg style="width:14px;height:14px;" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="6" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="18" cy="12" r="1"/></svg>
                </button>
              </div>
            </div>
            <div class="card-meta">
              <span style="color: var(--ink-3);">Not yet launched</span>
            </div>
            <div class="chain">
              <div class="node">
                <div class="node-icon trigger"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="10"/><path d="M12 7v5l3 2"/></svg></div>
                <div class="node-sub">Trigger</div>
                <div class="node-name">Last update &gt; 90 days</div>
              </div>
              <div class="conn"></div>
              <div class="node">
                <div class="node-icon action"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 8l9 6 9-6M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/></svg></div>
                <div class="node-sub">Action</div>
                <div class="node-name">Send refresh request</div>
              </div>
            </div>
          </div>

          <!-- Card 4: Bulk update (Inactive / done) -->
          <div class="card" data-open="bulk-update">
            <div class="card-head">
              <h2 class="card-name">Bulk update — Mar cohort</h2>
              <div style="display: flex; align-items: center; gap: 8px;">
                <span class="card-status"><span class="sdot sdot-inactive"></span>Completed</span>
                <button class="card-more" data-menu>
                  <svg style="width:14px;height:14px;" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="6" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="18" cy="12" r="1"/></svg>
                </button>
              </div>
            </div>
            <div class="card-meta">
              <span><b>56</b> sent</span>
              <span>Sent 12d ago</span>
            </div>
            <div class="chain">
              <div class="node">
                <div class="node-icon trigger"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M16 17l5-5-5-5M21 12H9M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4"/></svg></div>
                <div class="node-sub">Trigger</div>
                <div class="node-name">Manual launch</div>
              </div>
              <div class="conn"></div>
              <div class="node">
                <div class="node-icon action"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 8l9 6 9-6M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/></svg></div>
                <div class="node-sub">Action</div>
                <div class="node-name">Send to cohort</div>
              </div>
            </div>
          </div>

        </div>
      </section>
    </div>

    <!-- ===== CANVAS VIEW ===== -->
    <div id="view-canvas" class="view-hide">
      <div class="top">
        <div class="crumbs">
          <button class="back" id="back-to-index">
            <svg style="width:11px;height:11px;" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M15 18l-6-6 6-6"/></svg>
            Campaigns
          </button>
          <span class="sep">/</span>
          <span class="here" id="canvas-title">Portal-ready notification</span>
        </div>
        <div class="top-actions">
          <button class="btn btn-ghost">Activity log</button>
          <button class="btn btn-ghost">Duplicate</button>
        </div>
      </div>

      <div class="canvas-page">
        <div class="canvas-bar">
          <div class="cb-l">
            <span class="cb-stat"><b style="color:var(--ink); font-weight:500;" id="canvas-total">15</b>&nbsp;total subscribers</span>
          </div>
          <div class="cb-r">
            <button class="btn btn-ghost">
              <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3M11 8v6M8 11h6"/></svg>
              Add step
            </button>
            <div class="togpair">
              <span id="state-label" class="on">Active</span>
              <label class="toggle"><input type="checkbox" id="active-toggle" checked /><span class="track"></span></label>
            </div>
          </div>
        </div>

        <div class="canvas-notice view-hide" id="notice">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/></svg>
          This campaign is inactive. Founders won't be added or advanced until it's set to active.
        </div>

        <div class="canvas">
          <div class="canvas-inner">

            <div class="cnode" data-node="trigger">
              <span class="cnode-port-dot"></span>
              <div class="node-icon trigger" style="left:12px; width:24px; height:24px; border-radius:6px; position:absolute; top:14px;">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M18 8a6 6 0 10-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9z"/></svg>
              </div>
              <div style="margin-left: 0;">
                <div class="cnode-label">Trigger</div>
                <div class="cnode-name">Readiness clears 65</div>
              </div>
              <div class="cnode-stats single">
                <div>
                  <div class="cnode-stat-label">Triggered (30d)</div>
                  <div class="cnode-stat-value">15</div>
                </div>
              </div>
            </div>

            <div class="cconn">
              <button class="cplus" title="Add step">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M12 5v14M5 12h14"/></svg>
              </button>
            </div>

            <div class="cnode" data-node="action">
              <span class="cnode-port-dot"></span>
              <div class="node-icon action" style="left:12px; width:24px; height:24px; border-radius:6px; position:absolute; top:14px;">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M3 8l9 6 9-6M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/></svg>
              </div>
              <div>
                <div class="cnode-label">Action</div>
                <div class="cnode-name">Send portal-ready email</div>
              </div>
              <div class="cnode-stats">
                <div>
                  <div class="cnode-stat-label">Currently</div>
                  <div class="cnode-stat-value">4</div>
                </div>
                <div>
                  <div class="cnode-stat-label">Completed</div>
                  <div class="cnode-stat-value">11</div>
                </div>
              </div>
            </div>

            <div class="cconn">
              <button class="cplus" title="Add step">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M12 5v14M5 12h14"/></svg>
              </button>
            </div>

            <div class="cnode" data-node="outcome">
              <span class="cnode-port-dot"></span>
              <div class="node-icon outcome" style="left:12px; width:24px; height:24px; border-radius:6px; position:absolute; top:14px;">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 3l1.5 4.5L18 9l-4.5 1.5L12 15l-1.5-4.5L6 9l4.5-1.5L12 3z"/></svg>
              </div>
              <div>
                <div class="cnode-label">Outcome</div>
                <div class="cnode-name">Unlock founder visibility</div>
              </div>
              <div class="cnode-stats single">
                <div>
                  <div class="cnode-stat-label">Reached</div>
                  <div class="cnode-stat-value">11</div>
                </div>
              </div>
            </div>

          </div>
        </div>

        <div class="canvas-pager">
          <button title="Zoom out"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3M8 11h6"/></svg></button>
          <span class="pos">100%</span>
          <button title="Zoom in"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3M11 8v6M8 11h6"/></svg></button>
          <span style="width:0.5px; height:18px; background:var(--line); margin: 0 2px;"></span>
          <button title="Fit to screen"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M3 9V5a2 2 0 012-2h4M21 9V5a2 2 0 00-2-2h-4M3 15v4a2 2 0 002 2h4M21 15v4a2 2 0 01-2 2h-4"/></svg></button>
        </div>
      </div>
    </div>

  </main>
</div>

<!-- ===== NODE CONFIG DRAWER ===== -->
<div class="scrim" id="scrim"></div>
<aside class="drawer" id="drawer">
  <div class="drw-head">
    <div class="drw-head-l">
      <button class="drw-close" id="drw-close">×</button>
      <div class="drw-icon" id="drw-icon">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M18 8a6 6 0 10-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9z"/></svg>
      </div>
      <div class="drw-title">
        <div class="drw-label" id="drw-label">Trigger</div>
        <div class="drw-name" id="drw-name">Readiness clears 65</div>
      </div>
    </div>
    <button class="card-more">
      <svg style="width:14px;height:14px;" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="6" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="18" cy="12" r="1"/></svg>
    </button>
  </div>
  <div class="drw-body" id="drw-body"></div>
  <div class="drw-foot">
    <button class="btn btn-ghost">Remove step</button>
    <div style="display:flex; gap:6px;">
      <button class="btn btn-ghost" id="drw-cancel">Cancel</button>
      <button class="btn btn-primary">Save</button>
    </div>
  </div>
</aside>

<script>
const indexView  = document.getElementById('view-index');
const canvasView = document.getElementById('view-canvas');

/* INDEX -> CANVAS */
document.querySelectorAll('.card[data-open]').forEach(c => {
  c.addEventListener('click', e => {
    if (e.target.closest('[data-menu]') || e.target.closest('.menu')) return;
    const titles = {
      'portal-ready': 'Portal-ready notification',
      'sparse-nudge': 'Sparse-profile nudge',
      'context-refresh': 'Context refresh request',
      'bulk-update': 'Bulk update — Mar cohort'
    };
    document.getElementById('canvas-title').textContent = titles[c.dataset.open] || 'Campaign';
    indexView.classList.add('view-hide');
    canvasView.classList.remove('view-hide');
    window.scrollTo({ top: 0, behavior: 'instant' });
  });
});

/* CANVAS -> INDEX */
document.getElementById('back-to-index').addEventListener('click', () => {
  canvasView.classList.add('view-hide');
  indexView.classList.remove('view-hide');
});

/* Three-dot menus on cards */
document.querySelectorAll('[data-menu]').forEach(btn => {
  btn.addEventListener('click', e => {
    e.stopPropagation();
    const menu = btn.parentElement.querySelector('.menu');
    if (!menu) return;
    document.querySelectorAll('.menu').forEach(m => { if (m !== menu) m.classList.remove('show'); });
    menu.classList.toggle('show');
  });
});
document.addEventListener('click', () => {
  document.querySelectorAll('.menu').forEach(m => m.classList.remove('show'));
});

/* Active/Inactive toggle */
const toggle = document.getElementById('active-toggle');
const stateLabel = document.getElementById('state-label');
const notice = document.getElementById('notice');
toggle.addEventListener('change', () => {
  if (toggle.checked) {
    stateLabel.textContent = 'Active';
    stateLabel.classList.add('on');
    notice.classList.add('view-hide');
  } else {
    stateLabel.textContent = 'Inactive';
    stateLabel.classList.remove('on');
    notice.classList.remove('view-hide');
  }
});

/* NODE -> DRAWER */
const scrim = document.getElementById('scrim');
const drawer = document.getElementById('drawer');
const drwIcon = document.getElementById('drw-icon');
const drwLabel = document.getElementById('drw-label');
const drwName = document.getElementById('drw-name');
const drwBody = document.getElementById('drw-body');

const NODE_CONFIG = {
  trigger: {
    label: 'Trigger',
    name: 'Readiness clears 65',
    iconClass: '',
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M18 8a6 6 0 10-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9z"/></svg>',
    body: `
      <div class="stat-pair">
        <div class="stat-card"><div class="lbl">Triggered (30d)</div><div class="val">15</div></div>
        <div class="stat-card"><div class="lbl">In queue</div><div class="val">4</div></div>
      </div>

      <div class="field">
        <label class="field-label">Trigger type</label>
        <select class="sel">
          <option>Field changes — Readiness score</option>
          <option>Field changes — Profile completion</option>
          <option>Manual launch</option>
          <option>Scheduled</option>
        </select>
      </div>

      <div class="field">
        <label class="field-label">Condition</label>
        <div style="display:flex; gap:6px; align-items:center;">
          <select class="sel" style="width: auto;">
            <option>≥</option><option>&gt;</option><option>=</option><option>&lt;</option>
          </select>
          <input class="input" type="number" value="65" style="width:80px;" />
        </div>
        <div class="field-hint">Founder enters this campaign when their readiness score reaches the threshold.</div>
      </div>

      <div class="field">
        <label class="field-label">Cohort filter</label>
        <select class="sel">
          <option>All cohorts</option>
          <option>U of T · Cohort 7</option>
          <option>U of T · Cohort 6</option>
        </select>
      </div>

      <div class="field">
        <label class="field-label">Re-enroll</label>
        <div class="seg-row">
          <button class="active">Once per founder</button>
          <button>Every time</button>
        </div>
      </div>
    `
  },
  action: {
    label: 'Action',
    name: 'Send portal-ready email',
    iconClass: '',
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M3 8l9 6 9-6M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/></svg>',
    body: `
      <div class="stat-pair">
        <div class="stat-card"><div class="lbl">Currently</div><div class="val">4</div></div>
        <div class="stat-card"><div class="lbl">Completed</div><div class="val">11</div></div>
      </div>

      <div class="field">
        <label class="field-label">Channel</label>
        <div class="seg-row">
          <button class="active">Email</button>
          <button>Discord DM</button>
          <button>Both</button>
        </div>
      </div>

      <div class="field">
        <label class="field-label">From</label>
        <select class="sel">
          <option>Femi Babaniji &lt;femi@bfn.co&gt;</option>
          <option>BFN team &lt;hello@bfn.co&gt;</option>
        </select>
      </div>

      <div class="field">
        <label class="field-label">Subject</label>
        <input class="input" value="Your founder profile is portal-ready" />
      </div>

      <div class="field">
        <label class="field-label">Message</label>
        <textarea class="ta">Hi {{first_name}} — your profile is now strong enough to be discovered by mentors, peers, and investors in the BFN directory. We'll start surfacing you in matches this week.</textarea>
        <div class="field-hint">Use {{first_name}}, {{company}}, {{cohort}} for personalization.</div>
      </div>

      <div class="field">
        <label class="field-label">Send timing</label>
        <select class="sel">
          <option>Immediately</option>
          <option>Next business day at 9am</option>
          <option>Wait 24 hours</option>
        </select>
      </div>
    `
  },
  outcome: {
    label: 'Outcome',
    name: 'Unlock founder visibility',
    iconClass: 'outcome',
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 3l1.5 4.5L18 9l-4.5 1.5L12 15l-1.5-4.5L6 9l4.5-1.5L12 3z"/></svg>',
    body: `
      <div class="stat-pair">
        <div class="stat-card"><div class="lbl">Reached</div><div class="val">11</div></div>
        <div class="stat-card"><div class="lbl">Skipped</div><div class="val">0</div></div>
      </div>

      <div class="field">
        <label class="field-label">Outcome type</label>
        <select class="sel">
          <option>Mark profile visible in directory</option>
          <option>Tag founder</option>
          <option>Notify operator</option>
          <option>Trigger another campaign</option>
        </select>
      </div>

      <div class="field">
        <label class="field-label">Visibility scope</label>
        <div class="seg-row">
          <button>Public</button>
          <button class="active">Cohort + mentors</button>
          <button>BFN only</button>
        </div>
      </div>

      <div class="field">
        <label class="field-label">Add tag</label>
        <input class="input" value="portal-ready" />
        <div class="field-hint">Searchable tag added to the founder profile.</div>
      </div>
    `
  }
};

document.querySelectorAll('.cnode').forEach(n => {
  n.addEventListener('click', () => {
    document.querySelectorAll('.cnode').forEach(x => x.classList.remove('selected'));
    n.classList.add('selected');
    openNode(n.dataset.node);
  });
});

function openNode(kind) {
  const c = NODE_CONFIG[kind];
  if (!c) return;
  drwLabel.textContent = c.label;
  drwName.textContent = c.name;
  drwIcon.className = 'drw-icon ' + (c.iconClass || '');
  drwIcon.innerHTML = c.icon;
  drwBody.innerHTML = c.body;
  // wire seg-rows inside drawer
  drawer.querySelectorAll('.seg-row').forEach(seg => {
    seg.querySelectorAll('button').forEach(b => {
      b.addEventListener('click', () => {
        seg.querySelectorAll('button').forEach(x => x.classList.remove('active'));
        b.classList.add('active');
      });
    });
  });
  scrim.classList.add('show');
  drawer.classList.add('show');
}
function closeDrawer() {
  scrim.classList.remove('show');
  drawer.classList.remove('show');
  document.querySelectorAll('.cnode').forEach(x => x.classList.remove('selected'));
}
document.getElementById('drw-close').addEventListener('click', closeDrawer);
document.getElementById('drw-cancel').addEventListener('click', closeDrawer);
scrim.addEventListener('click', closeDrawer);
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeDrawer(); });
</script>

</body>
</html>
```
