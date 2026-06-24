# BFN Ask HTML Reference

This file preserves the user-provided HTML reference for the BFN Ask copilot surface.

Implementation note: use this as the visual, layout, and interaction reference for the dedicated operator Ask page while keeping live answers grounded in the real accelerator truth model, intent registry, citations, and operator workflow handoffs.

```html
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>BFN — Ask</title>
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
  input, textarea { font-family: inherit; }
  input:focus, textarea:focus { outline: none; }

  .app { display: grid; grid-template-columns: 240px minmax(0, 1fr); min-height: 100vh; }

  /* SIDEBAR */
  .side {
    border-right: 0.5px solid var(--line);
    background: var(--bg);
    padding: 14px 10px;
    display: flex; flex-direction: column;
    gap: 14px;
    position: sticky; top: 0;
    height: 100vh; overflow-y: auto;
  }
  .ws { display: flex; align-items: center; gap: 10px; padding: 6px 8px; border-radius: var(--radius); cursor: pointer; }
  .ws:hover { background: var(--surface-hover); }
  .ws-logo { width: 26px; height: 26px; border-radius: 6px; background: var(--ink); color: #fff; display: grid; place-items: center; font-weight: 550; font-size: 12px; }
  .ws-name { font-weight: 500; font-size: 13px; }
  .ws-sub { font-size: 11px; color: var(--ink-3); }
  .ws-caret { margin-left: auto; color: var(--ink-3); font-size: 11px; }

  .new-thread {
    display: flex; align-items: center; gap: 8px;
    padding: 7px 10px;
    background: var(--surface);
    border: 0.5px solid var(--line-2);
    border-radius: var(--radius);
    color: var(--ink); font-size: 13px; font-weight: 500;
    box-shadow: 0 1px 0 rgba(27,27,24,0.02);
    width: 100%;
  }
  .new-thread:hover { background: var(--surface-hover); border-color: var(--line-3); }
  .new-thread svg { width: 12px; height: 12px; stroke-width: 1.8; }

  .nav-section { display: flex; flex-direction: column; gap: 1px; }
  .nav-label { padding: 4px 10px; font-size: 11px; color: var(--ink-3); }
  .nav-item { display: flex; align-items: center; gap: 9px; padding: 5px 10px; border-radius: var(--radius); color: var(--ink-2); font-size: 13px; font-weight: 450; cursor: pointer; text-decoration: none; }
  .nav-item:hover { background: var(--surface-hover); }
  .nav-item.active {
    background: var(--surface); color: var(--ink); font-weight: 500;
    box-shadow: 0 0 0 0.5px var(--line-2), 0 1px 2px rgba(27,27,24,0.04);
  }
  .nav-icon { width: 14px; height: 14px; opacity: 0.85; flex-shrink: 0; }

  .hist-item {
    display: block;
    padding: 6px 10px;
    border-radius: var(--radius);
    font-size: 12.5px;
    color: var(--ink-2);
    line-height: 1.4;
    cursor: pointer;
    border: none;
    background: transparent;
    text-align: left;
    width: 100%;
    font-family: inherit;
    transition: background 0.1s;
  }
  .hist-item:hover { background: var(--surface-hover); color: var(--ink); }
  .hist-item.active {
    background: var(--surface); color: var(--ink); font-weight: 500;
    box-shadow: 0 0 0 0.5px var(--line-2);
  }
  .hist-time { font-size: 11px; color: var(--ink-3); margin-top: 2px; }
  .hist-thinking {
    display: inline-flex; align-items: center; gap: 4px;
    color: var(--magic); font-size: 11px;
  }
  .hist-thinking .dot {
    width: 4px; height: 4px; border-radius: 50%;
    background: var(--magic);
    animation: dot-pulse 1.4s ease-in-out infinite;
  }
  @keyframes dot-pulse {
    0%, 100% { opacity: 0.3; }
    50% { opacity: 1; }
  }

  .side-foot {
    margin-top: auto; padding: 6px 8px;
    display: flex; align-items: center; gap: 8px;
    font-size: 12px; cursor: pointer; border-radius: var(--radius);
  }
  .side-foot:hover { background: var(--surface-hover); }
  .side-foot .me { width: 22px; height: 22px; border-radius: 50%; background: #D9D3C2; color: #5C4F1A; display: grid; place-items: center; font-size: 10px; font-weight: 550; }
  .side-foot .me-name { font-size: 12px; color: var(--ink); }
  .side-foot .me-email { font-size: 11px; color: var(--ink-3); }

  /* MAIN */
  main { display: flex; flex-direction: column; min-width: 0; }
  .top {
    display: flex; align-items: center; justify-content: space-between;
    padding: 12px 28px;
    border-bottom: 0.5px solid var(--line);
    background: var(--bg);
    position: sticky; top: 0; z-index: 5;
  }
  .crumbs { display: flex; align-items: center; gap: 6px; font-size: 13px; color: var(--ink-3); }
  .crumbs .sep { color: var(--ink-4); }
  .crumbs .here { color: var(--ink); font-weight: 500; }
  .magic-tag {
    display: inline-flex; align-items: center; gap: 5px;
    padding: 2px 8px;
    background: var(--magic-soft);
    border-radius: 4px;
    font-size: 11px;
    color: var(--magic);
    font-weight: 500;
    letter-spacing: 0.02em;
  }
  .magic-tag svg { width: 10px; height: 10px; }
  .top-actions { display: flex; align-items: center; gap: 6px; }

  .btn {
    height: 30px; padding: 0 12px;
    font-size: 13px; font-weight: 450;
    color: var(--ink-2); background: var(--surface);
    border: 0.5px solid var(--line-2); border-radius: var(--radius);
    display: inline-flex; align-items: center; gap: 6px;
    box-shadow: 0 1px 0 rgba(27,27,24,0.02);
    transition: background 0.08s, border-color 0.08s;
  }
  .btn:hover { background: var(--surface-hover); border-color: var(--line-3); color: var(--ink); }
  .btn:disabled { opacity: 0.5; cursor: not-allowed; }
  .btn-ghost { background: transparent; border-color: transparent; box-shadow: none; }
  .btn-ghost:hover { background: var(--surface-hover); color: var(--ink); }
  .icon { width: 14px; height: 14px; stroke-width: 1.5; }

  /* ============ THREAD CANVAS ============ */
  .thread {
    flex: 1;
    overflow-y: auto;
    padding: 32px 40px 32px;
    max-width: 880px;
    margin: 0 auto;
    width: 100%;
    transition: padding 0.3s ease;
  }

  /* ----- EMPTY STATE ----- */
  .empty-state {
    min-height: calc(100vh - 200px);
    display: flex; flex-direction: column; align-items: center; justify-content: center;
    padding: 0 0 100px;
    transition: opacity 0.3s, transform 0.3s;
  }
  .empty-state.gone {
    opacity: 0;
    transform: translateY(-20px);
    pointer-events: none;
    position: absolute;
  }
  .empty-spark {
    width: 36px; height: 36px;
    color: var(--magic);
    margin-bottom: 18px;
    animation: spark-float 4s ease-in-out infinite;
  }
  @keyframes spark-float {
    0%, 100% { transform: translateY(0); }
    50% { transform: translateY(-4px); }
  }
  .empty-h {
    font-size: 28px;
    font-weight: 500;
    letter-spacing: -0.02em;
    margin: 0 0 8px;
    text-align: center;
  }
  .empty-sub {
    font-size: 14px;
    color: var(--ink-3);
    margin: 0 0 32px;
    text-align: center;
    max-width: 50ch;
    line-height: 1.55;
  }
  .empty-suggest {
    display: flex; flex-direction: column;
    gap: 8px;
    width: 100%; max-width: 540px;
  }
  .empty-suggest-h {
    font-size: 11px;
    color: var(--ink-3);
    letter-spacing: 0.04em;
    text-transform: uppercase;
    font-weight: 500;
    margin-bottom: 4px;
  }
  .sug-card {
    display: flex; align-items: center; gap: 10px;
    padding: 12px 14px;
    background: var(--surface);
    border: 0.5px solid var(--line);
    border-radius: var(--radius-md);
    text-align: left;
    color: var(--ink);
    font-size: 13.5px;
    cursor: pointer;
    transition: border-color 0.12s, transform 0.12s;
    font-family: inherit;
  }
  .sug-card:hover {
    border-color: var(--line-3);
    transform: translateY(-1px);
  }
  .sug-card .icon-wrap {
    width: 26px; height: 26px;
    background: var(--magic-soft);
    color: var(--magic);
    border-radius: 6px;
    display: grid; place-items: center;
    flex-shrink: 0;
  }
  .sug-card .icon-wrap svg { width: 12px; height: 12px; stroke-width: 1.8; }
  .sug-card .text { min-width: 0; flex: 1; }
  .sug-card .arrow { color: var(--ink-4); }

  /* ----- ANSWER CANVAS ----- */
  .answer-canvas { display: none; }
  .answer-canvas.show { display: block; }

  /* Question echo */
  .q-h {
    font-size: 24px;
    font-weight: 500;
    letter-spacing: -0.018em;
    margin: 0 0 6px;
    color: var(--ink);
    opacity: 0;
    transform: translateY(8px);
    animation: fade-up 0.3s ease forwards;
  }
  @keyframes fade-up {
    to { opacity: 1; transform: translateY(0); }
  }

  .q-meta {
    display: flex; align-items: center; gap: 10px;
    font-size: 12.5px;
    color: var(--ink-3);
    margin-bottom: 24px;
    flex-wrap: wrap;
    opacity: 0;
    animation: fade-up 0.3s ease 0.1s forwards;
  }
  .q-meta .sep { color: var(--ink-4); }
  .q-meta .conf {
    display: inline-flex; align-items: center; gap: 5px;
    padding: 2px 8px;
    background: var(--surface);
    border: 0.5px solid var(--line);
    border-radius: 999px;
    font-size: 11px;
  }
  .q-meta .conf-bars { display: inline-flex; gap: 1.5px; align-items: end; height: 8px; }
  .q-meta .conf-bars i { width: 2px; background: var(--ok); border-radius: 0.5px; }
  .q-meta .conf-bars i:nth-child(1) { height: 30%; }
  .q-meta .conf-bars i:nth-child(2) { height: 60%; }
  .q-meta .conf-bars i:nth-child(3) { height: 100%; }

  /* ----- REASONING STEPS (live) ----- */
  .steps {
    margin-bottom: 24px;
    transition: opacity 0.3s;
  }
  .steps-h {
    display: inline-flex; align-items: center; gap: 6px;
    font-size: 11px; color: var(--ink-3);
    letter-spacing: 0.04em;
    text-transform: uppercase;
    font-weight: 500;
    margin-bottom: 10px;
    background: transparent; border: none; padding: 0;
    cursor: pointer;
  }
  .steps-h:hover { color: var(--ink); }
  .steps-h .caret { transition: transform 0.15s; }
  .steps.collapsed .steps-h .caret { transform: rotate(-90deg); }
  .steps.collapsed .steps-list { display: none; }
  .steps.thinking .steps-h-text::after {
    content: '...';
    animation: dots 1.4s steps(4) infinite;
    overflow: hidden;
    display: inline-block;
    vertical-align: bottom;
    width: 0;
  }
  @keyframes dots {
    to { width: 1.5em; }
  }

  .steps-list {
    display: flex; flex-direction: column;
    gap: 0;
    border-left: 0.5px solid var(--line-2);
    padding-left: 18px;
    margin-left: 6px;
  }
  .step {
    position: relative;
    padding: 6px 0;
    font-size: 12.5px;
    color: var(--ink-2);
    display: flex; align-items: center; gap: 10px;
    opacity: 0;
    transform: translateX(-4px);
    transition: opacity 0.3s, transform 0.3s;
  }
  .step.appear { opacity: 1; transform: translateX(0); }
  .step::before {
    content: '';
    position: absolute;
    left: -22px; top: 50%;
    transform: translateY(-50%);
    width: 7px; height: 7px;
    border-radius: 50%;
    background: var(--surface);
    border: 0.5px solid var(--line-3);
  }
  .step.done::before {
    background: var(--ok);
    border-color: var(--ok);
  }
  .step.running::before {
    background: var(--magic);
    border-color: var(--magic);
    animation: step-pulse 1.4s ease-in-out infinite;
  }
  @keyframes step-pulse {
    0%, 100% { box-shadow: 0 0 0 0 rgba(91,63,204,0.5); }
    50% { box-shadow: 0 0 0 4px rgba(91,63,204,0); }
  }
  .step-text { color: var(--ink-2); }
  .step.running .step-text { color: var(--magic); }
  .step-detail {
    font-family: 'JetBrains Mono', monospace;
    font-size: 11px;
    color: var(--ink-3);
    background: var(--surface-alt);
    padding: 1px 6px;
    border-radius: 4px;
  }
  .step-count {
    margin-left: auto;
    font-size: 11px;
    color: var(--ink-3);
    font-variant-numeric: tabular-nums;
    opacity: 0;
    transition: opacity 0.3s;
  }
  .step.done .step-count { opacity: 1; }

  /* ----- ANSWER PROSE ----- */
  .answer {
    font-size: 15px;
    line-height: 1.7;
    color: var(--ink);
    margin-bottom: 28px;
    min-height: 60px;
  }
  .answer p {
    margin: 0 0 14px;
    opacity: 0;
    animation: fade-up 0.4s ease forwards;
  }
  .answer p:nth-child(1) { animation-delay: 0s; }
  .answer p:nth-child(2) { animation-delay: 0.15s; }
  .answer p:nth-child(3) { animation-delay: 0.3s; }
  .answer p:last-child { margin-bottom: 0; }
  .answer strong { font-weight: 500; }

  .ans-h {
    font-size: 13px;
    font-weight: 500;
    color: var(--ink-3);
    text-transform: uppercase;
    letter-spacing: 0.04em;
    margin: 24px 0 12px;
  }

  .cite {
    display: inline-flex; align-items: center;
    height: 18px; padding: 0 6px; margin: 0 1px;
    background: var(--magic-soft);
    color: var(--magic);
    border-radius: 4px;
    font-size: 11px;
    font-weight: 500;
    font-variant-numeric: tabular-nums;
    cursor: pointer;
    vertical-align: 2px;
    transition: background 0.1s, transform 0.1s;
  }
  .cite:hover {
    background: rgba(91,63,204,0.18);
    transform: translateY(-1px);
  }

  /* Streaming cursor */
  .cursor {
    display: inline-block;
    width: 2px;
    height: 1.1em;
    background: var(--magic);
    margin-left: 2px;
    vertical-align: -2px;
    animation: blink 1s step-end infinite;
  }
  @keyframes blink {
    50% { opacity: 0; }
  }

  /* ----- ARTIFACTS (charts, lists) ----- */
  .artifact {
    opacity: 0;
    transform: translateY(8px);
    animation: fade-up 0.4s ease forwards;
  }
  .artifact.delay-1 { animation-delay: 0.5s; }
  .artifact.delay-2 { animation-delay: 0.7s; }
  .artifact.delay-3 { animation-delay: 0.9s; }

  .stats {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 0;
    background: var(--surface);
    border: 0.5px solid var(--line);
    border-radius: var(--radius-lg);
    overflow: hidden;
    margin-bottom: 18px;
  }
  .stat { padding: 14px 16px; border-right: 0.5px solid var(--line); }
  .stat:last-child { border-right: none; }
  .stat .lbl {
    font-size: 11px; color: var(--ink-3); font-weight: 500;
    letter-spacing: 0.04em; text-transform: uppercase;
  }
  .stat .val {
    font-size: 22px; font-weight: 500; margin-top: 4px;
    font-variant-numeric: tabular-nums; letter-spacing: -0.01em;
  }
  .stat .delta {
    font-size: 11.5px; margin-top: 2px;
    color: var(--ink-3); font-variant-numeric: tabular-nums;
  }
  .stat .delta.up { color: var(--ok); }
  .stat .delta.down { color: var(--warn); }

  .chart {
    background: var(--surface);
    border: 0.5px solid var(--line);
    border-radius: var(--radius-lg);
    padding: 18px 20px;
    margin-bottom: 18px;
  }
  .chart-h {
    display: flex; align-items: baseline; justify-content: space-between;
    margin-bottom: 14px;
  }
  .chart-h h3 { font-size: 13px; font-weight: 500; margin: 0; color: var(--ink); }
  .chart-h .meta { font-size: 11.5px; color: var(--ink-3); font-variant-numeric: tabular-nums; }
  .barchart { display: flex; flex-direction: column; gap: 10px; }
  .bar-row {
    display: grid;
    grid-template-columns: 110px 1fr 50px;
    gap: 12px; align-items: center;
    font-size: 12.5px;
  }
  .bar-row .label { color: var(--ink-2); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .bar-row .track { height: 8px; background: var(--surface-alt); border-radius: 999px; overflow: hidden; }
  .bar-row .fill {
    height: 100%; border-radius: 999px;
    width: 0;
    transition: width 0.6s cubic-bezier(0.2, 0.8, 0.2, 1);
  }
  .bar-row .fill.warn { background: var(--warn); }
  .bar-row .fill.ink { background: var(--ink); }
  .bar-row .val {
    color: var(--ink); font-weight: 500;
    font-variant-numeric: tabular-nums; text-align: right;
  }

  .rec-list {
    background: var(--surface);
    border: 0.5px solid var(--line);
    border-radius: var(--radius-lg);
    overflow: hidden;
    margin-bottom: 18px;
  }
  .rec-h {
    display: flex; align-items: center; justify-content: space-between;
    padding: 10px 14px;
    border-bottom: 0.5px solid var(--line);
    font-size: 11px; color: var(--ink-3);
    letter-spacing: 0.04em; text-transform: uppercase; font-weight: 500;
  }
  .rec-h .ct { font-variant-numeric: tabular-nums; color: var(--ink-2); }
  .rec {
    display: grid;
    grid-template-columns: 28px 1.6fr 1.4fr 80px 24px;
    gap: 14px;
    padding: 11px 14px;
    border-bottom: 0.5px solid var(--line);
    align-items: center;
    cursor: pointer;
  }
  .rec:last-of-type { border-bottom: none; }
  .rec:hover { background: var(--surface-alt); }
  .av {
    width: 26px; height: 26px;
    border-radius: 50%;
    display: grid; place-items: center;
    font-size: 10px; font-weight: 550;
  }
  .av-1 { background: #EFE6D9; color: #6B4F20; }
  .av-2 { background: #DEE6F0; color: #294166; }
  .av-3 { background: #E5E1EE; color: #443873; }
  .av-4 { background: #DEEAE2; color: #1F4F38; }
  .av-5 { background: #F0DFE5; color: #6B2E45; }
  .av-6 { background: #F0E5D9; color: #6E4F1A; }
  .rec-name { font-size: 13px; font-weight: 500; color: var(--ink); }
  .rec-sub { font-size: 11.5px; color: var(--ink-3); margin-top: 1px; }
  .rec-reason { font-size: 12px; color: var(--ink-2); }
  .rec-tag {
    display: inline-flex; align-items: center; gap: 5px;
    font-size: 11.5px;
    color: var(--warn);
    background: var(--warn-soft);
    padding: 2px 7px;
    border-radius: 4px;
    font-weight: 500;
  }
  .rec-tag .dot { width: 5px; height: 5px; border-radius: 50%; background: var(--warn); }
  .rec-arrow { color: var(--ink-4); font-size: 14px; text-align: center; }
  .rec-foot {
    padding: 9px 14px;
    background: var(--bg);
    border-top: 0.5px solid var(--line);
    display: flex; align-items: center; justify-content: space-between;
    font-size: 12px; color: var(--ink-3);
  }
  .rec-foot a { color: var(--ink-2); }
  .rec-foot a:hover { color: var(--ink); }

  /* Action chips */
  .followup-actions {
    display: flex; flex-wrap: wrap; gap: 6px;
    margin-bottom: 24px;
  }
  .fa {
    height: 28px; padding: 0 11px;
    background: transparent;
    border: 0.5px dashed var(--line-3);
    border-radius: 999px;
    color: var(--ink-2); font-size: 12.5px; font-weight: 450;
    display: inline-flex; align-items: center; gap: 5px;
    transition: all 0.12s;
  }
  .fa:hover {
    background: var(--surface);
    border-style: solid; border-color: var(--line-3);
    color: var(--ink);
  }
  .fa svg { width: 11px; height: 11px; stroke-width: 1.8; color: var(--ink-3); }
  .fa:hover svg { color: var(--ink); }
  .fa.applied {
    background: var(--ok-soft);
    border-color: var(--ok);
    color: var(--ok);
    border-style: solid;
  }
  .fa.applied svg { color: var(--ok); }

  /* Toast feedback */
  .toast {
    position: fixed;
    bottom: 100px; left: 50%;
    transform: translateX(-50%) translateY(40px);
    background: var(--ink);
    color: #fff;
    padding: 10px 16px;
    border-radius: 8px;
    font-size: 13px;
    box-shadow: 0 8px 24px rgba(0,0,0,0.18);
    opacity: 0;
    transition: opacity 0.2s, transform 0.2s;
    z-index: 60;
    display: flex; align-items: center; gap: 8px;
  }
  .toast.show {
    opacity: 1;
    transform: translateX(-50%) translateY(0);
  }
  .toast svg { width: 13px; height: 13px; color: var(--ok); }

  /* ============ FOLLOWUP INPUT ============ */
  .followup {
    position: sticky;
    bottom: 0; left: 0; right: 0;
    padding: 16px 0 28px;
    background: linear-gradient(to top, var(--bg) 70%, rgba(251,251,250,0));
    z-index: 4;
  }
  .followup-bar {
    background: var(--surface);
    border: 0.5px solid var(--line-2);
    border-radius: 14px;
    box-shadow: 0 1px 2px rgba(27,27,24,0.03), 0 6px 22px rgba(27,27,24,0.06);
    padding: 12px 14px;
    display: flex; align-items: center; gap: 10px;
    transition: border-color 0.15s, box-shadow 0.15s;
  }
  .followup-bar:focus-within {
    border-color: rgba(91,63,204,0.35);
    box-shadow: 0 0 0 4px rgba(91,63,204,0.08), 0 6px 22px rgba(27,27,24,0.06);
  }
  .followup-bar .spark {
    width: 16px; height: 16px;
    color: var(--magic);
    flex-shrink: 0;
  }
  .followup-bar input {
    flex: 1; min-width: 0;
    border: none; background: transparent;
    font-size: 14px; color: var(--ink);
    padding: 4px 0;
  }
  .followup-bar input::placeholder { color: var(--ink-3); }
  .followup-bar .send {
    width: 28px; height: 28px;
    border: none;
    background: var(--ink);
    color: #fff;
    border-radius: 6px;
    display: grid; place-items: center;
    flex-shrink: 0;
    transition: opacity 0.15s, transform 0.1s;
  }
  .followup-bar .send:hover { background: #000; }
  .followup-bar .send:active { transform: scale(0.95); }
  .followup-bar .send:disabled {
    opacity: 0.3;
    cursor: not-allowed;
  }
  .followup-bar .send svg { width: 12px; height: 12px; stroke-width: 2; }

  /* Replay button (dev-only feel — bottom right) */
  .replay {
    position: fixed;
    bottom: 24px; right: 24px;
    background: var(--surface);
    border: 0.5px solid var(--line-2);
    border-radius: 999px;
    padding: 6px 12px;
    font-size: 11.5px;
    color: var(--ink-3);
    display: inline-flex; align-items: center; gap: 6px;
    box-shadow: 0 4px 12px rgba(0,0,0,0.06);
    z-index: 80;
    cursor: pointer;
  }
  .replay:hover { color: var(--ink); border-color: var(--line-3); }
  .replay svg { width: 11px; height: 11px; }

  /* dot helper */
  .dot { width: 5px; height: 5px; border-radius: 50%; }
  .dot-ok { background: var(--ok); }

  @media (max-width: 720px) {
    .app { grid-template-columns: 1fr; }
    .side { display: none; }
    .thread { padding: 24px 20px 32px; }
    .stats { grid-template-columns: repeat(2, 1fr); }
    .stat:nth-child(2) { border-right: none; }
    .stat:nth-child(1), .stat:nth-child(2) { border-bottom: 0.5px solid var(--line); }
    .empty-h { font-size: 22px; }
  }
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
        <div class="ws-sub">Operator console</div>
      </div>
      <span class="ws-caret">⌄</span>
    </div>

    <button class="new-thread" id="new-thread">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M12 5v14M5 12h14"/></svg>
      New question
    </button>

    <div class="nav-section">
      <a class="nav-item">
        <svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg>
        Directory
      </a>
      <a class="nav-item">
        <svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M3 11l18-7-7 18-2.5-7.5L3 11z"/></svg>
        Campaigns
      </a>
      <a class="nav-item active">
        <svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M12 3l1.5 4.5L18 9l-4.5 1.5L12 15l-1.5-4.5L6 9l4.5-1.5L12 3z"/></svg>
        Ask
      </a>
    </div>

    <div class="nav-section" id="hist-today">
      <div class="nav-label">Today</div>
      <!-- New thread item gets prepended here -->
    </div>

    <div class="nav-section">
      <div class="nav-label">Earlier this week</div>
      <button class="hist-item">
        Mentor utilization across cohorts
        <div class="hist-time">Tue</div>
      </button>
      <button class="hist-item">
        Top help asks by category
        <div class="hist-time">Mon</div>
      </button>
    </div>

    <div class="side-foot">
      <div class="me">FB</div>
      <div>
        <div class="me-name">Femi Babaniji</div>
        <div class="me-email">Operator</div>
      </div>
    </div>
  </aside>

  <!-- MAIN -->
  <main>
    <div class="top">
      <div class="crumbs">
        <span class="magic-tag">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3l1.5 4.5L18 9l-4.5 1.5L12 15l-1.5-4.5L6 9l4.5-1.5L12 3z"/></svg>
          Ask
        </span>
        <span class="sep">/</span>
        <span class="here" id="crumb-thread">New question</span>
      </div>
      <div class="top-actions">
        <button class="btn btn-ghost" id="action-save" disabled>
          <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M19 21l-7-5-7 5V5a2 2 0 012-2h10a2 2 0 012 2z"/></svg>
          Save
        </button>
        <button class="btn" id="action-export" disabled>
          <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3"/></svg>
          Export
        </button>
      </div>
    </div>

    <div class="thread">

      <!-- ============ EMPTY STATE ============ -->
      <div class="empty-state" id="empty-state">
        <svg class="empty-spark" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4">
          <path d="M12 3l1.5 4.5L18 9l-4.5 1.5L12 15l-1.5-4.5L6 9l4.5-1.5L12 3z"/>
          <path d="M19 14l.7 2.1L22 17l-2.3.9L19 20l-.7-2.1L16 17l2.3-.9L19 14z"/>
        </svg>
        <h1 class="empty-h">What would you like to know?</h1>
        <p class="empty-sub">Ask a question about your founders, mentors, cohorts, or campaigns. Answers are grounded in your community data with citations you can verify.</p>

        <div class="empty-suggest">
          <div class="empty-suggest-h">Try one of these</div>
          <button class="sug-card" data-q="Which founders are stalling on goal 1?">
            <span class="icon-wrap">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/></svg>
            </span>
            <span class="text">Which founders are stalling on goal 1?</span>
            <span class="arrow">›</span>
          </button>
          <button class="sug-card" data-q="Show me Cohort 7 fundraising momentum">
            <span class="icon-wrap">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M3 17l6-6 4 4 8-8M14 7h7v7"/></svg>
            </span>
            <span class="text">Show me Cohort 7 fundraising momentum</span>
            <span class="arrow">›</span>
          </button>
          <button class="sug-card" data-q="Who are the most-requested mentors right now?">
            <span class="icon-wrap">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/></svg>
            </span>
            <span class="text">Who are the most-requested mentors right now?</span>
            <span class="arrow">›</span>
          </button>
          <button class="sug-card" data-q="Which founders haven't logged in for 14+ days?">
            <span class="icon-wrap">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="12" cy="12" r="10"/><path d="M12 7v5l3 2"/></svg>
            </span>
            <span class="text">Which founders haven't logged in for 14+ days?</span>
            <span class="arrow">›</span>
          </button>
        </div>
      </div>

      <!-- ============ ANSWER CANVAS (built progressively) ============ -->
      <div class="answer-canvas" id="answer-canvas">
        <h1 class="q-h" id="q-text"></h1>
        <div class="q-meta" id="q-meta" style="display: none;">
          <span class="item"><span class="dot dot-ok"></span><span id="q-time">Answered in 2.3s</span></span>
          <span class="sep">·</span>
          <span class="item">Across <strong style="color:var(--ink-2);" id="q-scope">52 founders</strong></span>
          <span class="sep">·</span>
          <span class="conf">
            <span class="conf-bars"><i></i><i></i><i></i></span>
            High confidence
          </span>
        </div>

        <div class="steps thinking" id="steps">
          <button class="steps-h" id="steps-toggle">
            <svg class="caret" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:10px;height:10px;"><path d="M6 9l6 6 6-6"/></svg>
            <span class="steps-h-text">Thinking</span>
          </button>
          <div class="steps-list" id="steps-list"></div>
        </div>

        <div class="answer" id="answer"></div>

        <div id="artifacts"></div>

        <div id="actions" style="display: none;">
          <div class="ans-h">Take action</div>
          <div class="followup-actions">
            <button class="fa" data-action="campaign">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M3 11l18-7-7 18-2.5-7.5L3 11z"/></svg>
              Draft a campaign to these 6 founders
            </button>
            <button class="fa" data-action="mentor">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/></svg>
              Match Jordan Taylor to Cohort 7
            </button>
            <button class="fa" data-action="recurring">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="12" cy="12" r="10"/><path d="M12 7v5l3 2"/></svg>
              Schedule weekly recurring check
            </button>
            <button class="fa" data-action="export">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3"/></svg>
              Export this list
            </button>
          </div>
        </div>
      </div>

      <!-- Followup -->
      <div class="followup">
        <div class="followup-bar">
          <svg class="spark" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6">
            <path d="M12 3l1.5 4.5L18 9l-4.5 1.5L12 15l-1.5-4.5L6 9l4.5-1.5L12 3z"/>
          </svg>
          <input id="q-input" placeholder="Ask anything about your community…" />
          <button class="send" id="q-send" disabled>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M5 12h14M13 5l7 7-7 7"/></svg>
          </button>
        </div>
      </div>
    </div>
  </main>
</div>

<!-- Toast -->
<div class="toast" id="toast">
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M5 12l5 5L20 7"/></svg>
  <span id="toast-text">Action queued</span>
</div>

<!-- Replay button -->
<button class="replay" id="replay">
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 12a9 9 0 0115-6.7L21 8M21 3v5h-5"/></svg>
  Replay demo
</button>

<script>
/* ===========================
   STATE
=========================== */
const $ = (id) => document.getElementById(id);
const empty = $('empty-state');
const canvas = $('answer-canvas');
const qInput = $('q-input');
const qSend = $('q-send');
const stepsEl = $('steps');
const stepsList = $('steps-list');
const stepsHText = stepsEl.querySelector('.steps-h-text');
const answerEl = $('answer');
const artifactsEl = $('artifacts');
const actionsEl = $('actions');
const qMeta = $('q-meta');
const crumbThread = $('crumb-thread');
const toast = $('toast');
const toastText = $('toast-text');

let isThinking = false;

/* ===========================
   ENABLE SEND ON INPUT
=========================== */
qInput.addEventListener('input', () => {
  qSend.disabled = !qInput.value.trim() || isThinking;
});
qInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !qSend.disabled) {
    submitQuestion(qInput.value.trim());
  }
});
qSend.addEventListener('click', () => {
  if (!qSend.disabled) submitQuestion(qInput.value.trim());
});

/* ===========================
   SUGGESTION CARDS
=========================== */
document.querySelectorAll('.sug-card').forEach(card => {
  card.addEventListener('click', () => {
    submitQuestion(card.dataset.q);
  });
});

/* ===========================
   NEW THREAD / REPLAY
=========================== */
$('new-thread').addEventListener('click', resetToEmpty);
$('replay').addEventListener('click', resetToEmpty);

function resetToEmpty() {
  empty.classList.remove('gone');
  canvas.classList.remove('show');
  qMeta.style.display = 'none';
  stepsList.innerHTML = '';
  answerEl.innerHTML = '';
  artifactsEl.innerHTML = '';
  actionsEl.style.display = 'none';
  qInput.value = '';
  qInput.placeholder = 'Ask anything about your community…';
  qSend.disabled = true;
  $('action-save').disabled = true;
  $('action-export').disabled = true;
  crumbThread.textContent = 'New question';
  isThinking = false;

  // Remove the "thinking" history item if it's there
  const todayList = $('hist-today');
  todayList.querySelectorAll('.hist-item').forEach(h => h.remove());
}

/* ===========================
   MAIN FLOW: SUBMIT QUESTION
=========================== */
async function submitQuestion(text) {
  if (!text || isThinking) return;
  isThinking = true;

  // 1. Hide empty state, show canvas
  empty.classList.add('gone');
  canvas.classList.add('show');

  // 2. Echo question
  $('q-text').textContent = text;
  crumbThread.textContent = text.length > 40 ? text.slice(0, 40) + '…' : text;

  // 3. Add "thinking" item to sidebar
  const todayList = $('hist-today');
  const histItem = document.createElement('button');
  histItem.className = 'hist-item active';
  histItem.innerHTML = `
    ${text}
    <div class="hist-thinking"><span class="dot"></span>Thinking…</div>
  `;
  // remove other actives
  document.querySelectorAll('.hist-item').forEach(h => h.classList.remove('active'));
  todayList.appendChild(histItem);

  // 4. Reset followup input
  qInput.value = '';
  qInput.placeholder = 'Ask a follow-up…';
  qSend.disabled = true;

  // 5. Run the demo flow (uses scripted answer for the goal-1 question)
  const isGoal1 = /goal\s*1|stalling/i.test(text);
  await runFlow(isGoal1);

  // 6. Update sidebar history item to done
  histItem.innerHTML = `
    ${text}
    <div class="hist-time">Just now</div>
  `;

  // 7. Enable top actions
  $('action-save').disabled = false;
  $('action-export').disabled = false;
  isThinking = false;
}

const sleep = (ms) => new Promise(r => setTimeout(r, ms));

/* ===========================
   THE FLOW: STEPS → ANSWER → ARTIFACTS
=========================== */
async function runFlow(isGoal1) {
  // STEPS: appear one by one, each "running" then becomes "done"
  const steps = isGoal1 ? [
    { text: 'Searched founders with active goal labeled', detail: 'goal_1', count: '52 founders' },
    { text: 'Filtered to past due date or no progress in 21+ days', count: '8 matched' },
    { text: 'Cross-referenced with milestone status and last update', count: '6 confirmed stalling' },
    { text: 'Looked up declared blockers from latest founder updates', count: '4 with blockers' }
  ] : [
    { text: 'Searched founders with declared fundraising activity', detail: 'cohort_7', count: '24 founders' },
    { text: 'Pulled raise stage and check-size targets', count: '24 records' },
    { text: 'Cross-referenced with last 30 days of activity', count: '18 active' }
  ];

  for (let i = 0; i < steps.length; i++) {
    const s = steps[i];
    const stepEl = document.createElement('div');
    stepEl.className = 'step running';
    stepEl.innerHTML = `
      <span class="step-text">${s.text}${s.detail ? ' <span class="step-detail">' + s.detail + '</span>' : ''}</span>
      <span class="step-count">${s.count}</span>
    `;
    stepsList.appendChild(stepEl);
    requestAnimationFrame(() => stepEl.classList.add('appear'));
    await sleep(500 + Math.random() * 400);
    stepEl.classList.remove('running');
    stepEl.classList.add('done');
  }

  // After steps done, transition the steps section header
  stepsEl.classList.remove('thinking');
  stepsHText.textContent = `Reasoning · ${steps.length} steps`;

  await sleep(200);

  // META appears
  qMeta.style.display = 'flex';
  $('q-time').textContent = `Answered in ${(steps.length * 0.6).toFixed(1)}s`;
  $('q-scope').textContent = isGoal1 ? '52 founders' : '24 founders';

  await sleep(150);

  // ANSWER streams in (typewriter effect for the first paragraph)
  const answerHtml = isGoal1 ? `
    <p>Six founders in the active cohorts are currently stalling on their first program goal. Of those, four have declared specific blockers in their last update — the dominant theme is <strong>buyer procurement timelines stretching beyond expected</strong>, particularly in industrial and healthcare sectors<a class="cite">1</a><a class="cite">2</a>. The remaining two have not posted an update in 21+ days, which historically correlates with disengagement risk<a class="cite">3</a>.</p>
    <p>The pattern is concentrated in <strong>Cohort 7 (4 of 6 stalling founders)</strong>, suggesting a cohort-level intervention may be more effective than individual outreach. Three of the four Cohort 7 cases share a common need for industrial-buyer mentorship — a gap currently underserved in the mentor pool<a class="cite">4</a>.</p>
    <div class="ans-h">Recommended next steps</div>
    <p>Offer a single group office-hours session focused on procurement navigation, led by <strong>Jordan Taylor</strong> (industrial GTM, currently mentoring 2 founders). Re-engage the two silent founders directly — Maya Rodriguez and Tope Nwankwo — before extending their goal deadlines.</p>
  ` : `
    <p>Cohort 7 fundraising activity is up 24% month-over-month, with <strong>3 founders actively raising</strong> and 5 more preparing decks. The momentum is concentrated in climate and fintech<a class="cite">1</a><a class="cite">2</a>.</p>
    <p>Average target check size has increased from $1.2M to $1.8M as more founders move from pre-seed to seed. Two have closed in the last 60 days<a class="cite">3</a>.</p>
  `;

  await streamAnswerWithCursor(answerHtml);

  // ARTIFACTS: render below the answer
  artifactsEl.innerHTML = isGoal1 ? renderGoal1Artifacts() : renderFundraisingArtifacts();

  // Trigger bar animations
  setTimeout(() => {
    artifactsEl.querySelectorAll('.fill').forEach(b => {
      b.style.width = b.dataset.width;
    });
  }, 800);

  await sleep(400);

  // ACTIONS show
  if (isGoal1) {
    actionsEl.style.display = 'block';
    actionsEl.style.opacity = '0';
    actionsEl.style.transform = 'translateY(8px)';
    actionsEl.style.transition = 'opacity 0.3s, transform 0.3s';
    requestAnimationFrame(() => {
      actionsEl.style.opacity = '1';
      actionsEl.style.transform = 'translateY(0)';
    });
  }

  // CITATIONS interactive
  document.querySelectorAll('.cite').forEach(c => {
    c.addEventListener('click', () => {
      showToast(`Source ${c.textContent}: opening details…`);
    });
  });
}

/* ===========================
   STREAMING ANSWER (smooth fade-in per block)
=========================== */
async function streamAnswerWithCursor(html) {
  // We split into block-level pieces and reveal them sequentially
  const tmp = document.createElement('div');
  tmp.innerHTML = html;
  answerEl.innerHTML = '';

  // Add a cursor placeholder
  const cursor = document.createElement('span');
  cursor.className = 'cursor';

  for (const child of [...tmp.children]) {
    answerEl.appendChild(child);
    answerEl.appendChild(cursor);
    await sleep(350 + Math.random() * 200);
  }
  // Remove cursor when done
  cursor.remove();
}

/* ===========================
   ARTIFACT RENDERERS
=========================== */
function renderGoal1Artifacts() {
  return `
    <div class="artifact delay-1">
      <div class="stats">
        <div class="stat">
          <div class="lbl">Stalling</div>
          <div class="val">6</div>
          <div class="delta down">+2 from last week</div>
        </div>
        <div class="stat">
          <div class="lbl">With blockers</div>
          <div class="val">4</div>
          <div class="delta">67% of stalling</div>
        </div>
        <div class="stat">
          <div class="lbl">Silent 21+ days</div>
          <div class="val">2</div>
          <div class="delta down">+1 from last week</div>
        </div>
        <div class="stat">
          <div class="lbl">On track</div>
          <div class="val">46</div>
          <div class="delta up">88% of cohort</div>
        </div>
      </div>
    </div>

    <div class="artifact delay-2">
      <div class="chart">
        <div class="chart-h">
          <h3>Stalling by cohort</h3>
          <span class="meta">6 founders · last 21 days</span>
        </div>
        <div class="barchart">
          <div class="bar-row">
            <span class="label">Cohort 7 · U of T</span>
            <div class="track"><div class="fill warn" data-width="80%"></div></div>
            <span class="val">4</span>
          </div>
          <div class="bar-row">
            <span class="label">Cohort 6 · U of T</span>
            <div class="track"><div class="fill ink" data-width="40%"></div></div>
            <span class="val">2</span>
          </div>
          <div class="bar-row">
            <span class="label">Cohort 5 · alumni</span>
            <div class="track"><div class="fill ink" data-width="0%"></div></div>
            <span class="val">0</span>
          </div>
        </div>
      </div>
    </div>

    <div class="artifact delay-3">
      <div class="rec-list">
        <div class="rec-h">
          <span>Stalling founders</span>
          <span class="ct">6 records</span>
        </div>
        ${recRow('AY','av-1','Amina Yusuf','Northline Carbon Labs · Cohort 7','ARC procurement review pushed to Q3','Blocker')}
        ${recRow('MR','av-4','Maya Rodriguez','Verda Forge · Cohort 7','No update in 24 days','Silent')}
        ${recRow('KW','av-3','Kojo Wilson','Tendril Health · Cohort 6','Health-system buyer cycle stretched','Blocker')}
        ${recRow('DK','av-5','Dani Kwame','Loomwork · Cohort 6','Hiring delay blocking GTM','Blocker')}
        ${recRow('TN','av-6','Tope Nwankwo','Halo Studios · Cohort 7','No update in 28 days','Silent')}
        ${recRow('EO','av-2','Eze Onuoha','Maple & Yam · Cohort 7','Retail buyer review delayed','Blocker')}
        <div class="rec-foot">
          <span>Showing 6 of 6 matches</span>
          <a>Open in directory →</a>
        </div>
      </div>
    </div>
  `;
}

function recRow(initials, avClass, name, sub, reason, tag) {
  return `
    <div class="rec">
      <div class="av ${avClass}">${initials}</div>
      <div>
        <div class="rec-name">${name}</div>
        <div class="rec-sub">${sub}</div>
      </div>
      <div class="rec-reason">${reason}</div>
      <span class="rec-tag"><span class="dot"></span>${tag}</span>
      <span class="rec-arrow">›</span>
    </div>
  `;
}

function renderFundraisingArtifacts() {
  return `
    <div class="artifact delay-1">
      <div class="stats">
        <div class="stat"><div class="lbl">Actively raising</div><div class="val">3</div><div class="delta up">+1 this month</div></div>
        <div class="stat"><div class="lbl">Preparing</div><div class="val">5</div><div class="delta">21% of cohort</div></div>
        <div class="stat"><div class="lbl">Avg target</div><div class="val">$1.8M</div><div class="delta up">+50% MoM</div></div>
        <div class="stat"><div class="lbl">Closed</div><div class="val">2</div><div class="delta">last 60 days</div></div>
      </div>
    </div>
    <div class="artifact delay-2">
      <div class="chart">
        <div class="chart-h"><h3>Active raises by sector</h3><span class="meta">3 founders</span></div>
        <div class="barchart">
          <div class="bar-row"><span class="label">Climate</span><div class="track"><div class="fill ink" data-width="66%"></div></div><span class="val">2</span></div>
          <div class="bar-row"><span class="label">Fintech</span><div class="track"><div class="fill ink" data-width="33%"></div></div><span class="val">1</span></div>
        </div>
      </div>
    </div>
  `;
}

/* ===========================
   ACTION CHIPS
=========================== */
document.addEventListener('click', (e) => {
  const fa = e.target.closest('.fa');
  if (!fa || fa.classList.contains('applied')) return;
  fa.classList.add('applied');
  const labels = {
    campaign: 'Campaign drafted with 6 recipients',
    mentor: 'Mentor session queued',
    recurring: 'Recurring check scheduled',
    export: 'CSV exported'
  };
  showToast(labels[fa.dataset.action] || 'Action applied');
});

function showToast(text) {
  toastText.textContent = text;
  toast.classList.add('show');
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => toast.classList.remove('show'), 2400);
}

/* ===========================
   STEPS COLLAPSE
=========================== */
$('steps-toggle').addEventListener('click', () => {
  stepsEl.classList.toggle('collapsed');
});
</script>

</body>
</html>
```
