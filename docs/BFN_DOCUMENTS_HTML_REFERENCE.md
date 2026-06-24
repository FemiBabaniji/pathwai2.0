# BFN Documents HTML Reference

This file preserves the user-provided HTML reference for the BFN documents redesign.

Implementation note: use this as the structural and interaction reference while keeping the existing data-backed documents widget, drilldown, workspace routing, uploads, and interaction telemetry working.

```html
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>BFN — Documents</title>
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
    --warn:          #B07300;
    --magic:         #5B3FCC;
    --radius:    6px;
    --radius-md: 8px;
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

  /* TOP BAR */
  .top {
    display: flex; align-items: center; justify-content: space-between;
    padding: 12px 28px;
    border-bottom: 0.5px solid var(--line);
    background: var(--bg);
    position: sticky; top: 0; z-index: 5;
  }
  .top-l { display: flex; align-items: center; gap: 14px; }
  .partner {
    display: inline-flex; align-items: center; gap: 8px;
    padding: 4px 10px;
    background: var(--surface);
    border: 0.5px solid var(--line);
    border-radius: var(--radius-md);
    font-size: 12px; color: var(--ink-2); font-weight: 500;
  }
  .partner .uoft { font-weight: 550; color: var(--ink); }
  .partner .div { width: 0.5px; height: 12px; background: var(--line-2); }
  .crumbs { display: flex; align-items: center; gap: 6px; font-size: 13px; color: var(--ink-3); }
  .crumbs .sep { color: var(--ink-4); }
  .crumbs .here { color: var(--ink); font-weight: 500; }
  .crumbs .back {
    display: inline-flex; align-items: center; gap: 4px;
    color: var(--ink-3); background: transparent; border: none;
    font-family: inherit; font-size: 13px;
    padding: 2px 6px; border-radius: 4px;
  }
  .crumbs .back:hover { background: var(--surface-hover); color: var(--ink); }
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
  .icon { width: 14px; height: 14px; stroke-width: 1.5; }

  /* PAGE */
  .page {
    max-width: 1200px;
    margin: 0 auto;
    padding: 32px 40px 100px;
  }

  /* Header */
  .h-row {
    display: flex; align-items: baseline; justify-content: space-between;
    margin-bottom: 6px;
  }
  .page-h {
    font-size: 22px;
    font-weight: 500;
    letter-spacing: -0.018em;
    margin: 0;
  }
  .page-meta {
    font-size: 12px;
    color: var(--ink-3);
    font-variant-numeric: tabular-nums;
  }
  .page-meta b { color: var(--ink-2); font-weight: 500; }
  .page-sub {
    font-size: 13px; color: var(--ink-3);
    margin: 0 0 36px;
    max-width: 60ch;
  }

  /* Toolbar — minimal, inline */
  .tools {
    display: flex; align-items: center; justify-content: space-between;
    margin-bottom: 36px;
    gap: 16px;
  }
  .tools-l { display: flex; align-items: center; gap: 16px; flex: 1; min-width: 0; }
  .search {
    display: flex; align-items: center; gap: 6px;
    border-bottom: 0.5px solid var(--line-2);
    padding: 4px 0;
    width: 220px;
  }
  .search:focus-within { border-bottom-color: var(--ink); }
  .search svg { width: 12px; height: 12px; color: var(--ink-3); flex-shrink: 0; }
  .search input {
    border: none; outline: none; background: transparent;
    flex: 1; min-width: 0;
    font-size: 13px; color: var(--ink);
    padding: 0;
  }
  .search input::placeholder { color: var(--ink-3); }

  .filters { display: flex; gap: 14px; align-items: center; }
  .fil {
    background: transparent; border: none;
    padding: 4px 0;
    font-size: 13px; color: var(--ink-3);
    border-bottom: 1px solid transparent;
    margin-bottom: -1px;
    font-weight: 450;
  }
  .fil:hover { color: var(--ink); }
  .fil.active { color: var(--ink); border-bottom-color: var(--ink); font-weight: 500; }

  .tools-r { display: flex; gap: 4px; align-items: center; font-size: 12px; color: var(--ink-3); }

  /* ============ FOLDER ============ */
  .folder {
    margin-bottom: 56px;
  }
  .folder:last-child { margin-bottom: 0; }
  .folder-h {
    display: flex; align-items: baseline; justify-content: space-between;
    margin-bottom: 24px;
  }
  .folder-h-l {
    display: flex; align-items: baseline; gap: 12px;
  }
  .folder-name {
    font-size: 13px;
    font-weight: 500;
    color: var(--ink);
  }
  .folder-count {
    font-size: 12px;
    color: var(--ink-3);
    font-variant-numeric: tabular-nums;
  }
  .folder-h-r {
    font-size: 12px;
    color: var(--ink-3);
  }
  .folder-h-r a { color: var(--ink-3); }
  .folder-h-r a:hover { color: var(--ink); }

  /* ============ THUMB GRID — raw, no cards ============ */
  .thumbs {
    display: grid;
    grid-template-columns: repeat(6, 1fr);
    column-gap: 24px;
    row-gap: 40px;
  }

  .thumb {
    cursor: pointer;
    text-align: center;
    position: relative;
    transition: transform 0.15s ease;
  }
  .thumb:hover { transform: translateY(-2px); }
  .thumb.span-2 { grid-column: span 2; }

  /* The preview — sits raw on the bg, no border, no card */
  .preview {
    aspect-ratio: 4 / 5;
    display: grid; place-items: center;
    margin-bottom: 14px;
    position: relative;
    transition: filter 0.15s;
  }
  .thumb:hover .preview { filter: drop-shadow(0 8px 24px rgba(27,27,24,0.10)); }

  /* — Document (PDF, paper) — */
  .obj-doc {
    width: 80%; height: 88%;
    background: #fff;
    border: 0.5px solid var(--line-2);
    box-shadow: 0 1px 2px rgba(27,27,24,0.04), 0 6px 18px rgba(27,27,24,0.06);
    padding: 14% 14%;
    display: flex; flex-direction: column; gap: 5%;
    border-radius: 1px;
  }
  .obj-doc .ln {
    height: 4%;
    background: var(--ink-4);
    opacity: 0.35;
    border-radius: 1px;
  }
  .obj-doc .ln.title { height: 7%; opacity: 0.6; width: 60%; margin-bottom: 5%; }
  .obj-doc .ln.s { width: 50%; }
  .obj-doc .ln.m { width: 80%; }
  .obj-doc .ln.l { width: 100%; }

  /* — Deck slide (16:10 dark) — */
  .obj-deck {
    width: 92%;
    aspect-ratio: 16 / 10;
    background: var(--ink);
    color: #fff;
    border-radius: 3px;
    padding: 10% 12%;
    display: flex; flex-direction: column; justify-content: space-between;
    box-shadow: 0 1px 3px rgba(0,0,0,0.08), 0 12px 32px rgba(0,0,0,0.10);
  }
  .obj-deck .title {
    font-size: 11px; font-weight: 500;
    letter-spacing: -0.005em; line-height: 1.3;
  }
  .obj-deck .foot {
    font-size: 8px;
    color: rgba(255,255,255,0.5);
    letter-spacing: 0.05em;
    text-transform: uppercase;
  }

  /* — Spreadsheet — */
  .obj-sheet {
    width: 92%; aspect-ratio: 4 / 3;
    background: #fff;
    border: 0.5px solid var(--line-2);
    box-shadow: 0 1px 2px rgba(27,27,24,0.04), 0 6px 18px rgba(27,27,24,0.06);
    border-radius: 2px;
    overflow: hidden;
    display: flex; flex-direction: column;
  }
  .sheet-row {
    display: grid;
    grid-template-columns: 18% 1fr 1fr 1fr 1fr;
    flex: 1;
    border-bottom: 0.5px solid var(--line);
  }
  .sheet-row:last-child { border-bottom: none; }
  .sheet-row.h { background: var(--surface-alt); }
  .sheet-cell {
    border-right: 0.5px solid var(--line);
    display: flex; align-items: center;
    padding: 0 8%;
  }
  .sheet-cell:last-child { border-right: none; }
  .sheet-cell .bar {
    height: 18%;
    background: var(--ink-4);
    opacity: 0.4;
    border-radius: 0.5px;
    flex: 1;
  }
  .sheet-cell .bar.s { width: 60%; flex: none; }
  .sheet-row.h .bar { opacity: 0.6; }

  /* — Image — */
  .obj-image {
    width: 92%; aspect-ratio: 4 / 3;
    border-radius: 2px;
    box-shadow: 0 1px 2px rgba(27,27,24,0.06), 0 8px 22px rgba(27,27,24,0.08);
  }
  .obj-image.i1 { background: linear-gradient(135deg, #8a7d6a 0%, #5a4f3e 50%, #2e2820 100%); }
  .obj-image.i2 { background: linear-gradient(140deg, #4a5a6a 0%, #2a3a4a 60%, #16222e 100%); }
  .obj-image.i3 { background: linear-gradient(120deg, #c5b89b 0%, #a89878 60%, #6b5d3e 100%); }

  /* — Video — */
  .obj-video {
    width: 92%; aspect-ratio: 16 / 9;
    background: linear-gradient(135deg, #1f3540 0%, #0d1c24 100%);
    border-radius: 3px;
    box-shadow: 0 1px 2px rgba(0,0,0,0.06), 0 12px 32px rgba(0,0,0,0.10);
    position: relative;
    display: grid; place-items: center;
  }
  .obj-video::before {
    content: '';
    width: 0; height: 0;
    border-style: solid;
    border-width: 12px 0 12px 18px;
    border-color: transparent transparent transparent rgba(255,255,255,0.85);
    margin-left: 4px;
  }
  .obj-video .time {
    position: absolute;
    bottom: 8px; right: 8px;
    background: rgba(0,0,0,0.55);
    color: #fff;
    font-size: 9px;
    padding: 1px 5px;
    border-radius: 2px;
    font-variant-numeric: tabular-nums;
    letter-spacing: 0.02em;
  }

  /* — Locked / blurred — */
  .obj-locked { filter: blur(3px); opacity: 0.45; }
  .lock-pill {
    position: absolute;
    top: 50%; left: 50%;
    transform: translate(-50%, -50%);
    display: inline-flex; align-items: center; gap: 5px;
    background: rgba(255,255,255,0.95);
    border: 0.5px solid var(--line-2);
    border-radius: 999px;
    padding: 4px 10px;
    font-size: 11px;
    color: var(--ink-2);
    font-weight: 500;
    box-shadow: 0 2px 8px rgba(27,27,24,0.06);
  }
  .lock-pill svg { width: 10px; height: 10px; }

  /* — Folder object — */
  .obj-folder {
    width: 78%; aspect-ratio: 4 / 3;
    background: var(--surface-alt);
    border: 0.5px solid var(--line);
    border-radius: 4px;
    display: grid; place-items: center;
    color: var(--ink-3);
    box-shadow: 0 1px 2px rgba(27,27,24,0.03);
  }
  .obj-folder svg { width: 32%; height: 32%; stroke-width: 1; }

  /* Label below preview */
  .label {
    display: flex; flex-direction: column;
    align-items: center;
    gap: 2px;
    padding: 0 4px;
  }
  .label-name {
    font-size: 12px;
    color: var(--ink);
    font-weight: 500;
    letter-spacing: -0.005em;
    max-width: 100%;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .label-meta {
    font-size: 10.5px;
    color: var(--ink-3);
    font-variant-numeric: tabular-nums;
    display: inline-flex;
    align-items: center;
    gap: 5px;
  }
  .label-meta .dot { color: var(--ink-4); }

  /* Tiny visibility marker (replaces big chip badge) */
  .vis {
    display: inline-flex; align-items: center;
    width: 4px; height: 4px;
    border-radius: 50%;
  }
  .vis-public  { background: var(--ok); }
  .vis-cohort  { background: var(--ink-4); }
  .vis-private { background: var(--warn); }

  /* Updated dot */
  .new-dot {
    position: absolute;
    top: -4px; right: -4px;
    width: 8px; height: 8px;
    border-radius: 50%;
    background: var(--ok);
    box-shadow: 0 0 0 2px var(--bg);
  }

  /* Drop hint — quietest possible, only on the bg */
  .drop-hint {
    margin-top: 56px;
    padding: 32px;
    text-align: center;
    font-size: 12px;
    color: var(--ink-3);
    border-top: 0.5px dashed var(--line-2);
  }
  .drop-hint b { color: var(--ink-2); font-weight: 500; }

  @media (max-width: 960px) {
    .thumbs { grid-template-columns: repeat(4, 1fr); }
    .thumb.span-2 { grid-column: span 2; }
    .page { padding: 28px 28px 80px; }
  }
  @media (max-width: 600px) {
    .thumbs { grid-template-columns: repeat(3, 1fr); column-gap: 16px; row-gap: 28px; }
    .thumb.span-2 { grid-column: span 3; }
    .tools { flex-direction: column; align-items: stretch; gap: 14px; }
    .filters { overflow-x: auto; }
  }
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
      <button class="back">
        <svg style="width:11px;height:11px;" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M15 18l-6-6 6-6"/></svg>
        Amina Yusuf
      </button>
      <span class="sep">/</span>
      <span class="here">Documents</span>
    </div>
  </div>
  <div class="top-actions">
    <button class="btn btn-ghost">Share</button>
    <button class="btn btn-primary">
      <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M12 5v14M5 12h14"/></svg>
      Upload
    </button>
  </div>
</div>

<!-- PAGE -->
<div class="page">

  <!-- HEADER -->
  <div class="h-row">
    <h1 class="page-h">Documents</h1>
    <span class="page-meta"><b>11</b> files · 42 MB</span>
  </div>
  <p class="page-sub">Pitch materials, pilot results, and reference for Northline Carbon Labs.</p>

  <!-- TOOLS -->
  <div class="tools">
    <div class="tools-l">
      <div class="search">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg>
        <input placeholder="Search files…" />
      </div>
      <div class="filters">
        <button class="fil active">All</button>
        <button class="fil">Decks</button>
        <button class="fil">PDFs</button>
        <button class="fil">Sheets</button>
        <button class="fil">Media</button>
      </div>
    </div>
    <div class="tools-r">
      <span>Sorted by recent</span>
    </div>
  </div>

  <!-- ============ FOLDER: PITCH ============ -->
  <div class="folder">
    <div class="folder-h">
      <div class="folder-h-l">
        <span class="folder-name">Pitch &amp; investor</span>
        <span class="folder-count">4 files</span>
      </div>
      <div class="folder-h-r"><a>Open folder</a></div>
    </div>

    <div class="thumbs">

      <!-- Pitch deck (featured 2-wide) -->
      <div class="thumb span-2">
        <div class="preview">
          <div class="obj-deck">
            <div class="title">Northline Carbon Labs<br/>Industrial CO₂ measurement</div>
            <div class="foot">Q1 2026 · v3.1</div>
          </div>
          <span class="new-dot" title="Updated 2d ago"></span>
        </div>
        <div class="label">
          <span class="label-name">Pitch deck Q1 2026</span>
          <span class="label-meta">
            <span class="vis vis-public"></span>
            PDF · 4.2 MB · 2d ago
          </span>
        </div>
      </div>

      <!-- One-pager -->
      <div class="thumb">
        <div class="preview">
          <div class="obj-doc">
            <div class="ln title"></div>
            <div class="ln l"></div>
            <div class="ln s"></div>
            <div class="ln m"></div>
            <div class="ln l"></div>
            <div class="ln s"></div>
            <div class="ln m"></div>
          </div>
        </div>
        <div class="label">
          <span class="label-name">One-pager v2</span>
          <span class="label-meta"><span class="vis vis-public"></span>PDF · 880 KB</span>
        </div>
      </div>

      <!-- Investor memo (locked) -->
      <div class="thumb">
        <div class="preview">
          <div class="obj-doc obj-locked">
            <div class="ln title"></div>
            <div class="ln l"></div>
            <div class="ln s"></div>
            <div class="ln m"></div>
            <div class="ln l"></div>
            <div class="ln s"></div>
          </div>
          <span class="lock-pill">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0110 0v4"/></svg>
            Investors only
          </span>
        </div>
        <div class="label">
          <span class="label-name">Investor memo</span>
          <span class="label-meta"><span class="vis vis-private"></span>PDF · 1.4 MB</span>
        </div>
      </div>

      <!-- Demo video (2-wide) -->
      <div class="thumb span-2">
        <div class="preview">
          <div class="obj-video">
            <span class="time">2:14</span>
          </div>
        </div>
        <div class="label">
          <span class="label-name">Product demo · 2 min</span>
          <span class="label-meta"><span class="vis vis-public"></span>MP4 · 18 MB</span>
        </div>
      </div>

    </div>
  </div>

  <!-- ============ FOLDER: PILOT RESULTS ============ -->
  <div class="folder">
    <div class="folder-h">
      <div class="folder-h-l">
        <span class="folder-name">Pilot results</span>
        <span class="folder-count">5 files</span>
      </div>
      <div class="folder-h-r"><a>Open folder</a></div>
    </div>

    <div class="thumbs">

      <!-- Hatch xlsx -->
      <div class="thumb">
        <div class="preview">
          <div class="obj-sheet">
            <div class="sheet-row h">
              <div class="sheet-cell"><div class="bar s"></div></div>
              <div class="sheet-cell"><div class="bar s"></div></div>
              <div class="sheet-cell"><div class="bar s"></div></div>
              <div class="sheet-cell"><div class="bar s"></div></div>
              <div class="sheet-cell"><div class="bar s"></div></div>
            </div>
            <div class="sheet-row"><div class="sheet-cell"><div class="bar"></div></div><div class="sheet-cell"><div class="bar"></div></div><div class="sheet-cell"><div class="bar"></div></div><div class="sheet-cell"><div class="bar"></div></div><div class="sheet-cell"><div class="bar"></div></div></div>
            <div class="sheet-row"><div class="sheet-cell"><div class="bar"></div></div><div class="sheet-cell"><div class="bar"></div></div><div class="sheet-cell"><div class="bar"></div></div><div class="sheet-cell"><div class="bar"></div></div><div class="sheet-cell"><div class="bar"></div></div></div>
            <div class="sheet-row"><div class="sheet-cell"><div class="bar"></div></div><div class="sheet-cell"><div class="bar"></div></div><div class="sheet-cell"><div class="bar"></div></div><div class="sheet-cell"><div class="bar"></div></div><div class="sheet-cell"><div class="bar"></div></div></div>
            <div class="sheet-row"><div class="sheet-cell"><div class="bar"></div></div><div class="sheet-cell"><div class="bar"></div></div><div class="sheet-cell"><div class="bar"></div></div><div class="sheet-cell"><div class="bar"></div></div><div class="sheet-cell"><div class="bar"></div></div></div>
            <div class="sheet-row"><div class="sheet-cell"><div class="bar"></div></div><div class="sheet-cell"><div class="bar"></div></div><div class="sheet-cell"><div class="bar"></div></div><div class="sheet-cell"><div class="bar"></div></div><div class="sheet-cell"><div class="bar"></div></div></div>
          </div>
        </div>
        <div class="label">
          <span class="label-name">Hatch pilot results</span>
          <span class="label-meta"><span class="vis vis-cohort"></span>XLSX · 320 KB</span>
        </div>
      </div>

      <!-- ARC site visit -->
      <div class="thumb">
        <div class="preview">
          <div class="obj-image i1"></div>
        </div>
        <div class="label">
          <span class="label-name">ARC site visit · Mar</span>
          <span class="label-meta"><span class="vis vis-cohort"></span>JPG · 2.1 MB</span>
        </div>
      </div>

      <!-- Methodology brief -->
      <div class="thumb">
        <div class="preview">
          <div class="obj-doc">
            <div class="ln title"></div>
            <div class="ln s"></div>
            <div class="ln l"></div>
            <div class="ln m"></div>
            <div class="ln l"></div>
            <div class="ln s"></div>
          </div>
        </div>
        <div class="label">
          <span class="label-name">Methodology brief</span>
          <span class="label-meta"><span class="vis vis-public"></span>PDF · 640 KB</span>
        </div>
      </div>

      <!-- Cohort metrics -->
      <div class="thumb">
        <div class="preview">
          <div class="obj-sheet">
            <div class="sheet-row h"><div class="sheet-cell"><div class="bar s"></div></div><div class="sheet-cell"><div class="bar s"></div></div><div class="sheet-cell"><div class="bar s"></div></div></div>
            <div class="sheet-row"><div class="sheet-cell"><div class="bar"></div></div><div class="sheet-cell"><div class="bar"></div></div><div class="sheet-cell"><div class="bar"></div></div></div>
            <div class="sheet-row"><div class="sheet-cell"><div class="bar"></div></div><div class="sheet-cell"><div class="bar"></div></div><div class="sheet-cell"><div class="bar"></div></div></div>
            <div class="sheet-row"><div class="sheet-cell"><div class="bar"></div></div><div class="sheet-cell"><div class="bar"></div></div><div class="sheet-cell"><div class="bar"></div></div></div>
            <div class="sheet-row"><div class="sheet-cell"><div class="bar"></div></div><div class="sheet-cell"><div class="bar"></div></div><div class="sheet-cell"><div class="bar"></div></div></div>
          </div>
        </div>
        <div class="label">
          <span class="label-name">Cohort metrics</span>
          <span class="label-meta"><span class="vis vis-cohort"></span>XLSX · 180 KB</span>
        </div>
      </div>

      <!-- Hatch facility tour -->
      <div class="thumb">
        <div class="preview">
          <div class="obj-image i2"></div>
        </div>
        <div class="label">
          <span class="label-name">Hatch facility tour</span>
          <span class="label-meta"><span class="vis vis-cohort"></span>JPG · 1.8 MB</span>
        </div>
      </div>

      <!-- ARC site exterior -->
      <div class="thumb">
        <div class="preview">
          <div class="obj-image i3"></div>
        </div>
        <div class="label">
          <span class="label-name">ARC exterior</span>
          <span class="label-meta"><span class="vis vis-cohort"></span>JPG · 1.3 MB</span>
        </div>
      </div>

    </div>
  </div>

  <!-- ============ FOLDER: REFERENCE ============ -->
  <div class="folder">
    <div class="folder-h">
      <div class="folder-h-l">
        <span class="folder-name">Reference</span>
        <span class="folder-count">3 files</span>
      </div>
    </div>

    <div class="thumbs">

      <div class="thumb">
        <div class="preview">
          <div class="obj-doc">
            <div class="ln title"></div>
            <div class="ln l"></div>
            <div class="ln m"></div>
            <div class="ln s"></div>
            <div class="ln l"></div>
          </div>
        </div>
        <div class="label">
          <span class="label-name">GHG Protocol summary</span>
          <span class="label-meta"><span class="vis vis-public"></span>PDF · 2.0 MB</span>
        </div>
      </div>

      <div class="thumb">
        <div class="preview">
          <div class="obj-doc">
            <div class="ln title"></div>
            <div class="ln s"></div>
            <div class="ln l"></div>
            <div class="ln m"></div>
            <div class="ln s"></div>
          </div>
        </div>
        <div class="label">
          <span class="label-name">Industrial sales notes</span>
          <span class="label-meta"><span class="vis vis-public"></span>PDF · 540 KB</span>
        </div>
      </div>

      <div class="thumb">
        <div class="preview">
          <div class="obj-doc">
            <div class="ln title"></div>
            <div class="ln m"></div>
            <div class="ln l"></div>
            <div class="ln s"></div>
          </div>
        </div>
        <div class="label">
          <span class="label-name">Cement industry brief</span>
          <span class="label-meta"><span class="vis vis-public"></span>PDF · 720 KB</span>
        </div>
      </div>

    </div>
  </div>

  <!-- DROP HINT — quiet, at the bottom -->
  <div class="drop-hint">
    Drop files here, or <b>upload</b> from your computer
  </div>

</div>

<script>
document.querySelectorAll('.fil').forEach(b => {
  b.addEventListener('click', () => {
    document.querySelectorAll('.fil').forEach(x => x.classList.remove('active'));
    b.classList.add('active');
  });
});
</script>

</body>
</html>
```
