# BFN Loading Patterns HTML Reference

This file preserves the user-provided HTML reference for the BFN loading system.

Implementation note: use this as the visual, motion, and interaction reference for BFN loading behavior while keeping real product states grounded in truthful route transitions, actual AI execution phases, structural skeletons, and measurable upload progress only.

```html
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>BFN — Loading patterns</title>
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;450;500;550&family=JetBrains+Mono:wght@400;500&family=Source+Serif+4:wght@400;500&display=swap" rel="stylesheet" />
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
    line-height: 1.55;
    letter-spacing: -0.005em;
  }
  .mono { font-family: 'JetBrains Mono', monospace; font-size: 12px; }
  button { font-family: inherit; font-size: inherit; cursor: pointer; }
  input:focus, textarea:focus, select:focus { outline: none; }

  /* ============ DEMO PAGE LAYOUT ============ */
  .demo-page {
    max-width: 1100px;
    margin: 0 auto;
    padding: 32px 28px 80px;
  }
  .demo-h {
    font-size: 24px;
    font-weight: 500;
    letter-spacing: -0.018em;
    margin: 0 0 6px;
  }
  .demo-sub {
    font-size: 14px;
    color: var(--ink-3);
    margin: 0 0 36px;
    max-width: 60ch;
    line-height: 1.55;
  }

  .pattern {
    margin-bottom: 56px;
  }
  .pattern-h {
    display: flex; align-items: baseline; justify-content: space-between;
    margin: 0 0 14px;
    padding-bottom: 10px;
    border-bottom: 0.5px solid var(--line);
  }
  .pattern-h-l {
    display: flex; align-items: baseline; gap: 12px;
  }
  .pattern-h h2 {
    font-size: 14px; font-weight: 500; margin: 0;
  }
  .pattern-h-mono {
    font-family: 'JetBrains Mono', monospace;
    font-size: 11.5px;
    color: var(--ink-3);
  }
  .pattern-desc {
    font-size: 12.5px;
    color: var(--ink-3);
    margin: 0 0 16px;
    max-width: 70ch;
    line-height: 1.55;
  }
  .pattern-actions {
    display: flex; gap: 6px;
  }
  .demo-btn {
    height: 26px; padding: 0 10px;
    font-size: 12px; font-weight: 450;
    color: var(--ink-2); background: var(--surface);
    border: 0.5px solid var(--line-2); border-radius: var(--radius);
    display: inline-flex; align-items: center; gap: 5px;
    box-shadow: 0 1px 0 rgba(27,27,24,0.02);
  }
  .demo-btn:hover { background: var(--surface-hover); border-color: var(--line-3); color: var(--ink); }
  .demo-btn svg { width: 11px; height: 11px; stroke-width: 1.6; }

  /* The demo "stage" where the loading pattern plays */
  .stage {
    position: relative;
    background: var(--bg);
    border: 0.5px solid var(--line);
    border-radius: var(--radius-lg);
    overflow: hidden;
    transition: opacity 0.2s;
  }
  .stage.tall { min-height: 480px; }
  .stage.medium { min-height: 320px; }
  .stage.short { min-height: 180px; }

  /* ============ PATTERN 1 — SPLASH (full-screen logo breathe) ============ */
  .splash {
    position: absolute; inset: 0;
    background: var(--bg);
    display: grid; place-items: center;
    flex-direction: column;
    z-index: 10;
  }
  .splash-inner {
    display: flex; flex-direction: column; align-items: center;
  }
  .splash-logo {
    width: 56px; height: 56px;
    border-radius: 12px;
    background: var(--ink);
    color: #fff;
    display: grid; place-items: center;
    font-size: 24px;
    font-weight: 550;
    letter-spacing: -0.02em;
    margin-bottom: 18px;
    animation: logo-breathe 2.6s ease-in-out infinite;
  }
  @keyframes logo-breathe {
    0%, 100% {
      box-shadow: 0 0 0 0 rgba(27,27,24,0.12), 0 1px 2px rgba(27,27,24,0.04);
    }
    50% {
      box-shadow: 0 0 0 16px rgba(27,27,24,0), 0 1px 2px rgba(27,27,24,0.04);
    }
  }
  .splash-name {
    font-size: 14px;
    font-weight: 500;
    color: var(--ink);
    margin: 0 0 4px;
    letter-spacing: -0.005em;
  }
  .splash-status {
    font-size: 12px;
    color: var(--ink-3);
    text-align: center;
    line-height: 1.5;
    transition: opacity 0.3s;
    min-height: 18px;
  }
  .splash-status .word {
    display: inline-block;
    animation: word-fade 1.8s ease-in-out infinite;
  }
  @keyframes word-fade {
    0%, 100% { opacity: 0.4; }
    50% { opacity: 1; }
  }

  /* ============ PATTERN 2 — TOP BAR PROGRESS (Linear-style) ============ */
  .demo-app {
    background: var(--bg);
    height: 100%;
    display: flex; flex-direction: column;
  }
  .demo-top {
    padding: 12px 24px;
    border-bottom: 0.5px solid var(--line);
    background: var(--bg);
    display: flex; align-items: center; justify-content: space-between;
    position: relative;
    flex-shrink: 0;
  }
  .demo-top-l {
    display: flex; align-items: center; gap: 10px;
    font-size: 12.5px; color: var(--ink-3);
  }
  .demo-top-l .here { color: var(--ink); font-weight: 500; }
  .demo-top-r {
    display: flex; gap: 6px;
  }
  /* The progress strip — sits on the bottom border of the top bar */
  .top-progress {
    position: absolute;
    bottom: 0; left: 0;
    height: 1.5px;
    background: var(--ink);
    width: 0;
    transition: width 0.2s ease;
    border-radius: 0 999px 999px 0;
  }
  .top-progress.indeterminate {
    width: 30% !important;
    animation: top-prog-slide 1.4s ease-in-out infinite;
  }
  @keyframes top-prog-slide {
    0%   { left: -30%; }
    100% { left: 100%; }
  }
  .top-progress.magic { background: var(--magic); }

  .demo-content {
    flex: 1;
    padding: 28px;
    overflow: hidden;
  }
  .demo-content-h {
    font-size: 18px;
    font-weight: 500;
    margin: 0 0 4px;
    letter-spacing: -0.012em;
  }
  .demo-content-sub {
    font-size: 13px;
    color: var(--ink-3);
    margin: 0 0 20px;
  }

  /* ============ PATTERN 3 — SKELETON ============ */
  .skeleton-grid {
    display: grid;
    grid-template-columns: 240px 1fr;
    gap: 0;
    height: 100%;
  }
  .skel-side {
    border-right: 0.5px solid var(--line);
    padding: 16px 12px;
    display: flex; flex-direction: column; gap: 10px;
  }
  .skel-main {
    padding: 28px;
  }
  .skel-bar {
    background: var(--surface-alt);
    border-radius: 4px;
    position: relative;
    overflow: hidden;
  }
  .skel-bar::after {
    content: '';
    position: absolute;
    inset: 0;
    background: linear-gradient(
      90deg,
      transparent 0%,
      rgba(255,255,255,0.6) 50%,
      transparent 100%
    );
    animation: skel-shimmer 1.8s ease-in-out infinite;
  }
  @keyframes skel-shimmer {
    0%   { transform: translateX(-100%); }
    100% { transform: translateX(100%); }
  }
  .skel-bar.line { height: 12px; }
  .skel-bar.line-tall { height: 16px; }
  .skel-bar.line-large { height: 22px; }
  .skel-bar.w-30 { width: 30%; }
  .skel-bar.w-40 { width: 40%; }
  .skel-bar.w-50 { width: 50%; }
  .skel-bar.w-60 { width: 60%; }
  .skel-bar.w-70 { width: 70%; }
  .skel-bar.w-80 { width: 80%; }
  .skel-bar.w-90 { width: 90%; }
  .skel-bar.circle {
    width: 24px; height: 24px;
    border-radius: 50%;
  }
  .skel-bar.circle-lg {
    width: 36px; height: 36px;
    border-radius: 50%;
  }
  .skel-row-pair {
    display: flex; align-items: center; gap: 10px;
    padding: 6px 0;
  }
  .skel-row-pair .lines { flex: 1; display: flex; flex-direction: column; gap: 4px; }
  .skel-card-grid {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 10px;
  }
  .skel-card {
    padding: 14px;
    border: 0.5px solid var(--line);
    border-radius: var(--radius-md);
    background: var(--surface);
    display: flex; flex-direction: column; gap: 8px;
  }

  /* ============ PATTERN 4 — AI/MAGIC PROCESSING ============ */
  .magic-load {
    height: 100%;
    display: grid; place-items: center;
  }
  .magic-load-inner {
    display: flex; flex-direction: column; align-items: center;
    max-width: 420px; text-align: center;
    padding: 0 24px;
  }
  .magic-orb {
    width: 48px; height: 48px;
    margin-bottom: 18px;
    position: relative;
  }
  .magic-orb svg {
    width: 100%; height: 100%;
    color: var(--magic);
    animation: orb-spin 4s linear infinite;
    filter: drop-shadow(0 0 12px rgba(91,63,204,0.18));
  }
  .magic-orb::before {
    content: '';
    position: absolute;
    inset: -4px;
    border-radius: 50%;
    border: 0.5px solid rgba(91,63,204,0.18);
    animation: orb-pulse 2.6s ease-in-out infinite;
  }
  @keyframes orb-spin {
    to { transform: rotate(360deg); }
  }
  @keyframes orb-pulse {
    0%, 100% {
      transform: scale(1);
      opacity: 0.6;
    }
    50% {
      transform: scale(1.4);
      opacity: 0;
    }
  }
  .magic-h {
    font-size: 16px;
    font-weight: 500;
    color: var(--ink);
    margin: 0 0 6px;
  }
  .magic-sub {
    font-size: 13px;
    color: var(--ink-3);
    margin: 0 0 18px;
    line-height: 1.55;
  }
  /* Step list under the magic orb */
  .magic-steps {
    display: flex; flex-direction: column;
    gap: 4px;
    width: 100%;
  }
  .magic-step {
    display: flex; align-items: center; gap: 8px;
    padding: 6px 12px;
    background: transparent;
    border-radius: var(--radius);
    font-size: 12.5px;
    color: var(--ink-3);
    transition: opacity 0.3s, color 0.3s;
  }
  .magic-step.done { color: var(--ink-2); }
  .magic-step.active { color: var(--ink); font-weight: 500; }
  .magic-step.pending { opacity: 0.4; }
  .magic-step .step-dot {
    width: 8px; height: 8px;
    border-radius: 50%;
    background: var(--surface);
    border: 0.5px solid var(--line-3);
    flex-shrink: 0;
    transition: all 0.2s;
  }
  .magic-step.done .step-dot { background: var(--ok); border-color: var(--ok); }
  .magic-step.active .step-dot {
    background: var(--magic);
    border-color: var(--magic);
    animation: step-active-pulse 1.4s ease-in-out infinite;
  }
  @keyframes step-active-pulse {
    0%, 100% { box-shadow: 0 0 0 0 rgba(91,63,204,0.5); }
    50%      { box-shadow: 0 0 0 5px rgba(91,63,204,0); }
  }
  .magic-step .step-time {
    margin-left: auto;
    font-size: 11px;
    color: var(--ink-4);
    font-variant-numeric: tabular-nums;
  }

  /* ============ PATTERN 5 — INLINE BUTTON LOADING ============ */
  .inline-stage {
    padding: 32px;
    display: flex; flex-direction: column; gap: 20px;
    align-items: flex-start;
  }
  .inline-row {
    display: flex; align-items: center; gap: 14px;
  }
  .inline-row > .label {
    font-size: 12px;
    color: var(--ink-3);
    width: 140px;
  }
  .btn {
    height: 30px; padding: 0 12px;
    font-size: 13px; font-weight: 450;
    color: var(--ink-2); background: var(--surface);
    border: 0.5px solid var(--line-2); border-radius: var(--radius);
    display: inline-flex; align-items: center; gap: 6px;
    box-shadow: 0 1px 0 rgba(27,27,24,0.02);
  }
  .btn-primary { background: var(--ink); border-color: var(--ink); color: #fff; }
  .btn-primary:hover { background: #000; }
  .btn-magic { color: var(--magic); border-color: rgba(91,63,204,0.18); }
  .btn-magic:hover { background: var(--magic-soft); }

  /* In-button spinner: 3 dots that pulse in sequence */
  .dots {
    display: inline-flex; gap: 3px; align-items: center;
  }
  .dots i {
    width: 4px; height: 4px;
    border-radius: 50%;
    background: currentColor;
    opacity: 0.4;
    animation: dots-pulse 1.2s ease-in-out infinite;
  }
  .dots i:nth-child(2) { animation-delay: 0.15s; }
  .dots i:nth-child(3) { animation-delay: 0.3s; }
  @keyframes dots-pulse {
    0%, 100% { opacity: 0.4; transform: translateY(0); }
    50%      { opacity: 1; transform: translateY(-1px); }
  }

  /* Card loading inline */
  .demo-card {
    width: 280px;
    background: var(--surface);
    border: 0.5px solid var(--line);
    border-radius: var(--radius-lg);
    padding: 14px 16px;
    position: relative;
    overflow: hidden;
  }
  .demo-card-h {
    font-size: 11px;
    color: var(--ink-3);
    font-weight: 500;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    margin-bottom: 10px;
  }
  /* Subtle ambient stripe at the bottom of a loading card */
  .card-loading-bar {
    position: absolute;
    left: 0; right: 0; bottom: 0;
    height: 1.5px;
    background: linear-gradient(
      90deg,
      transparent 0%,
      var(--ink-3) 50%,
      transparent 100%
    );
    background-size: 50% 100%;
    background-repeat: no-repeat;
    animation: card-bar-slide 1.6s ease-in-out infinite;
  }
  @keyframes card-bar-slide {
    0%   { background-position: -50% 0; }
    100% { background-position: 150% 0; }
  }

  /* ============ PATTERN 6 — DETERMINATE PROGRESS (long ops) ============ */
  .det-stage {
    padding: 36px 32px;
    height: 100%;
    display: grid; place-items: center;
  }
  .det-inner {
    width: 100%; max-width: 460px;
    background: var(--surface);
    border: 0.5px solid var(--line);
    border-radius: var(--radius-lg);
    padding: 22px 24px;
    box-shadow: 0 1px 2px rgba(27,27,24,0.02), 0 6px 22px rgba(27,27,24,0.04);
  }
  .det-head {
    display: flex; align-items: center; gap: 12px;
    margin-bottom: 14px;
  }
  .det-icon {
    width: 28px; height: 28px;
    border-radius: 7px;
    background: var(--magic-soft);
    color: var(--magic);
    display: grid; place-items: center;
    flex-shrink: 0;
  }
  .det-icon svg { width: 13px; height: 13px; stroke-width: 1.6; }
  .det-title {
    font-size: 13.5px;
    font-weight: 500;
    margin: 0 0 1px;
  }
  .det-sub {
    font-size: 11.5px;
    color: var(--ink-3);
  }
  .det-percent {
    margin-left: auto;
    font-size: 14px;
    font-weight: 500;
    font-variant-numeric: tabular-nums;
    color: var(--ink);
  }
  .det-bar {
    height: 4px;
    background: var(--surface-alt);
    border-radius: 999px;
    overflow: hidden;
    margin-bottom: 12px;
  }
  .det-bar-fill {
    height: 100%;
    background: var(--ink);
    border-radius: 999px;
    transition: width 0.6s cubic-bezier(0.2, 0.8, 0.2, 1);
    width: 0%;
  }
  .det-bar-fill.magic { background: var(--magic); }
  .det-status {
    font-size: 12px;
    color: var(--ink-2);
    line-height: 1.5;
    display: flex; align-items: center; gap: 6px;
  }
  .det-status .live-dot {
    width: 5px; height: 5px;
    border-radius: 50%;
    background: var(--magic);
    animation: dot-breathe 2.6s ease-in-out infinite;
  }
  @keyframes dot-breathe {
    0%, 100% { box-shadow: 0 0 0 0 rgba(91,63,204,0.45); }
    50%      { box-shadow: 0 0 0 4px rgba(91,63,204,0); }
  }
  .det-meta {
    display: flex; gap: 14px;
    margin-top: 12px;
    padding-top: 12px;
    border-top: 0.5px solid var(--line);
    font-size: 11.5px;
    color: var(--ink-3);
  }
  .det-meta b { color: var(--ink-2); font-weight: 500; }

  /* ============ PATTERN 7 — DOT GRID (ambient ambient) ============ */
  .dotgrid-stage {
    padding: 36px 32px;
    height: 100%;
    display: grid; place-items: center;
    position: relative;
    overflow: hidden;
  }
  .dotgrid-bg {
    position: absolute; inset: 0;
    background-image: radial-gradient(circle, var(--line-3) 0.5px, transparent 0.5px);
    background-size: 18px 18px;
    opacity: 0.4;
    animation: grid-fade 4s ease-in-out infinite;
  }
  @keyframes grid-fade {
    0%, 100% { opacity: 0.25; }
    50% { opacity: 0.45; }
  }
  .dotgrid-content {
    position: relative; z-index: 2;
    text-align: center;
  }
  .dotgrid-mark {
    width: 44px; height: 44px;
    border-radius: 10px;
    background: var(--ink);
    color: #fff;
    display: inline-grid; place-items: center;
    font-size: 18px; font-weight: 550;
    margin-bottom: 16px;
    position: relative;
    animation: mark-float 3s ease-in-out infinite;
  }
  @keyframes mark-float {
    0%, 100% { transform: translateY(0); }
    50% { transform: translateY(-4px); }
  }
  .dotgrid-text {
    font-size: 14px;
    color: var(--ink);
    margin: 0 0 4px;
    font-weight: 500;
  }
  .dotgrid-sub {
    font-size: 12px;
    color: var(--ink-3);
  }

  /* ============ PATTERN 8 — INLINE TYPING/STREAMING ============ */
  .streaming-stage {
    padding: 32px;
    height: 100%;
  }
  .streaming-card {
    max-width: 520px; margin: 0 auto;
    background: var(--surface);
    border: 0.5px solid var(--line);
    border-radius: var(--radius-lg);
    padding: 20px 22px;
  }
  .streaming-h {
    font-size: 11px;
    color: var(--ink-3);
    font-weight: 500;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    margin: 0 0 12px;
    display: flex; align-items: center; gap: 6px;
  }
  .streaming-h svg {
    width: 11px; height: 11px;
    color: var(--magic);
    animation: orb-spin 4s linear infinite;
  }
  .streaming-text {
    font-size: 14px;
    line-height: 1.7;
    color: var(--ink);
  }
  .streaming-cursor {
    display: inline-block;
    width: 2px; height: 1em;
    background: var(--magic);
    margin-left: 2px;
    vertical-align: -2px;
    animation: cursor-blink 1s step-end infinite;
  }
  @keyframes cursor-blink {
    50% { opacity: 0; }
  }

  /* ============ TABLE OF PATTERNS ============ */
  .toc {
    background: var(--surface);
    border: 0.5px solid var(--line);
    border-radius: var(--radius-lg);
    padding: 18px 22px;
    margin-bottom: 36px;
  }
  .toc-h {
    font-size: 11px;
    color: var(--ink-3);
    font-weight: 500;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    margin-bottom: 12px;
  }
  .toc-list {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 8px 24px;
  }
  .toc-item {
    display: grid;
    grid-template-columns: 22px 1fr auto;
    gap: 10px;
    padding: 6px 0;
    align-items: center;
    border-bottom: 0.5px solid var(--line);
    font-size: 13px;
    cursor: pointer;
    background: transparent; border: none;
    text-align: left;
    font-family: inherit;
    border-bottom: 0.5px solid var(--line);
  }
  .toc-item:hover { color: var(--ink); }
  .toc-item:hover .toc-num { color: var(--ink); }
  .toc-num {
    font-family: 'JetBrains Mono', monospace;
    font-size: 11px;
    color: var(--ink-4);
  }
  .toc-when {
    font-size: 11.5px;
    color: var(--ink-3);
  }

  @media (max-width: 720px) {
    .toc-list { grid-template-columns: 1fr; }
    .skeleton-grid { grid-template-columns: 1fr; }
    .skel-side { display: none; }
  }
</style>
</head>
<body>

<div class="demo-page">
  <h1 class="demo-h">Loading patterns</h1>
  <p class="demo-sub">Eight loading states for the BFN system, each tuned to a specific context. The motion language stays consistent — 2.6s ambient breathe for "alive," 1.4–1.8s for active processing, 120ms for transitions. No spinners, no entrance animations on page load, nothing that screams.</p>

  <!-- TABLE OF CONTENTS -->
  <div class="toc">
    <div class="toc-h">Pattern index</div>
    <div class="toc-list">
      <button class="toc-item"><span class="toc-num">01</span><span>Splash · logo breathe</span><span class="toc-when">App boot</span></button>
      <button class="toc-item"><span class="toc-num">02</span><span>Top-bar progress strip</span><span class="toc-when">Page transition</span></button>
      <button class="toc-item"><span class="toc-num">03</span><span>Skeleton placeholders</span><span class="toc-when">Content load</span></button>
      <button class="toc-item"><span class="toc-num">04</span><span>AI processing · magic orb</span><span class="toc-when">Ask, audit, generate</span></button>
      <button class="toc-item"><span class="toc-num">05</span><span>Inline button · 3-dot pulse</span><span class="toc-when">Action confirm</span></button>
      <button class="toc-item"><span class="toc-num">06</span><span>Determinate progress</span><span class="toc-when">Long operations</span></button>
      <button class="toc-item"><span class="toc-num">07</span><span>Dot-grid ambient</span><span class="toc-when">Empty / waiting</span></button>
      <button class="toc-item"><span class="toc-num">08</span><span>Streaming text · cursor</span><span class="toc-when">AI answer flow</span></button>
    </div>
  </div>

  <!-- ========================================================== -->
  <!-- PATTERN 1: SPLASH (logo breathe) -->
  <!-- ========================================================== -->
  <div class="pattern">
    <div class="pattern-h">
      <div class="pattern-h-l">
        <span class="pattern-h-mono">01</span>
        <h2>Splash · logo breathe</h2>
      </div>
      <div class="pattern-actions">
        <button class="demo-btn" data-replay="splash">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M3 12a9 9 0 0115-6.7L21 8M21 3v5h-5"/></svg>
          Replay
        </button>
      </div>
    </div>
    <p class="pattern-desc">Used for the first-paint app load. Single ink-black logo tile with a 2.6s outward halo (same rhythm as the live dots). Status text fades word-by-word so it never feels like a frozen progress message.</p>

    <div class="stage tall" id="stage-splash">
      <div class="splash" id="splash">
        <div class="splash-inner">
          <div class="splash-logo">B</div>
          <div class="splash-name">BFN Incubator</div>
          <div class="splash-status"><span class="word" id="splash-word">Loading workspace…</span></div>
        </div>
      </div>
    </div>
  </div>

  <!-- ========================================================== -->
  <!-- PATTERN 2: TOP BAR PROGRESS -->
  <!-- ========================================================== -->
  <div class="pattern">
    <div class="pattern-h">
      <div class="pattern-h-l">
        <span class="pattern-h-mono">02</span>
        <h2>Top-bar progress strip</h2>
      </div>
      <div class="pattern-actions">
        <button class="demo-btn" data-replay="topbar">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M3 12a9 9 0 0115-6.7L21 8M21 3v5h-5"/></svg>
          Replay
        </button>
      </div>
    </div>
    <p class="pattern-desc">Linear-style. A 1.5px ink-black bar appears at the bottom of the top bar during page transitions. Indeterminate by default (slides 1.4s); switches to determinate when the operation has known progress (e.g., file upload). Magic-purple variant for AI navigations.</p>

    <div class="stage medium" id="stage-topbar">
      <div class="demo-app">
        <div class="demo-top">
          <div class="demo-top-l">
            <span>Directory</span>
            <span style="color:var(--ink-4);">/</span>
            <span class="here">Amina Yusuf</span>
          </div>
          <div class="demo-top-r">
            <button class="demo-btn">Share</button>
            <button class="demo-btn">Reach out</button>
          </div>
          <div class="top-progress indeterminate" id="top-progress"></div>
        </div>
        <div class="demo-content" style="opacity: 0.4;">
          <h3 class="demo-content-h">Loading profile…</h3>
          <p class="demo-content-sub">Page content fades to 40% opacity while the bar slides.</p>
        </div>
      </div>
    </div>
  </div>

  <!-- ========================================================== -->
  <!-- PATTERN 3: SKELETON PLACEHOLDERS -->
  <!-- ========================================================== -->
  <div class="pattern">
    <div class="pattern-h">
      <div class="pattern-h-l">
        <span class="pattern-h-mono">03</span>
        <h2>Skeleton placeholders</h2>
      </div>
      <div class="pattern-actions">
        <button class="demo-btn" data-replay="skel">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M3 12a9 9 0 0115-6.7L21 8M21 3v5h-5"/></svg>
          Replay
        </button>
      </div>
    </div>
    <p class="pattern-desc">Used when the UI structure itself is the loading message — directory rows, mentor matches, audit drafts. Surface-alt fills with a 1.8s shimmer sweeping left-to-right. Never on top of real content; only as placeholders before content arrives.</p>

    <div class="stage tall" id="stage-skel">
      <div class="skeleton-grid">
        <div class="skel-side">
          <div class="skel-row-pair">
            <div class="skel-bar circle"></div>
            <div class="lines">
              <div class="skel-bar line w-70"></div>
              <div class="skel-bar line w-40"></div>
            </div>
          </div>
          <div class="skel-bar line w-60" style="margin-top: 12px; height: 8px;"></div>
          <div class="skel-bar line-tall w-90"></div>
          <div class="skel-bar line-tall w-70"></div>
          <div class="skel-bar line-tall w-80"></div>
          <div class="skel-bar line w-40" style="margin-top: 12px; height: 8px;"></div>
          <div class="skel-bar line-tall w-60"></div>
          <div class="skel-bar line-tall w-50"></div>
        </div>

        <div class="skel-main">
          <div class="skel-bar line-large w-50" style="margin-bottom: 8px;"></div>
          <div class="skel-bar line w-70" style="margin-bottom: 28px;"></div>

          <div class="skel-card-grid">
            <div class="skel-card">
              <div class="skel-bar line w-30" style="height: 8px;"></div>
              <div class="skel-bar line-tall w-80"></div>
              <div class="skel-bar line w-90" style="margin-top: 8px;"></div>
              <div class="skel-bar line w-60"></div>
            </div>
            <div class="skel-card">
              <div class="skel-bar line w-40" style="height: 8px;"></div>
              <div class="skel-bar line-tall w-70"></div>
              <div class="skel-bar line w-90" style="margin-top: 8px;"></div>
              <div class="skel-bar line w-50"></div>
            </div>
            <div class="skel-card">
              <div class="skel-bar line w-30" style="height: 8px;"></div>
              <div class="skel-bar line-tall w-90"></div>
              <div class="skel-bar line w-80" style="margin-top: 8px;"></div>
              <div class="skel-bar line w-70"></div>
            </div>
            <div class="skel-card">
              <div class="skel-bar line w-40" style="height: 8px;"></div>
              <div class="skel-bar line-tall w-60"></div>
              <div class="skel-bar line w-90" style="margin-top: 8px;"></div>
              <div class="skel-bar line w-50"></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>

  <!-- ========================================================== -->
  <!-- PATTERN 4: AI PROCESSING (magic orb + steps) -->
  <!-- ========================================================== -->
  <div class="pattern">
    <div class="pattern-h">
      <div class="pattern-h-l">
        <span class="pattern-h-mono">04</span>
        <h2>AI processing · magic orb</h2>
      </div>
      <div class="pattern-actions">
        <button class="demo-btn" data-replay="magic">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M3 12a9 9 0 0115-6.7L21 8M21 3v5h-5"/></svg>
          Replay
        </button>
      </div>
    </div>
    <p class="pattern-desc">For Ask AI, audit generation, and AI enrichment moments. The four-point sparkle rotates slowly (4s) inside an outward-pulsing halo. Below it, the actual reasoning steps tick green as they complete — same vocabulary as the audit page reasoning trace.</p>

    <div class="stage tall" id="stage-magic">
      <div class="magic-load">
        <div class="magic-load-inner">
          <div class="magic-orb">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4">
              <path d="M12 3l1.5 4.5L18 9l-4.5 1.5L12 15l-1.5-4.5L6 9l4.5-1.5L12 3z"/>
              <path d="M19 14l.7 2.1L22 17l-2.3.9L19 20l-.7-2.1L16 17l2.3-.9L19 14z"/>
            </svg>
          </div>
          <h3 class="magic-h">Drafting your audit sheet</h3>
          <p class="magic-sub">Synthesizing data across 76 founders and 4 sources. This usually takes about 30 seconds.</p>
          <div class="magic-steps" id="magic-steps">
            <div class="magic-step done"><span class="step-dot"></span>Loaded cohort context<span class="step-time">2s</span></div>
            <div class="magic-step done"><span class="step-dot"></span>Computed health metrics<span class="step-time">5s</span></div>
            <div class="magic-step active"><span class="step-dot"></span>Drafting executive summary<span class="step-time">…</span></div>
            <div class="magic-step pending"><span class="step-dot"></span>Building stalling table</div>
            <div class="magic-step pending"><span class="step-dot"></span>Recommending interventions</div>
          </div>
        </div>
      </div>
    </div>
  </div>

  <!-- ========================================================== -->
  <!-- PATTERN 5: INLINE BUTTON LOADING -->
  <!-- ========================================================== -->
  <div class="pattern">
    <div class="pattern-h">
      <div class="pattern-h-l">
        <span class="pattern-h-mono">05</span>
        <h2>Inline button · 3-dot pulse</h2>
      </div>
    </div>
    <p class="pattern-desc">For action confirmations on buttons, cards, and inline elements. Three 4px dots pulse in sequence (1.2s loop). Replaces the icon, not the label. Works on any button variant — primary, ghost, magic.</p>

    <div class="stage short">
      <div class="inline-stage">

        <div class="inline-row">
          <span class="label">Default button</span>
          <button class="btn" disabled>
            <span class="dots"><i></i><i></i><i></i></span>
            Saving
          </button>
        </div>

        <div class="inline-row">
          <span class="label">Primary CTA</span>
          <button class="btn btn-primary" disabled>
            <span class="dots"><i></i><i></i><i></i></span>
            Publishing
          </button>
        </div>

        <div class="inline-row">
          <span class="label">Magic action</span>
          <button class="btn btn-magic" disabled>
            <span class="dots"><i></i><i></i><i></i></span>
            Generating
          </button>
        </div>

        <div class="inline-row">
          <span class="label">Card refresh</span>
          <div class="demo-card">
            <div class="demo-card-h">Match score</div>
            <div style="font-size: 13px; color: var(--ink-3);">Recomputing recommendations…</div>
            <div class="card-loading-bar"></div>
          </div>
        </div>

      </div>
    </div>
  </div>

  <!-- ========================================================== -->
  <!-- PATTERN 6: DETERMINATE PROGRESS -->
  <!-- ========================================================== -->
  <div class="pattern">
    <div class="pattern-h">
      <div class="pattern-h-l">
        <span class="pattern-h-mono">06</span>
        <h2>Determinate progress</h2>
      </div>
      <div class="pattern-actions">
        <button class="demo-btn" data-replay="det">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M3 12a9 9 0 0115-6.7L21 8M21 3v5h-5"/></svg>
          Replay
        </button>
      </div>
    </div>
    <p class="pattern-desc">For long operations with known progress — bulk imports, multi-step generations, file syncs. 4px ink-filled bar with a tabular percentage on the right and a status line below. The percentage updates every step, not continuously, so it doesn't read as fake progress.</p>

    <div class="stage medium" id="stage-det">
      <div class="det-stage">
        <div class="det-inner">
          <div class="det-head">
            <div class="det-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M17 8l-5-5-5 5M12 3v12"/></svg>
            </div>
            <div>
              <div class="det-title">Importing from Airtable</div>
              <div class="det-sub">Cohort 8 Applications · 142 records</div>
            </div>
            <span class="det-percent" id="det-percent">0%</span>
          </div>
          <div class="det-bar">
            <div class="det-bar-fill magic" id="det-fill"></div>
          </div>
          <div class="det-status">
            <span class="live-dot"></span>
            <span id="det-status">Connecting to Airtable workspace…</span>
          </div>
          <div class="det-meta">
            <span><b id="det-records">0</b> of 142 records</span>
            <span style="color: var(--ink-4);">·</span>
            <span><b id="det-time">~25s</b> remaining</span>
            <span style="margin-left: auto; color: var(--ink-3);">Started 14:32</span>
          </div>
        </div>
      </div>
    </div>
  </div>

  <!-- ========================================================== -->
  <!-- PATTERN 7: DOT-GRID AMBIENT -->
  <!-- ========================================================== -->
  <div class="pattern">
    <div class="pattern-h">
      <div class="pattern-h-l">
        <span class="pattern-h-mono">07</span>
        <h2>Dot-grid ambient</h2>
      </div>
    </div>
    <p class="pattern-desc">For the campaigns canvas, mentor matching backgrounds, or any "waiting for input" empty state. A subtle dot-grid background (the same one from the campaigns flow canvas) breathes between 25% and 45% opacity, with the brand mark gently floating ±4px on a 3s cycle. No status text — the ambient motion alone signals "alive."</p>

    <div class="stage medium">
      <div class="dotgrid-stage">
        <div class="dotgrid-bg"></div>
        <div class="dotgrid-content">
          <div class="dotgrid-mark">B</div>
          <div class="dotgrid-text">Choose where to start</div>
          <div class="dotgrid-sub">Drop a node onto the canvas, or pick from the panel.</div>
        </div>
      </div>
    </div>
  </div>

  <!-- ========================================================== -->
  <!-- PATTERN 8: STREAMING TEXT -->
  <!-- ========================================================== -->
  <div class="pattern">
    <div class="pattern-h">
      <div class="pattern-h-l">
        <span class="pattern-h-mono">08</span>
        <h2>Streaming text · cursor</h2>
      </div>
      <div class="pattern-actions">
        <button class="demo-btn" data-replay="stream">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M3 12a9 9 0 0115-6.7L21 8M21 3v5h-5"/></svg>
          Replay
        </button>
      </div>
    </div>
    <p class="pattern-desc">For AI answer streaming on the Ask page. Text reveals word-by-word with a magic-purple cursor blinking at the leading edge. Same pattern in the audit doc generator. Once a paragraph completes, the cursor jumps to the next paragraph; when the answer is done, the cursor disappears entirely.</p>

    <div class="stage medium" id="stage-stream">
      <div class="streaming-stage">
        <div class="streaming-card">
          <div class="streaming-h">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M12 3l1.5 4.5L18 9l-4.5 1.5L12 15l-1.5-4.5L6 9l4.5-1.5L12 3z"/></svg>
            AI is thinking
          </div>
          <p class="streaming-text" id="stream-text"><span id="stream-content"></span><span class="streaming-cursor"></span></p>
        </div>
      </div>
    </div>
  </div>

</div>

<script>
const $ = (id) => document.getElementById(id);
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

/* ===========================
   PATTERN 1: SPLASH — rotate status words
=========================== */
const splashWords = [
  'Loading workspace…',
  'Syncing founders…',
  'Loading mentors…',
  'Almost ready…'
];
let splashIdx = 0;
let splashTimer;

function startSplash() {
  splashIdx = 0;
  $('splash-word').textContent = splashWords[0];
  clearInterval(splashTimer);
  splashTimer = setInterval(() => {
    splashIdx = (splashIdx + 1) % splashWords.length;
    $('splash-word').style.opacity = '0';
    setTimeout(() => {
      $('splash-word').textContent = splashWords[splashIdx];
      $('splash-word').style.opacity = '1';
    }, 200);
  }, 1800);
}
startSplash();

/* ===========================
   PATTERN 2: TOP BAR PROGRESS — already auto-running via CSS
=========================== */
function replayTopbar() {
  const p = $('top-progress');
  p.classList.remove('indeterminate');
  p.style.width = '0';
  void p.offsetWidth;
  p.classList.add('indeterminate');
}

/* ===========================
   PATTERN 3: SKELETON — replay shimmer (re-trigger animation)
=========================== */
function replaySkel() {
  const stage = $('stage-skel');
  stage.style.opacity = '0';
  setTimeout(() => stage.style.opacity = '1', 200);
}

/* ===========================
   PATTERN 4: MAGIC PROCESSING — step progression
=========================== */
async function runMagicSteps() {
  const steps = $('magic-steps').querySelectorAll('.magic-step');
  // Reset to initial state
  steps.forEach(s => {
    s.classList.remove('done', 'active', 'pending');
  });
  steps[0].classList.add('done');
  steps[1].classList.add('done');
  steps[2].classList.add('active');
  steps[3].classList.add('pending');
  steps[4].classList.add('pending');

  await sleep(2400);
  steps[2].classList.remove('active');
  steps[2].classList.add('done');
  const time = steps[2].querySelector('.step-time');
  if (time) time.textContent = '8s';
  steps[3].classList.remove('pending');
  steps[3].classList.add('active');

  await sleep(2400);
  steps[3].classList.remove('active');
  steps[3].classList.add('done');
  const time2 = steps[3].querySelector('.step-time');
  if (time2) {
    time2.textContent = '6s';
    time2.style.opacity = '1';
  }
  steps[4].classList.remove('pending');
  steps[4].classList.add('active');

  await sleep(2200);
  steps[4].classList.remove('active');
  steps[4].classList.add('done');
  const time3 = steps[4].querySelector('.step-time');
  if (time3) {
    time3.textContent = '4s';
    time3.style.opacity = '1';
  }
}
runMagicSteps();
// Auto-loop every 14s
setInterval(runMagicSteps, 14000);

/* Add inline time spans dynamically since pending steps have none */
document.querySelectorAll('.magic-step.pending').forEach(s => {
  const t = document.createElement('span');
  t.className = 'step-time';
  t.style.opacity = '0';
  s.appendChild(t);
});

/* ===========================
   PATTERN 6: DETERMINATE — animated progress
=========================== */
const detSteps = [
  { pct: 0,   status: 'Connecting to Airtable workspace…',   records: 0,    time: '~25s' },
  { pct: 12,  status: 'Reading "Cohort 8 Applications"',     records: 18,   time: '~22s' },
  { pct: 35,  status: 'Validating records against schema',   records: 50,   time: '~16s' },
  { pct: 58,  status: 'Mapping Airtable columns → BFN fields', records: 82,  time: '~10s' },
  { pct: 80,  status: 'Creating draft founder profiles',     records: 114,  time: '~5s' },
  { pct: 96,  status: 'Running AI enrichment',               records: 136,  time: '~1s' },
  { pct: 100, status: 'Import complete · 142 of 142 records', records: 142, time: 'done' },
];
let detIdx = 0;
async function runDet() {
  for (let i = 0; i < detSteps.length; i++) {
    const s = detSteps[i];
    $('det-fill').style.width = s.pct + '%';
    $('det-percent').textContent = s.pct + '%';
    $('det-status').textContent = s.status;
    $('det-records').textContent = s.records;
    $('det-time').textContent = s.time;
    if (s.pct === 100) {
      $('det-fill').classList.remove('magic');
      $('det-fill').style.background = 'var(--ok)';
      document.querySelector('.det-status .live-dot').style.background = 'var(--ok)';
    } else {
      $('det-fill').classList.add('magic');
      $('det-fill').style.background = '';
      document.querySelector('.det-status .live-dot').style.background = '';
    }
    await sleep(i === 0 ? 800 : 1500);
  }
}
runDet();
setInterval(runDet, 16000);

/* ===========================
   PATTERN 8: STREAMING TEXT
=========================== */
const streamParagraph = "Six founders in active cohorts are currently stalling on their first program goal. Of those, four have declared specific blockers in their last update — the dominant theme is buyer procurement timelines stretching beyond expected.";

let streamIdx = 0;
let streamTimer;
async function runStream() {
  clearInterval(streamTimer);
  $('stream-content').textContent = '';
  streamIdx = 0;
  const words = streamParagraph.split(' ');

  for (let i = 0; i < words.length; i++) {
    $('stream-content').textContent += (i === 0 ? '' : ' ') + words[i];
    await sleep(80 + Math.random() * 80);
  }
}
runStream();
setInterval(runStream, 12000);

/* ===========================
   REPLAY BUTTONS
=========================== */
document.querySelectorAll('[data-replay]').forEach(b => {
  b.addEventListener('click', () => {
    const which = b.dataset.replay;
    if (which === 'splash') startSplash();
    if (which === 'topbar') replayTopbar();
    if (which === 'skel')   replaySkel();
    if (which === 'magic')  runMagicSteps();
    if (which === 'det')    runDet();
    if (which === 'stream') runStream();
  });
});

/* ===========================
   TOC: scroll to pattern
=========================== */
document.querySelectorAll('.toc-item').forEach((item, i) => {
  item.addEventListener('click', () => {
    const patterns = document.querySelectorAll('.pattern');
    if (patterns[i]) patterns[i].scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
});
</script>

</body>
</html>
```
