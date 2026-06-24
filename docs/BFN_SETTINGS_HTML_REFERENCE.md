# BFN Settings HTML Reference

This file preserves the user-provided HTML reference for the BFN settings redesign.

Implementation note: use this as the structural and interaction reference while keeping all existing data-backed settings systems, mutations, and save behavior working.

```html
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>BFN — Settings</title>
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;450;500;550&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet" />
<style>
  :root {
    /* Attio-ish palette: near-white surfaces, ink text, single subtle accent */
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
    --accent:        #2F5DD7; /* used very sparingly */
    --accent-soft:   #ECF0FB;
    --warn:          #B07300;
    --warn-soft:     #FBF3DF;
    --ok:            #1F7A4D;

    --radius:    6px;
    --radius-md: 8px;
    --radius-lg: 10px;
    --radius-pill: 999px;

    --pad-x: 24px;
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
  .mono { font-family: 'JetBrains Mono', ui-monospace, monospace; font-size: 12px; }

  button { font-family: inherit; font-size: inherit; cursor: pointer; }
  input, select { font-family: inherit; }

  /* ============ APP SHELL ============ */
  .app {
    display: grid;
    grid-template-columns: 240px 1fr;
    min-height: 100vh;
  }

  /* Sidebar (Attio-style left rail) */
  .side {
    border-right: 0.5px solid var(--line);
    background: var(--bg);
    padding: 14px 10px;
    display: flex;
    flex-direction: column;
    gap: 18px;
    position: sticky;
    top: 0;
    height: 100vh;
  }
  .ws {
    display: flex; align-items: center; gap: 8px;
    padding: 6px 8px;
    border-radius: var(--radius);
    cursor: pointer;
  }
  .ws:hover { background: var(--surface-hover); }
  .ws-logo {
    width: 22px; height: 22px;
    border-radius: 5px;
    background: var(--ink);
    color: #fff;
    display: grid; place-items: center;
    font-weight: 550; font-size: 11px;
    letter-spacing: 0;
  }
  .ws-name { font-weight: 500; font-size: 13px; }
  .ws-caret { margin-left: auto; color: var(--ink-3); font-size: 11px; }

  .nav-section { display: flex; flex-direction: column; gap: 1px; }
  .nav-label {
    padding: 4px 10px;
    font-size: 11px;
    color: var(--ink-3);
    font-weight: 450;
    letter-spacing: 0.01em;
  }
  .nav-item {
    display: flex; align-items: center; gap: 9px;
    padding: 5px 10px;
    border-radius: var(--radius);
    color: var(--ink-2);
    font-size: 13px;
    font-weight: 450;
    cursor: pointer;
    transition: background 0.08s ease;
  }
  .nav-item:hover { background: var(--surface-hover); }
  .nav-item.active {
    background: var(--surface);
    color: var(--ink);
    font-weight: 500;
    box-shadow: 0 0 0 0.5px var(--line-2), 0 1px 2px rgba(27,27,24,0.04);
  }
  .nav-icon { width: 14px; height: 14px; opacity: 0.85; flex-shrink: 0; }

  .side-foot {
    margin-top: auto;
    padding: 6px 8px;
    display: flex; align-items: center; gap: 8px;
    color: var(--ink-3);
    font-size: 12px;
  }
  .side-foot .me {
    width: 22px; height: 22px; border-radius: 50%;
    background: #D9D3C2; color: #5C4F1A;
    display: grid; place-items: center;
    font-size: 10px; font-weight: 550;
  }

  /* ============ MAIN ============ */
  main {
    display: flex;
    flex-direction: column;
    min-width: 0;
    background: var(--bg);
  }

  .top {
    display: flex; align-items: center; justify-content: space-between;
    padding: 14px var(--pad-x);
    border-bottom: 0.5px solid var(--line);
    background: var(--bg);
    position: sticky; top: 0; z-index: 10;
  }
  .crumbs { display: flex; align-items: center; gap: 8px; font-size: 13px; color: var(--ink-3); }
  .crumbs .here { color: var(--ink); font-weight: 500; }
  .crumbs .sep { color: var(--ink-4); }

  .top-actions { display: flex; align-items: center; gap: 6px; }

  .btn {
    height: 28px;
    padding: 0 11px;
    font-size: 13px;
    font-weight: 450;
    color: var(--ink-2);
    background: var(--surface);
    border: 0.5px solid var(--line-2);
    border-radius: var(--radius);
    display: inline-flex; align-items: center; gap: 6px;
    transition: background 0.08s, border-color 0.08s;
    box-shadow: 0 1px 0 rgba(27,27,24,0.02);
  }
  .btn:hover { background: var(--surface-hover); border-color: var(--line-3); color: var(--ink); }
  .btn-ghost {
    background: transparent;
    border-color: transparent;
    box-shadow: none;
    color: var(--ink-2);
  }
  .btn-ghost:hover { background: var(--surface-hover); color: var(--ink); }
  .btn-primary {
    background: var(--ink);
    border-color: var(--ink);
    color: #fff;
    box-shadow: 0 1px 0 rgba(0,0,0,0.1);
  }
  .btn-primary:hover { background: #000; border-color: #000; color: #fff; }
  .btn .kbd {
    font-size: 11px;
    color: var(--ink-3);
    padding: 1px 5px;
    border: 0.5px solid var(--line-2);
    border-radius: 4px;
    margin-left: 4px;
    font-family: 'JetBrains Mono', monospace;
  }

  /* ============ TAB RAIL ============ */
  .tabs {
    display: flex; gap: 2px;
    padding: 6px var(--pad-x) 0;
    border-bottom: 0.5px solid var(--line);
    background: var(--bg);
    position: sticky; top: 57px; z-index: 9;
  }
  .tab {
    padding: 8px 12px 10px;
    font-size: 13px;
    font-weight: 450;
    color: var(--ink-3);
    background: transparent;
    border: none;
    border-bottom: 1.5px solid transparent;
    margin-bottom: -0.5px;
    display: inline-flex; align-items: center; gap: 7px;
    transition: color 0.1s;
  }
  .tab:hover { color: var(--ink); }
  .tab.active { color: var(--ink); font-weight: 500; border-bottom-color: var(--ink); }
  .tab .badge {
    display: inline-block;
    width: 5px; height: 5px;
    border-radius: 50%;
    background: var(--warn);
  }

  /* ============ PAGE BODY ============ */
  .page {
    padding: 28px var(--pad-x) 80px;
    max-width: 760px;
  }
  .page-h {
    font-size: 18px;
    font-weight: 500;
    letter-spacing: -0.015em;
    margin: 0 0 4px;
  }
  .page-sub {
    font-size: 13px;
    color: var(--ink-3);
    margin: 0 0 28px;
  }

  .group { margin-bottom: 32px; }
  .group-h {
    font-size: 13px;
    font-weight: 500;
    color: var(--ink);
    margin: 0 0 2px;
    letter-spacing: -0.005em;
  }
  .group-sub {
    font-size: 12px;
    color: var(--ink-3);
    margin: 0 0 12px;
  }

  /* Rows */
  .row {
    display: flex; align-items: center; justify-content: space-between;
    gap: 16px;
    padding: 11px 0;
    border-bottom: 0.5px solid var(--line);
    min-height: 44px;
  }
  .row:last-child { border-bottom: none; }
  .row-l { min-width: 0; }
  .row-name { font-size: 13px; color: var(--ink); }
  .row-sub  { font-size: 12px; color: var(--ink-3); margin-top: 1px; }
  .row-r { display: flex; align-items: center; gap: 8px; flex-shrink: 0; }

  /* Segmented */
  .seg {
    display: inline-flex;
    background: var(--surface-alt);
    border-radius: var(--radius);
    padding: 2px;
  }
  .seg-btn {
    padding: 4px 10px;
    font-size: 12.5px;
    color: var(--ink-2);
    background: transparent;
    border: none;
    border-radius: 4px;
    font-weight: 450;
  }
  .seg-btn:hover { color: var(--ink); }
  .seg-btn.active {
    background: var(--surface);
    color: var(--ink);
    font-weight: 500;
    box-shadow: 0 0 0 0.5px var(--line-2), 0 1px 2px rgba(27,27,24,0.04);
  }

  /* Toggle */
  .toggle { position: relative; display: inline-block; width: 28px; height: 16px; }
  .toggle input { opacity: 0; width: 0; height: 0; }
  .track {
    position: absolute; inset: 0;
    background: #DBD9D2;
    border-radius: 999px;
    transition: 0.15s;
  }
  .track::before {
    content: '';
    position: absolute;
    left: 2px; top: 2px;
    width: 12px; height: 12px;
    background: #fff;
    border-radius: 50%;
    transition: 0.15s ease;
    box-shadow: 0 1px 2px rgba(0,0,0,0.18);
  }
  .toggle input:checked + .track { background: var(--ink); }
  .toggle input:checked + .track::before { transform: translateX(12px); }

  /* Stepper */
  .stepper {
    display: inline-flex; align-items: center;
    background: var(--surface);
    border: 0.5px solid var(--line-2);
    border-radius: var(--radius);
    overflow: hidden;
    height: 26px;
  }
  .stepper button {
    width: 24px; height: 100%;
    border: none; background: transparent;
    color: var(--ink-3);
    font-size: 14px;
  }
  .stepper button:hover { background: var(--surface-hover); color: var(--ink); }
  .stepper .v {
    min-width: 28px; text-align: center;
    font-size: 13px;
    font-variant-numeric: tabular-nums;
    border-left: 0.5px solid var(--line);
    border-right: 0.5px solid var(--line);
    height: 100%;
    display: grid; place-items: center;
  }

  /* Select */
  .sel {
    height: 28px;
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
  .sel:hover { border-color: var(--line-3); }

  /* Slider */
  input[type=range].slider {
    -webkit-appearance: none; appearance: none;
    width: 140px; height: 18px;
    background: transparent;
  }
  input[type=range].slider::-webkit-slider-runnable-track {
    height: 3px; background: var(--line-2); border-radius: 999px;
  }
  input[type=range].slider::-moz-range-track {
    height: 3px; background: var(--line-2); border-radius: 999px;
  }
  input[type=range].slider::-webkit-slider-thumb {
    -webkit-appearance: none;
    width: 14px; height: 14px;
    background: var(--surface);
    border: 0.5px solid var(--line-3);
    border-radius: 50%;
    margin-top: -5.5px;
    box-shadow: 0 1px 2px rgba(0,0,0,0.1);
  }
  input[type=range].slider::-moz-range-thumb {
    width: 14px; height: 14px;
    background: var(--surface);
    border: 0.5px solid var(--line-3);
    border-radius: 50%;
  }
  .slider-out {
    font-size: 12.5px;
    color: var(--ink-2);
    font-variant-numeric: tabular-nums;
    min-width: 32px; text-align: right;
  }

  /* Utility detail link */
  .util {
    display: inline-flex; align-items: center; gap: 4px;
    font-size: 13px;
    color: var(--ink-2);
    background: transparent;
    border: none;
    padding: 0;
    font-weight: 450;
  }
  .util:hover { color: var(--ink); }
  .util .arrow {
    transition: transform 0.12s ease;
    color: var(--ink-3);
  }
  .util:hover .arrow { transform: translateX(2px); color: var(--ink-2); }
  .util-row {
    display: flex; gap: 18px;
    padding: 4px 0;
  }

  /* Status strip */
  .strip {
    display: flex; align-items: center; justify-content: space-between;
    padding: 10px 12px;
    border-radius: var(--radius-md);
    font-size: 12.5px;
    margin-bottom: 14px;
    border: 0.5px solid var(--line);
  }
  .strip-warn { background: var(--warn-soft); border-color: rgba(176,115,0,0.18); color: #6E4900; }
  .strip-quiet { background: var(--surface-alt); }
  .strip-l { display: flex; align-items: center; gap: 10px; }
  .dot { width: 5px; height: 5px; border-radius: 50%; flex-shrink: 0; }
  .dot-ok { background: var(--ok); }
  .dot-warn { background: var(--warn); }
  .strip-link {
    background: transparent;
    border: none;
    font-size: 12.5px;
    color: inherit;
    font-weight: 500;
  }

  /* Input field */
  .inp {
    height: 28px;
    padding: 0 10px;
    font-size: 13px;
    color: var(--ink);
    background: var(--surface);
    border: 0.5px solid var(--line-2);
    border-radius: var(--radius);
    outline: none;
    width: 220px;
  }
  .inp:focus { border-color: var(--ink-3); box-shadow: 0 0 0 3px rgba(27,27,24,0.06); }

  /* ============ SAVE BAR ============ */
  .savebar {
    position: fixed;
    left: 50%;
    bottom: 24px;
    transform: translateX(-50%) translateY(100px);
    background: var(--ink);
    color: #fff;
    border-radius: 10px;
    padding: 8px 8px 8px 16px;
    display: flex; align-items: center; gap: 14px;
    font-size: 13px;
    font-weight: 450;
    box-shadow: 0 8px 24px rgba(0,0,0,0.18), 0 2px 6px rgba(0,0,0,0.12);
    transition: transform 0.22s cubic-bezier(0.2, 0.8, 0.2, 1);
    z-index: 50;
  }
  .savebar.show { transform: translateX(-50%) translateY(0); }
  .savebar .label { color: rgba(255,255,255,0.78); }
  .savebar .label b { color: #fff; font-weight: 500; }
  .savebar-actions { display: flex; gap: 4px; }
  .savebar .btn-quiet {
    background: transparent;
    border: 0.5px solid rgba(255,255,255,0.18);
    color: #fff;
    height: 28px;
    padding: 0 10px;
    font-size: 12.5px;
    border-radius: 6px;
  }
  .savebar .btn-quiet:hover { background: rgba(255,255,255,0.08); }
  .savebar .btn-go {
    background: #fff;
    border: none;
    color: var(--ink);
    height: 28px;
    padding: 0 12px;
    font-size: 12.5px;
    font-weight: 500;
    border-radius: 6px;
  }

  /* ============ DRAWER ============ */
  .scrim {
    position: fixed; inset: 0;
    background: rgba(20, 20, 18, 0.32);
    opacity: 0;
    pointer-events: none;
    transition: opacity 0.2s;
    z-index: 100;
    backdrop-filter: blur(2px);
  }
  .scrim.show { opacity: 1; pointer-events: auto; }
  .drawer {
    position: fixed;
    top: 0; right: 0; bottom: 0;
    width: min(820px, 88vw);
    background: var(--bg);
    border-left: 0.5px solid var(--line-2);
    transform: translateX(100%);
    transition: transform 0.26s cubic-bezier(0.2, 0.8, 0.2, 1);
    z-index: 101;
    display: flex;
    flex-direction: column;
    box-shadow: -16px 0 40px rgba(0,0,0,0.06);
  }
  .drawer.show { transform: translateX(0); }
  .drw-head {
    display: flex; align-items: center; justify-content: space-between;
    padding: 14px 20px;
    border-bottom: 0.5px solid var(--line);
  }
  .drw-crumb { display: flex; align-items: center; gap: 8px; font-size: 13px; color: var(--ink-3); }
  .drw-crumb .here { color: var(--ink); font-weight: 500; }
  .drw-close {
    width: 26px; height: 26px;
    border: none; background: transparent;
    border-radius: var(--radius);
    color: var(--ink-3);
    display: grid; place-items: center;
    font-size: 16px;
  }
  .drw-close:hover { background: var(--surface-hover); color: var(--ink); }

  .drw-source {
    padding: 10px 20px;
    background: var(--surface-alt);
    border-bottom: 0.5px solid var(--line);
    font-size: 12px;
    color: var(--ink-2);
    display: flex; align-items: center; gap: 14px;
  }
  .drw-source .lbl { color: var(--ink-3); }
  .drw-source .sep { color: var(--ink-4); }

  .drw-tools {
    padding: 10px 20px;
    border-bottom: 0.5px solid var(--line);
    display: flex; align-items: center; gap: 10px;
  }

  .seg-mini { display: inline-flex; background: var(--surface-alt); border-radius: var(--radius); padding: 2px; }
  .seg-mini-btn {
    padding: 3px 8px;
    font-size: 11.5px;
    color: var(--ink-2);
    background: transparent;
    border: none;
    border-radius: 4px;
    display: inline-flex; align-items: center; gap: 5px;
    font-weight: 450;
  }
  .seg-mini-btn .ct {
    font-variant-numeric: tabular-nums;
    color: var(--ink-4); font-size: 10.5px;
  }
  .seg-mini-btn.active {
    background: var(--surface);
    color: var(--ink);
    font-weight: 500;
    box-shadow: 0 0 0 0.5px var(--line-2);
  }
  .seg-mini-btn.active .ct { color: var(--ink-2); }

  .drw-body {
    flex: 1;
    overflow: auto;
    background: var(--surface);
  }

  /* Ledger */
  .ledger { width: 100%; }
  .lhead {
    display: grid; gap: 12px;
    padding: 8px 20px;
    font-size: 11px;
    color: var(--ink-3);
    border-bottom: 0.5px solid var(--line);
    background: var(--surface);
    position: sticky; top: 0; z-index: 1;
    font-weight: 450;
    letter-spacing: 0.01em;
  }
  .lrow {
    display: grid; gap: 12px;
    padding: 9px 20px;
    border-bottom: 0.5px solid var(--line);
    align-items: center;
    font-size: 13px;
  }
  .lrow:hover { background: var(--surface-alt); }

  /* Mapping ledger columns */
  .map-grid { grid-template-columns: 18px 1.1fr 18px 1.2fr 0.7fr 80px; }
  .lcheck {
    width: 13px; height: 13px;
    border: 0.5px solid var(--line-3);
    border-radius: 3px;
  }
  .larrow { color: var(--ink-4); font-size: 12px; text-align: center; }
  .lkey { color: var(--ink); }
  .lhint { font-size: 11px; color: var(--warn); margin-top: 1px; }
  .lval-pill {
    display: inline-block;
    font-family: 'JetBrains Mono', monospace;
    font-size: 11.5px;
    color: var(--ink-2);
    background: var(--surface-alt);
    padding: 2px 7px;
    border-radius: 4px;
  }
  .ltype { font-size: 12px; color: var(--ink-2); }
  .lstat { display: flex; align-items: center; gap: 6px; justify-content: flex-end; font-size: 12px; }
  .lstat-q { color: var(--ink-3); }
  .lstat-w { color: var(--warn); }
  .lpick {
    font-size: 12px;
    padding: 3px 8px;
    background: transparent;
    border: 0.5px dashed var(--line-3);
    border-radius: var(--radius);
    color: var(--ink-2);
  }
  .lpick:hover { border-style: solid; color: var(--ink); }

  /* Roster columns */
  .ros-grid { grid-template-columns: 18px 1.4fr 1.3fr 0.9fr 0.7fr 80px; }
  .av {
    width: 24px; height: 24px;
    border-radius: 50%;
    display: grid; place-items: center;
    font-size: 10.5px;
    font-weight: 550;
    flex-shrink: 0;
  }
  .av-1 { background: #EFE6D9; color: #6B4F20; }
  .av-2 { background: #DEE6F0; color: #294166; }
  .av-3 { background: #E5E1EE; color: #443873; }
  .av-4 { background: #DEEAE2; color: #1F4F38; }
  .av-5 { background: #F0DFE5; color: #6B2E45; }
  .av-6 { background: #F0E5D9; color: #6E4F1A; }
  .av-7 { background: #DDE9DC; color: #2C5727; }
  .founder { display: flex; align-items: center; gap: 10px; min-width: 0; }
  .fname { color: var(--ink); }
  .fsub  { color: var(--ink-3); font-size: 11.5px; }
  .caps { display: flex; gap: 4px; flex-wrap: wrap; }
  .cap {
    font-size: 10.5px;
    padding: 1px 6px;
    background: var(--surface-alt);
    border: 0.5px solid var(--line);
    border-radius: 4px;
    color: var(--ink-2);
  }

  .drw-foot {
    padding: 10px 20px;
    border-top: 0.5px solid var(--line);
    background: var(--bg);
    display: flex; align-items: center; justify-content: space-between;
    font-size: 12px;
    color: var(--ink-3);
  }

  /* Mini icons */
  .icon { width: 14px; height: 14px; stroke-width: 1.5; }

  /* Empty state */
  .panel-hide { display: none; }

  @media (max-width: 900px) {
    .app { grid-template-columns: 1fr; }
    .side { display: none; }
  }
</style>
</head>
<body>

<div class="app">

  <!-- =========== SIDEBAR =========== -->
  <aside class="side">
    <div class="ws">
      <div class="ws-logo">B</div>
      <div class="ws-name">Black Founder Net</div>
      <span class="ws-caret">⌄</span>
    </div>

    <div class="nav-section">
      <div class="nav-item">
        <svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M3 12L12 4l9 8M5 10v10h14V10"/></svg>
        Home
      </div>
      <div class="nav-item">
        <svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="9" cy="8" r="3"/><path d="M3 20c0-3 3-5 6-5s6 2 6 5M16 11a3 3 0 100-6M21 20c0-2.5-2-4-5-4.5"/></svg>
        Founders
      </div>
      <div class="nav-item">
        <svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M4 7h16M4 12h16M4 17h10"/></svg>
        Cohorts
      </div>
      <div class="nav-item">
        <svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M12 4v16M4 12h16"/></svg>
        Matches
      </div>
      <div class="nav-item">
        <svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>
        Activity
      </div>
    </div>

    <div class="nav-section">
      <div class="nav-label">Workspace</div>
      <div class="nav-item active">
        <svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 11-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 11-4 0v-.09a1.65 1.65 0 00-1-1.51 1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 11-2.83-2.83l.06-.06A1.65 1.65 0 005.4 15a1.65 1.65 0 00-1.51-1H3a2 2 0 110-4h.09A1.65 1.65 0 005.6 9 1.65 1.65 0 005.27 7.18l-.06-.06a2 2 0 112.83-2.83l.06.06A1.65 1.65 0 009.91 4.6 1.65 1.65 0 0011 3.09V3a2 2 0 114 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 112.83 2.83l-.06.06a1.65 1.65 0 00-.33 1.82 1.65 1.65 0 001.51 1H21a2 2 0 110 4h-.09a1.65 1.65 0 00-1.51 1z"/></svg>
        Settings
      </div>
      <div class="nav-item">
        <svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/></svg>
        Integrations
      </div>
      <div class="nav-item">
        <svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M21 11.5a8.38 8.38 0 01-.9 3.8 8.5 8.5 0 01-7.6 4.7 8.38 8.38 0 01-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 01-.9-3.8 8.5 8.5 0 014.7-7.6 8.38 8.38 0 013.8-.9h.5a8.48 8.48 0 018 8v.5z"/></svg>
        Help
      </div>
    </div>

    <div class="side-foot">
      <div class="me">DA</div>
      <div>Devon Akande</div>
    </div>
  </aside>

  <!-- =========== MAIN =========== -->
  <main>
    <!-- Top bar -->
    <div class="top">
      <div class="crumbs">
        <span>Workspace</span>
        <span class="sep">/</span>
        <span class="here">Settings</span>
      </div>
      <div class="top-actions">
        <button class="btn btn-ghost">
          <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3"/></svg>
          Export
        </button>
        <button class="btn btn-ghost">
          <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M3 7h18M3 12h18M3 17h18"/></svg>
          Open directory
        </button>
        <button class="btn">
          <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg>
          Search
          <span class="kbd">⌘K</span>
        </button>
      </div>
    </div>

    <!-- Tab rail -->
    <nav class="tabs">
      <button class="tab active" data-tab="program">Program</button>
      <button class="tab" data-tab="automation">Automation</button>
      <button class="tab" data-tab="airtable">Airtable intake</button>
      <button class="tab" data-tab="discord">Discord <span class="badge"></span></button>
      <button class="tab" data-tab="mentors">Mentors</button>
    </nav>

    <!-- ========== PROGRAM ========== -->
    <section class="page" id="panel-program">
      <h1 class="page-h">Program</h1>
      <p class="page-sub">Set what founders need to be matchable.</p>

      <div class="group">
        <div class="group-h">Requirements</div>
        <div class="group-sub">What founders must complete to be matchable.</div>

        <div class="row">
          <div class="row-l"><div class="row-name">Profile completion</div></div>
          <div class="row-r">
            <div class="seg" data-seg>
              <button class="seg-btn">Optional</button>
              <button class="seg-btn active">Required</button>
            </div>
          </div>
        </div>
        <div class="row">
          <div class="row-l"><div class="row-name">Pitch deck</div></div>
          <div class="row-r">
            <div class="seg" data-seg>
              <button class="seg-btn">Optional</button>
              <button class="seg-btn active">Required</button>
            </div>
          </div>
        </div>
        <div class="row">
          <div class="row-l"><div class="row-name">Intro call attended</div></div>
          <div class="row-r">
            <div class="seg" data-seg>
              <button class="seg-btn active">Optional</button>
              <button class="seg-btn">Required</button>
            </div>
          </div>
        </div>
      </div>

      <div class="group">
        <div class="group-h">Readiness threshold</div>
        <div class="row">
          <div class="row-l">
            <div class="row-name">Minimum readiness score</div>
            <div class="row-sub">Founders below this stay unmatched.</div>
          </div>
          <div class="row-r">
            <input type="range" class="slider" min="0" max="100" value="65" id="sl-ready" />
            <span class="slider-out" id="sl-ready-out">65</span>
          </div>
        </div>
      </div>

      <div class="group">
        <div class="group-h">Matching</div>
        <div class="row">
          <div class="row-l">
            <div class="row-name">Auto-matching</div>
            <div class="row-sub">Suggest mentors when readiness clears.</div>
          </div>
          <div class="row-r">
            <label class="toggle"><input type="checkbox" checked data-dirty><span class="track"></span></label>
          </div>
        </div>
        <div class="row">
          <div class="row-l"><div class="row-name">Founders can decline matches</div></div>
          <div class="row-r">
            <label class="toggle"><input type="checkbox" checked data-dirty><span class="track"></span></label>
          </div>
        </div>
      </div>

      <div class="group">
        <div class="group-h">Role limits</div>
        <div class="row">
          <div class="row-l"><div class="row-name">Mentors per founder</div></div>
          <div class="row-r">
            <div class="stepper" data-stepper data-min="1" data-max="10"><button data-step="-1">−</button><span class="v">3</span><button data-step="1">+</button></div>
          </div>
        </div>
        <div class="row">
          <div class="row-l"><div class="row-name">Founders per mentor</div></div>
          <div class="row-r">
            <div class="stepper" data-stepper data-min="1" data-max="20"><button data-step="-1">−</button><span class="v">5</span><button data-step="1">+</button></div>
          </div>
        </div>
      </div>
    </section>

    <!-- ========== AUTOMATION ========== -->
    <section class="page panel-hide" id="panel-automation">
      <h1 class="page-h">Automation</h1>
      <p class="page-sub">Notifications and matcher behavior.</p>

      <div class="group">
        <div class="group-h">Notifications</div>
        <div class="row">
          <div class="row-l"><div class="row-name">New founder accepted</div></div>
          <div class="row-r"><label class="toggle"><input type="checkbox" checked data-dirty><span class="track"></span></label></div>
        </div>
        <div class="row">
          <div class="row-l"><div class="row-name">Match proposed</div></div>
          <div class="row-r"><label class="toggle"><input type="checkbox" checked data-dirty><span class="track"></span></label></div>
        </div>
        <div class="row">
          <div class="row-l">
            <div class="row-name">Weekly digest</div>
            <div class="row-sub">Sent to operators every Monday.</div>
          </div>
          <div class="row-r"><label class="toggle"><input type="checkbox" data-dirty><span class="track"></span></label></div>
        </div>
      </div>

      <div class="group">
        <div class="group-h">Matching</div>
        <div class="row">
          <div class="row-l">
            <div class="row-name">Run matcher automatically</div>
            <div class="row-sub">Hourly when readiness changes.</div>
          </div>
          <div class="row-r"><label class="toggle"><input type="checkbox" checked data-dirty><span class="track"></span></label></div>
        </div>
        <div class="row">
          <div class="row-l">
            <div class="row-name">Confidence threshold</div>
            <div class="row-sub">Below this, matches need manual review.</div>
          </div>
          <div class="row-r">
            <input type="range" class="slider" min="50" max="95" value="78" id="sl-conf" />
            <span class="slider-out" id="sl-conf-out">0.78</span>
          </div>
        </div>
      </div>

      <div class="util-row">
        <button class="util">View email templates <span class="arrow">→</span></button>
        <button class="util">View matching rules <span class="arrow">→</span></button>
      </div>
    </section>

    <!-- ========== AIRTABLE ========== -->
    <section class="page panel-hide" id="panel-airtable">
      <h1 class="page-h">Airtable intake</h1>
      <p class="page-sub">How records flow from Airtable into BFN.</p>

      <div class="group">
        <div class="group-h">Intake</div>
        <div class="row">
          <div class="row-l"><div class="row-name">Sync mode</div></div>
          <div class="row-r">
            <div class="seg" data-seg>
              <button class="seg-btn">All records</button>
              <button class="seg-btn active">Accepted only</button>
            </div>
          </div>
        </div>
        <div class="row">
          <div class="row-l">
            <div class="row-name">Publish policy</div>
            <div class="row-sub">When records become founder profiles.</div>
          </div>
          <div class="row-r">
            <select class="sel">
              <option>Auto-publish</option>
              <option>Manual review</option>
            </select>
          </div>
        </div>
        <div class="row">
          <div class="row-l"><div class="row-name">Default visibility</div></div>
          <div class="row-r">
            <div class="seg" data-seg>
              <button class="seg-btn">Public</button>
              <button class="seg-btn active">Cohort</button>
              <button class="seg-btn">Private</button>
            </div>
          </div>
        </div>
      </div>

      <div class="strip strip-warn">
        <div class="strip-l">
          <span class="dot dot-warn"></span>
          <span>3 records need attention</span>
        </div>
        <button class="strip-link" data-open="airtable-issues">Review →</button>
      </div>

      <div class="util-row">
        <button class="util" data-open="airtable-mapping">View mapping details <span class="arrow">→</span></button>
        <button class="util" data-open="airtable-sync">View sync details <span class="arrow">→</span></button>
      </div>
    </section>

    <!-- ========== DISCORD ========== -->
    <section class="page panel-hide" id="panel-discord">
      <h1 class="page-h">Discord</h1>
      <p class="page-sub">Where founder match runtime gets published.</p>

      <div class="group">
        <div class="group-h">Portal</div>
        <div class="row">
          <div class="row-l"><div class="row-name">Founder portal</div></div>
          <div class="row-r">
            <select class="sel">
              <option>BFN · Cohort 7</option>
              <option>BFN · Cohort 6</option>
            </select>
          </div>
        </div>
        <div class="row">
          <div class="row-l"><div class="row-name">Guild</div></div>
          <div class="row-r">
            <select class="sel"><option>Black Founder Network</option></select>
          </div>
        </div>
        <div class="row">
          <div class="row-l"><div class="row-name">Channel</div></div>
          <div class="row-r">
            <select class="sel">
              <option>#cohort-7-lounge</option>
              <option>#general</option>
            </select>
          </div>
        </div>
        <div class="row">
          <div class="row-l">
            <div class="row-name">Publish live runtime</div>
            <div class="row-sub">Mirror match events into the channel.</div>
          </div>
          <div class="row-r"><label class="toggle"><input type="checkbox" checked data-dirty><span class="track"></span></label></div>
        </div>
      </div>

      <div class="strip strip-warn">
        <div class="strip-l">
          <span class="dot dot-warn"></span>
          <span>2 founders missing Discord link</span>
        </div>
        <button class="strip-link" data-open="discord-roster">Resolve →</button>
      </div>

      <div class="util-row">
        <button class="util" data-open="discord-roster">View connection roster <span class="arrow">→</span></button>
        <button class="util" data-open="discord-proposals">Pending proposals (2) <span class="arrow">→</span></button>
      </div>
    </section>

    <!-- ========== MENTORS ========== -->
    <section class="page panel-hide" id="panel-mentors">
      <h1 class="page-h">Mentors</h1>
      <p class="page-sub">Invite mentors and how they get assigned.</p>

      <div class="group">
        <div class="group-h">Mentors</div>
        <div class="row">
          <div class="row-l">
            <div class="row-name">Invite mentor</div>
            <div class="row-sub">Email a sign-up link.</div>
          </div>
          <div class="row-r">
            <input type="email" class="inp" placeholder="name@example.com" />
            <button class="btn">Send invite</button>
          </div>
        </div>
      </div>

      <div class="group">
        <div class="group-h">Assignment</div>
        <div class="row">
          <div class="row-l">
            <div class="row-name">Mode</div>
            <div class="row-sub">How mentors are paired with founders.</div>
          </div>
          <div class="row-r">
            <div class="seg" data-seg>
              <button class="seg-btn">Manual</button>
              <button class="seg-btn active">Suggested</button>
              <button class="seg-btn">Auto</button>
            </div>
          </div>
        </div>
        <div class="row">
          <div class="row-l"><div class="row-name">Default cohort</div></div>
          <div class="row-r"><select class="sel"><option>Cohort 7</option><option>Cohort 6</option></select></div>
        </div>
      </div>

      <div class="util-row">
        <button class="util" data-open="mentor-registry">View registry (24) <span class="arrow">→</span></button>
        <button class="util" data-open="mentor-assignments">View assignments <span class="arrow">→</span></button>
      </div>
    </section>

  </main>
</div>

<!-- =========== SAVE BAR =========== -->
<div class="savebar" id="savebar">
  <span class="label"><b id="dirty-count">1</b> unsaved change</span>
  <div class="savebar-actions">
    <button class="btn-quiet" id="reset-btn">Reset</button>
    <button class="btn-go" id="save-btn">Save</button>
  </div>
</div>

<!-- =========== SCRIM + DRAWER =========== -->
<div class="scrim" id="scrim"></div>

<aside class="drawer" id="drawer">
  <div class="drw-head">
    <div class="drw-crumb">
      <button class="drw-close" id="drw-close" aria-label="Close">×</button>
      <span id="drw-section">Airtable intake</span>
      <span class="sep">/</span>
      <span class="here" id="drw-title">Field mappings</span>
    </div>
    <div style="display:flex; gap:6px;" id="drw-tools-r"></div>
  </div>

  <div class="drw-source" id="drw-source"></div>

  <div class="drw-tools" id="drw-tools"></div>

  <div class="drw-body" id="drw-body"></div>

  <div class="drw-foot" id="drw-foot"></div>
</aside>

<script>
/* =========================
   STATE
========================= */
const dirty = new Set();
const savebar = document.getElementById('savebar');
const dirtyCount = document.getElementById('dirty-count');

function bump(id) {
  dirty.add(id);
  refreshSavebar();
}
function refreshSavebar() {
  const n = dirty.size;
  if (n > 0) {
    savebar.classList.add('show');
    dirtyCount.textContent = n;
    document.querySelector('#savebar .label').innerHTML =
      `<b>${n}</b> unsaved change${n === 1 ? '' : 's'}`;
  } else {
    savebar.classList.remove('show');
  }
}
document.getElementById('save-btn').addEventListener('click', () => {
  dirty.clear();
  refreshSavebar();
});
document.getElementById('reset-btn').addEventListener('click', () => {
  dirty.clear();
  refreshSavebar();
});

/* =========================
   TABS
========================= */
const tabs = document.querySelectorAll('.tab');
const panels = document.querySelectorAll('.page');
tabs.forEach(t => t.addEventListener('click', () => {
  tabs.forEach(x => x.classList.remove('active'));
  t.classList.add('active');
  panels.forEach(p => p.classList.add('panel-hide'));
  document.getElementById('panel-' + t.dataset.tab).classList.remove('panel-hide');
  window.scrollTo({ top: 0, behavior: 'instant' });
}));

/* =========================
   SEGMENTED
========================= */
document.querySelectorAll('[data-seg]').forEach((seg, i) => {
  const id = 'seg-' + i;
  seg.querySelectorAll('.seg-btn').forEach(btn => btn.addEventListener('click', () => {
    if (btn.classList.contains('active')) return;
    seg.querySelectorAll('.seg-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    bump(id);
  }));
});

/* =========================
   STEPPERS
========================= */
document.querySelectorAll('[data-stepper]').forEach((st, i) => {
  const id = 'step-' + i;
  const v = st.querySelector('.v');
  const min = parseInt(st.dataset.min, 10);
  const max = parseInt(st.dataset.max, 10);
  st.querySelectorAll('button').forEach(b => b.addEventListener('click', () => {
    let n = parseInt(v.textContent, 10) + parseInt(b.dataset.step, 10);
    n = Math.max(min, Math.min(max, n));
    v.textContent = n;
    bump(id);
  }));
});

/* =========================
   SLIDERS
========================= */
const slReady = document.getElementById('sl-ready');
const slReadyOut = document.getElementById('sl-ready-out');
slReady.addEventListener('input', e => {
  slReadyOut.textContent = Math.round(+e.target.value);
  bump('sl-ready');
});
const slConf = document.getElementById('sl-conf');
const slConfOut = document.getElementById('sl-conf-out');
slConf.addEventListener('input', e => {
  slConfOut.textContent = (+e.target.value / 100).toFixed(2);
  bump('sl-conf');
});

/* =========================
   TOGGLES (mark dirty)
========================= */
document.querySelectorAll('input[type=checkbox][data-dirty]').forEach((tg, i) => {
  tg.addEventListener('change', () => bump('tog-' + i));
});

/* =========================
   DRAWER
========================= */
const scrim = document.getElementById('scrim');
const drawer = document.getElementById('drawer');
const drwSection = document.getElementById('drw-section');
const drwTitle = document.getElementById('drw-title');
const drwSource = document.getElementById('drw-source');
const drwTools = document.getElementById('drw-tools');
const drwToolsR = document.getElementById('drw-tools-r');
const drwBody = document.getElementById('drw-body');
const drwFoot = document.getElementById('drw-foot');

document.getElementById('drw-close').addEventListener('click', closeDrawer);
scrim.addEventListener('click', closeDrawer);
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') closeDrawer();
});

function openDrawer(kind) {
  const c = drawerContent[kind];
  if (!c) return;
  drwSection.textContent = c.section;
  drwTitle.textContent = c.title;
  drwSource.innerHTML = c.source;
  drwTools.innerHTML = c.tools;
  drwToolsR.innerHTML = c.toolsR || '';
  drwBody.innerHTML = c.body;
  drwFoot.innerHTML = c.foot;

  // wire mini segs inside drawer
  drawer.querySelectorAll('.seg-mini-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      btn.parentElement.querySelectorAll('.seg-mini-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
    });
  });

  scrim.classList.add('show');
  drawer.classList.add('show');
}
function closeDrawer() {
  scrim.classList.remove('show');
  drawer.classList.remove('show');
}

document.querySelectorAll('[data-open]').forEach(el => {
  el.addEventListener('click', () => openDrawer(el.dataset.open));
});

/* =========================
   DRAWER CONTENT
========================= */
const drawerContent = {

  /* ---------- AIRTABLE: MAPPINGS ---------- */
  'airtable-mapping': {
    section: 'Airtable intake',
    title: 'Field mappings',
    source: `
      <span><span class="lbl">Base</span>&nbsp; BFN Founder Intake</span>
      <span class="sep">·</span>
      <span><span class="lbl">Table</span>&nbsp; Applicants</span>
      <span class="sep">·</span>
      <span><span class="lbl">Coverage</span>&nbsp; <span class="mono">23 / 27</span></span>
      <span class="sep">·</span>
      <span style="color: var(--warn);">2 issues</span>
    `,
    toolsR: `
      <button class="btn btn-ghost">Re-scan</button>
      <button class="btn">Add mapping</button>
    `,
    tools: `
      <input type="text" class="inp" placeholder="Search fields…" style="flex:1; max-width: 240px;" />
      <div class="seg-mini">
        <button class="seg-mini-btn active">All <span class="ct">27</span></button>
        <button class="seg-mini-btn">Mapped <span class="ct">23</span></button>
        <button class="seg-mini-btn">Unmapped <span class="ct">2</span></button>
        <button class="seg-mini-btn">Issues <span class="ct">2</span></button>
      </div>
    `,
    body: `
      <div class="lhead map-grid">
        <div></div>
        <div>Source field (Airtable)</div>
        <div></div>
        <div>BFN field</div>
        <div>Type</div>
        <div style="text-align:right;">Status</div>
      </div>

      ${mapRow('Full Name', 'founder.name', 'text', 'ok', 'Mapped')}
      ${mapRow('Email', 'founder.email', 'email', 'ok', 'Mapped')}
      ${mapRow('Company', 'founder.company', 'text', 'ok', 'Mapped')}
      ${mapRow('Stage', 'founder.stage', 'enum · 6', 'ok', 'Mapped')}
      ${mapRowWarn('Funding Raised', '"$2.4M" → number', 'founder.funding_raised', 'number', 'Type mismatch')}
      ${mapRow('Sector', 'founder.sector', 'multi-select', 'ok', 'Mapped')}
      ${mapRow('Pitch Deck URL', 'founder.deck_url', 'url', 'ok', 'Mapped')}
      ${mapRowUnmapped('Referral Source', 'required by program')}
      ${mapRow('Intro Call Date', 'founder.intro_call_at', 'datetime', 'ok', 'Mapped')}
      ${mapRow('Cohort', 'founder.cohort_id', 'ref', 'ok', 'Mapped')}
      ${mapRow('LinkedIn', 'founder.linkedin_url', 'url', 'ok', 'Mapped')}
      ${mapRow('Created At', 'founder.created_at', 'datetime', 'ok', 'Mapped')}
    `,
    foot: `
      <span>Last sync 2m ago · Webhook healthy</span>
      <div style="display:flex; gap:6px;">
        <button class="btn btn-ghost">Close</button>
        <button class="btn btn-primary">Save mapping</button>
      </div>
    `
  },

  /* ---------- AIRTABLE: SYNC ---------- */
  'airtable-sync': {
    section: 'Airtable intake',
    title: 'Sync details',
    source: `
      <span><span class="lbl">Webhook</span>&nbsp; <span class="mono">whk_a4f2…b189</span></span>
      <span class="sep">·</span>
      <span><span class="lbl">Status</span>&nbsp; <span style="color: var(--ok);">Healthy</span></span>
      <span class="sep">·</span>
      <span><span class="lbl">Last event</span>&nbsp; 2m ago</span>
    `,
    tools: `
      <div class="seg-mini">
        <button class="seg-mini-btn active">Recent <span class="ct">24h</span></button>
        <button class="seg-mini-btn">Errors <span class="ct">2</span></button>
        <button class="seg-mini-btn">Retries <span class="ct">1</span></button>
      </div>
    `,
    toolsR: `<button class="btn btn-ghost">Test webhook</button>`,
    body: `
      <div class="lhead" style="grid-template-columns: 90px 1fr 110px 80px;">
        <div>Time</div>
        <div>Event</div>
        <div>Record</div>
        <div style="text-align:right;">Status</div>
      </div>
      ${syncRow('2m ago', 'record.updated', 'rec_8a21b', 'ok', '200')}
      ${syncRow('14m ago', 'record.created', 'rec_8a14c', 'ok', '200')}
      ${syncRow('1h ago', 'record.updated', 'rec_82f01', 'ok', '200')}
      ${syncRow('3h ago', 'record.deleted', 'rec_77eaa', 'ok', '200')}
      ${syncRow('5h ago', 'record.updated', 'rec_8a21b', 'warn', '422 type')}
      ${syncRow('5h ago', 'record.created', 'rec_8a21b', 'warn', '422 type')}
      ${syncRow('11h ago', 'record.updated', 'rec_71ab2', 'ok', '200')}
      ${syncRow('14h ago', 'record.updated', 'rec_71b03', 'ok', '200')}
      ${syncRow('19h ago', 'record.created', 'rec_70cc0', 'ok', '200')}
      ${syncRow('22h ago', 'record.updated', 'rec_70a4e', 'ok', '200')}
    `,
    foot: `
      <span>Showing 10 of 142 events · 24h window</span>
      <div style="display:flex; gap:6px;">
        <button class="btn btn-ghost">Close</button>
      </div>
    `
  },

  /* ---------- AIRTABLE ISSUES (alias) ---------- */
  'airtable-issues': null, // set below

  /* ---------- DISCORD: ROSTER ---------- */
  'discord-roster': {
    section: 'Discord',
    title: 'Connection roster',
    source: `
      <span><span class="lbl">Guild</span>&nbsp; Black Founder Network</span>
      <span class="sep">·</span>
      <span><span class="lbl">Channel</span>&nbsp; #cohort-7-lounge</span>
      <span class="sep">·</span>
      <span><span class="lbl">Members</span>&nbsp; <span class="mono">31</span></span>
    `,
    toolsR: `
      <button class="btn btn-ghost">Refresh</button>
      <button class="btn">Send invite link</button>
    `,
    tools: `
      <input type="text" class="inp" placeholder="Search founders…" style="flex:1; max-width: 240px;" />
      <div class="seg-mini">
        <button class="seg-mini-btn active">All <span class="ct">31</span></button>
        <button class="seg-mini-btn">Linked <span class="ct">29</span></button>
        <button class="seg-mini-btn">Unlinked <span class="ct">2</span></button>
        <button class="seg-mini-btn">Stale <span class="ct">3</span></button>
      </div>
    `,
    body: `
      <div class="lhead ros-grid">
        <div></div>
        <div>Founder</div>
        <div>Discord member</div>
        <div>Capabilities</div>
        <div>Last seen</div>
        <div style="text-align:right;">Status</div>
      </div>
      ${rosUnlinked('AO', 'av-1', 'Ada Okonkwo', 'Cohort 7 · Founder')}
      ${rosUnlinked('JM', 'av-2', 'Jamal Mensah', 'Cohort 7 · Founder')}
      ${rosStale('SI', 'av-3', 'Simi Ibrahim', 'Cohort 6 · Mentor', 'simi_i', 'simi_i#4421', ['DM','Roles'], '21d ago')}
      ${rosOk('MR', 'av-4', 'Maya Rodriguez', 'Cohort 7 · Founder', 'maya.r', 'maya.r#0184', ['DM','Mentions','Roles'], '2h ago')}
      ${rosOk('DK', 'av-5', 'Dani Kwame', 'Cohort 7 · Founder', 'dani.k', 'dani.k#9920', ['DM','Roles'], '1h ago')}
      ${rosOk('TN', 'av-6', 'Tope Nwankwo', 'Cohort 7 · Founder', 'topen', 'topen#1102', ['DM','Mentions'], '4h ago')}
      ${rosOk('RA', 'av-7', 'Renee Adeyemi', 'Cohort 6 · Mentor', 'renee.a', 'renee.a#5567', ['DM','Roles','Audit'], '12m ago')}
      ${rosOk('EO', 'av-1', 'Eze Onuoha', 'Cohort 7 · Founder', 'eze_o', 'eze_o#3398', ['DM','Roles'], '3h ago')}
      ${rosOk('KW', 'av-2', 'Kojo Wilson', 'Cohort 7 · Founder', 'kojow', 'kojow#6611', ['DM'], '8h ago')}
      ${rosOk('NB', 'av-3', 'Nia Brown', 'Cohort 7 · Founder', 'niab', 'niab#0042', ['DM','Mentions'], '6h ago')}
      ${rosOk('AY', 'av-4', 'Ade Yusuf', 'Cohort 7 · Founder', 'adey', 'adey#1209', ['DM'], '10h ago')}
    `,
    foot: `
      <span>Showing 11 of 31 · Roster synced 4m ago</span>
      <div style="display:flex; gap:6px;">
        <button class="btn btn-ghost">Close</button>
        <button class="btn btn-primary">Bulk relink</button>
      </div>
    `
  },

  /* ---------- DISCORD: PROPOSALS ---------- */
  'discord-proposals': {
    section: 'Discord',
    title: 'Pending proposals',
    source: `<span><span class="lbl">Queue</span>&nbsp; 2 awaiting review</span>`,
    tools: ``,
    body: `
      <div class="lhead" style="grid-template-columns: 1.5fr 1.5fr 100px 110px;">
        <div>Founder</div>
        <div>Mentor</div>
        <div>Confidence</div>
        <div style="text-align:right;">Action</div>
      </div>
      ${proposalRow('AO','av-1','Ada Okonkwo','SI','av-3','Simi Ibrahim', '0.82')}
      ${proposalRow('JM','av-2','Jamal Mensah','RA','av-7','Renee Adeyemi', '0.71')}
    `,
    foot: `
      <span>Approving sends a Discord DM to both parties</span>
      <div style="display:flex; gap:6px;">
        <button class="btn btn-ghost">Close</button>
      </div>
    `
  },

  /* ---------- MENTOR REGISTRY ---------- */
  'mentor-registry': {
    section: 'Mentors',
    title: 'Registry',
    source: `<span><span class="lbl">Total</span>&nbsp; <span class="mono">24</span></span><span class="sep">·</span><span><span class="lbl">Active</span>&nbsp; <span class="mono">19</span></span>`,
    tools: `
      <input type="text" class="inp" placeholder="Search mentors…" style="flex:1; max-width: 240px;" />
      <div class="seg-mini">
        <button class="seg-mini-btn active">All <span class="ct">24</span></button>
        <button class="seg-mini-btn">Active <span class="ct">19</span></button>
        <button class="seg-mini-btn">Paused <span class="ct">3</span></button>
        <button class="seg-mini-btn">Pending <span class="ct">2</span></button>
      </div>
    `,
    toolsR: `<button class="btn">Invite mentor</button>`,
    body: `
      <div class="lhead" style="grid-template-columns: 1.4fr 1fr 1fr 80px 80px;">
        <div>Mentor</div>
        <div>Expertise</div>
        <div>Capacity</div>
        <div>Founders</div>
        <div style="text-align:right;">Status</div>
      </div>
      ${mentorRow('SI','av-3','Simi Ibrahim', 'Product · Growth', '5', '3', 'Active')}
      ${mentorRow('RA','av-7','Renee Adeyemi', 'Engineering', '4', '4', 'Active')}
      ${mentorRow('JT','av-1','Jordan Taylor', 'GTM · Sales', '6', '2', 'Active')}
      ${mentorRow('NB','av-3','Nadia Bello', 'Finance', '3', '1', 'Active')}
      ${mentorRow('KP','av-4','Kemi Pearce', 'Design', '5', '0', 'Active')}
      ${mentorRow('OO','av-5','Olu Onyeka', 'Hardware', '2', '2', 'Active')}
      ${mentorRow('TF','av-6','Tomi Fadipe', 'Hiring', '4', '0', 'Paused')}
    `,
    foot: `<span>Showing 7 of 24</span><div style="display:flex; gap:6px;"><button class="btn btn-ghost">Close</button></div>`
  },

  /* ---------- MENTOR ASSIGNMENTS ---------- */
  'mentor-assignments': {
    section: 'Mentors',
    title: 'Assignments',
    source: `<span><span class="lbl">Active pairings</span>&nbsp; <span class="mono">12</span></span>`,
    tools: `
      <div class="seg-mini">
        <button class="seg-mini-btn active">Active <span class="ct">12</span></button>
        <button class="seg-mini-btn">Suggested <span class="ct">4</span></button>
        <button class="seg-mini-btn">Ended <span class="ct">8</span></button>
      </div>
    `,
    body: `
      <div class="lhead" style="grid-template-columns: 1.3fr 1.3fr 90px 110px 80px;">
        <div>Mentor</div>
        <div>Founder</div>
        <div>Started</div>
        <div>Last session</div>
        <div style="text-align:right;">Status</div>
      </div>
      ${assignRow('Simi Ibrahim','av-3','Ada Okonkwo','av-1','Mar 12','3d ago','Active')}
      ${assignRow('Renee Adeyemi','av-7','Maya Rodriguez','av-4','Mar 14','1d ago','Active')}
      ${assignRow('Jordan Taylor','av-1','Tope Nwankwo','av-6','Mar 18','6d ago','Active')}
      ${assignRow('Nadia Bello','av-3','Eze Onuoha','av-1','Mar 20','12d ago','Active')}
      ${assignRow('Kemi Pearce','av-4','Dani Kwame','av-5','Mar 22','—','Active')}
    `,
    foot: `<span>5 of 12</span><div style="display:flex; gap:6px;"><button class="btn btn-ghost">Close</button></div>`
  }
};

// alias
drawerContent['airtable-issues'] = drawerContent['airtable-mapping'];

/* =========================
   ROW BUILDERS
========================= */
function mapRow(src, tgt, type, status, statusText) {
  return `
    <div class="lrow map-grid">
      <div class="lcheck"></div>
      <div><span class="lkey">${src}</span></div>
      <div class="larrow">→</div>
      <div><span class="lval-pill">${tgt}</span></div>
      <div class="ltype">${type}</div>
      <div class="lstat lstat-q"><span class="dot dot-${status === 'ok' ? 'ok' : 'warn'}"></span>${statusText}</div>
    </div>
  `;
}
function mapRowWarn(src, hint, tgt, type, statusText) {
  return `
    <div class="lrow map-grid">
      <div class="lcheck"></div>
      <div><div class="lkey">${src}</div><div class="lhint">${hint}</div></div>
      <div class="larrow">→</div>
      <div><span class="lval-pill">${tgt}</span></div>
      <div class="ltype">${type}</div>
      <div class="lstat lstat-w"><span class="dot dot-warn"></span>${statusText}</div>
    </div>
  `;
}
function mapRowUnmapped(src, hint) {
  return `
    <div class="lrow map-grid">
      <div class="lcheck"></div>
      <div><div class="lkey">${src}</div><div class="lhint">${hint}</div></div>
      <div class="larrow" style="color: var(--ink-4);">→</div>
      <div><button class="lpick">Pick BFN field…</button></div>
      <div class="ltype" style="color: var(--ink-4);">—</div>
      <div class="lstat lstat-w"><span class="dot dot-warn"></span>Unmapped</div>
    </div>
  `;
}
function syncRow(time, event, rec, status, code) {
  const cls = status === 'ok' ? 'lstat-q' : 'lstat-w';
  return `
    <div class="lrow" style="grid-template-columns: 90px 1fr 110px 80px;">
      <div style="color: var(--ink-3); font-size: 12px;">${time}</div>
      <div><span class="mono">${event}</span></div>
      <div><span class="lval-pill">${rec}</span></div>
      <div class="lstat ${cls}"><span class="dot dot-${status === 'ok' ? 'ok' : 'warn'}"></span>${code}</div>
    </div>
  `;
}
function rosOk(initials, avCls, name, sub, dn, tag, caps, seen) {
  return `
    <div class="lrow ros-grid">
      <div class="lcheck"></div>
      <div class="founder">
        <div class="av ${avCls}">${initials}</div>
        <div><div class="fname">${name}</div><div class="fsub">${sub}</div></div>
      </div>
      <div>
        <div class="mono" style="color: var(--ink-2);">${dn}</div>
        <div class="fsub">${tag}</div>
      </div>
      <div><div class="caps">${caps.map(c => `<span class="cap">${c}</span>`).join('')}</div></div>
      <div class="fsub">${seen}</div>
      <div class="lstat lstat-q"><span class="dot dot-ok"></span>Linked</div>
    </div>
  `;
}
function rosStale(initials, avCls, name, sub, dn, tag, caps, seen) {
  return `
    <div class="lrow ros-grid">
      <div class="lcheck"></div>
      <div class="founder">
        <div class="av ${avCls}">${initials}</div>
        <div><div class="fname">${name}</div><div class="fsub">${sub}</div></div>
      </div>
      <div>
        <div class="mono" style="color: var(--ink-2);">${dn}</div>
        <div class="fsub">${tag}</div>
      </div>
      <div><div class="caps">${caps.map(c => `<span class="cap">${c}</span>`).join('')}</div></div>
      <div class="fsub">${seen}</div>
      <div class="lstat lstat-w"><span class="dot dot-warn"></span>Stale</div>
    </div>
  `;
}
function rosUnlinked(initials, avCls, name, sub) {
  return `
    <div class="lrow ros-grid">
      <div class="lcheck"></div>
      <div class="founder">
        <div class="av ${avCls}">${initials}</div>
        <div><div class="fname">${name}</div><div class="fsub">${sub}</div></div>
      </div>
      <div><button class="lpick">Link Discord member…</button></div>
      <div class="fsub">—</div>
      <div class="fsub">—</div>
      <div class="lstat lstat-w"><span class="dot dot-warn"></span>Unlinked</div>
    </div>
  `;
}
function proposalRow(fI, fAv, fN, mI, mAv, mN, conf) {
  return `
    <div class="lrow" style="grid-template-columns: 1.5fr 1.5fr 100px 110px;">
      <div class="founder">
        <div class="av ${fAv}">${fI}</div>
        <div><div class="fname">${fN}</div><div class="fsub">Founder</div></div>
      </div>
      <div class="founder">
        <div class="av ${mAv}">${mI}</div>
        <div><div class="fname">${mN}</div><div class="fsub">Mentor</div></div>
      </div>
      <div class="mono">${conf}</div>
      <div style="display:flex; gap:6px; justify-content:flex-end;">
        <button class="btn btn-ghost" style="height:24px; padding:0 8px; font-size:12px;">Decline</button>
        <button class="btn" style="height:24px; padding:0 8px; font-size:12px;">Approve</button>
      </div>
    </div>
  `;
}
function mentorRow(initials, avCls, name, expertise, cap, founders, status) {
  const dot = status === 'Active' ? 'dot-ok' : 'dot-warn';
  return `
    <div class="lrow" style="grid-template-columns: 1.4fr 1fr 1fr 80px 80px;">
      <div class="founder">
        <div class="av ${avCls}">${initials}</div>
        <div><div class="fname">${name}</div></div>
      </div>
      <div style="color: var(--ink-2);">${expertise}</div>
      <div><span class="mono">${founders}/${cap}</span></div>
      <div class="mono" style="color: var(--ink-2);">${founders}</div>
      <div class="lstat lstat-q"><span class="dot ${dot}"></span>${status}</div>
    </div>
  `;
}
function assignRow(mentor, mAv, founder, fAv, started, last, status) {
  const mInit = mentor.split(' ').map(s => s[0]).join('').slice(0,2);
  const fInit = founder.split(' ').map(s => s[0]).join('').slice(0,2);
  return `
    <div class="lrow" style="grid-template-columns: 1.3fr 1.3fr 90px 110px 80px;">
      <div class="founder">
        <div class="av ${mAv}">${mInit}</div>
        <div><div class="fname">${mentor}</div></div>
      </div>
      <div class="founder">
        <div class="av ${fAv}">${fInit}</div>
        <div><div class="fname">${founder}</div></div>
      </div>
      <div class="fsub">${started}</div>
      <div class="fsub">${last}</div>
      <div class="lstat lstat-q"><span class="dot dot-ok"></span>${status}</div>
    </div>
  `;
}
</script>

</body>
</html>
```
