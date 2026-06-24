# BFN Portal AI Panel HTML Reference

This file preserves the user-provided HTML reference for the BFN AI panel attached to the founder portal.

Implementation note: use this as the visual, layout, and interaction reference for the portal-side BFN AI surface while keeping live product behavior grounded in real founder packet context, actual BFN scope selection, truthful reasoning states, and verifiable citations.

```html
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>BFN — Ask AI panel</title>
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;450;500;550&display=swap" rel="stylesheet" />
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
    font-size: 14px;
    line-height: 1.5;
    letter-spacing: -0.005em;
    min-height: 100vh;
    display: flex; justify-content: center;
  }
  button, input, textarea { font-family: inherit; }
  input:focus, textarea:focus { outline: none; }

  @keyframes dot-breathe {
    0%, 100% { box-shadow: 0 0 0 0 rgba(31,122,77,0.45); }
    50%      { box-shadow: 0 0 0 4px rgba(31,122,77,0); }
  }
  @keyframes magic-pulse {
    0%, 100% { box-shadow: 0 0 0 0 rgba(91,63,204,0.5); }
    50%      { box-shadow: 0 0 0 5px rgba(91,63,204,0); }
  }
  @keyframes orb-spin { to { transform: rotate(360deg); } }
  @keyframes orb-halo {
    0%, 100% { transform: scale(1); opacity: 0.6; }
    50% { transform: scale(1.4); opacity: 0; }
  }
  @keyframes block-fade-up {
    from { opacity: 0; transform: translateY(6px); }
    to   { opacity: 1; transform: translateY(0); }
  }
  @keyframes cursor-blink { 50% { opacity: 0; } }

  /* Mobile panel */
  .panel {
    width: 100%;
    max-width: 400px;
    background: var(--bg);
    min-height: 100vh;
    height: 100vh;
    display: flex; flex-direction: column;
    position: relative;
    overflow: hidden;
  }

  /* HEADER */
  .panel-head {
    padding: 14px 18px 12px;
    border-bottom: 0.5px solid var(--line);
    display: flex; align-items: flex-start; justify-content: space-between;
    gap: 12px;
    flex-shrink: 0;
    background: var(--bg);
    position: relative;
    z-index: 5;
  }
  .panel-head-l { min-width: 0; flex: 1; display: flex; align-items: flex-start; gap: 8px; }
  .panel-back {
    width: 28px; height: 28px;
    border-radius: 50%;
    background: transparent;
    border: 0.5px solid var(--line-2);
    color: var(--ink-3);
    display: grid; place-items: center;
    cursor: pointer;
    flex-shrink: 0;
    transition: opacity 0.18s, transform 0.2s, width 0.2s, margin 0.2s;
    margin-top: 4px;
  }
  .panel-back:hover { background: var(--surface-hover); color: var(--ink); border-color: var(--line-3); }
  .panel-back svg { width: 13px; height: 13px; stroke-width: 1.8; }
  .panel-back.hidden {
    opacity: 0;
    width: 0;
    margin-right: -8px;
    pointer-events: none;
    border-color: transparent;
  }

  .panel-eyebrow {
    font-size: 10.5px;
    color: var(--ink-3);
    letter-spacing: 0.04em;
    text-transform: uppercase;
    font-weight: 500;
    margin-bottom: 4px;
    display: inline-flex; align-items: center; gap: 6px;
  }
  .panel-eyebrow svg { width: 11px; height: 11px; stroke-width: 1.8; color: var(--magic); }
  .panel-title {
    font-size: 18px;
    font-weight: 500;
    letter-spacing: -0.014em;
    margin: 0;
    color: var(--ink);
    line-height: 1.25;
  }

  .panel-actions {
    display: flex; gap: 4px;
    flex-shrink: 0;
  }
  .icon-btn {
    width: 28px; height: 28px;
    border-radius: 50%;
    background: transparent;
    border: 0.5px solid var(--line-2);
    color: var(--ink-3);
    display: grid; place-items: center;
    cursor: pointer;
    transition: background 0.12s, color 0.12s, border-color 0.12s;
  }
  .icon-btn:hover { background: var(--surface-hover); color: var(--ink); border-color: var(--line-3); }
  .icon-btn svg { width: 13px; height: 13px; stroke-width: 1.8; }

  /* GROUNDING STRIP */
  .grounding {
    padding: 10px 18px;
    background: var(--surface-alt);
    border-bottom: 0.5px solid var(--line);
    display: flex; align-items: center; gap: 8px;
    font-size: 12px;
    color: var(--ink-2);
    flex-shrink: 0;
  }
  .grounding-icon {
    width: 14px; height: 14px;
    color: var(--ok);
    flex-shrink: 0;
    display: grid; place-items: center;
  }
  .grounding-icon svg { width: 14px; height: 14px; stroke-width: 1.8; }
  .grounding b { color: var(--ink); font-weight: 500; }
  .grounding .meta {
    margin-left: auto;
    display: inline-flex; align-items: center; gap: 5px;
    font-size: 11px;
    color: var(--ok);
    font-weight: 500;
  }
  .grounding .live-dot {
    width: 5px; height: 5px;
    border-radius: 50%;
    background: var(--ok);
    animation: dot-breathe 2.6s ease-in-out infinite;
  }
  .grounding .meta.thinking { color: var(--magic); }
  .grounding .meta.thinking .live-dot {
    background: var(--magic);
    animation: magic-pulse 1.4s ease-in-out infinite;
  }

  /* BODY */
  .body {
    flex: 1;
    overflow-y: auto;
    padding: 18px 18px 12px;
    -webkit-overflow-scrolling: touch;
  }

  /* ============ SUGGESTIONS VIEW ============ */
  .suggestions-view { display: block; }
  .suggestions-view.hidden { display: none; }

  .sec-h {
    font-size: 11px;
    color: var(--ink-3);
    font-weight: 500;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    margin: 0 0 10px;
  }

  .actions {
    background: var(--surface);
    border: 0.5px solid var(--line);
    border-radius: var(--radius-md);
    overflow: hidden;
    margin-bottom: 22px;
  }
  .action {
    display: grid;
    grid-template-columns: 32px 1fr 14px;
    gap: 12px;
    padding: 14px;
    border-bottom: 0.5px solid var(--line);
    align-items: flex-start;
    cursor: pointer;
    background: transparent;
    border-left: none; border-right: none; border-top: none;
    width: 100%;
    text-align: left;
    color: inherit;
    transition: background 0.12s;
    min-height: 44px;
  }
  .action:last-child { border-bottom: none; }
  .action:hover { background: var(--surface-alt); }
  .action:hover .action-arrow { color: var(--ink); transform: translateX(2px); }
  .action:active { background: var(--surface-hover); }

  .action-icon {
    width: 32px; height: 32px;
    border-radius: 8px;
    background: var(--surface-alt);
    color: var(--ink-2);
    display: grid; place-items: center;
    flex-shrink: 0;
    margin-top: -1px;
    transition: background 0.12s, color 0.12s;
  }
  .action:hover .action-icon { background: var(--magic-soft); color: var(--magic); }
  .action-icon svg { width: 14px; height: 14px; stroke-width: 1.6; }

  .action-text { min-width: 0; }
  .action-name {
    font-size: 14px;
    font-weight: 500;
    color: var(--ink);
    margin: 0 0 3px;
    line-height: 1.35;
  }
  .action-desc {
    font-size: 12.5px;
    color: var(--ink-3);
    line-height: 1.5;
    margin: 0;
  }
  .action-arrow {
    color: var(--ink-4);
    align-self: center;
    transition: color 0.12s, transform 0.15s;
  }
  .action-arrow svg { width: 14px; height: 14px; stroke-width: 1.8; }

  /* Recent prompts */
  .recents {
    margin-top: 0;
  }
  .recent-row {
    display: grid;
    grid-template-columns: 14px 1fr 14px;
    gap: 10px;
    padding: 9px 4px;
    align-items: center;
    cursor: pointer;
    background: transparent; border: none;
    width: 100%;
    text-align: left;
    border-bottom: 0.5px solid var(--line);
    color: var(--ink-2);
    font-size: 12.5px;
  }
  .recent-row:last-child { border-bottom: none; }
  .recent-row:hover { background: var(--surface-alt); }
  .recent-icon { color: var(--ink-3); display: grid; place-items: center; }
  .recent-icon svg { width: 12px; height: 12px; stroke-width: 1.6; }
  .recent-text {
    min-width: 0;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .recent-arrow { color: var(--ink-4); }
  .recent-arrow svg { width: 11px; height: 11px; stroke-width: 1.8; }

  /* ============ ANSWER VIEW ============ */
  .answer-view { display: none; }
  .answer-view.show { display: block; }

  /* User question echo */
  .user-q {
    margin: 0 0 16px;
    padding: 0 0 16px;
    border-bottom: 0.5px solid var(--line);
    animation: block-fade-up 0.3s cubic-bezier(0.2, 0.8, 0.2, 1) backwards;
  }
  .user-q-eyebrow {
    font-size: 10.5px;
    color: var(--ink-3);
    letter-spacing: 0.04em;
    text-transform: uppercase;
    font-weight: 500;
    margin-bottom: 5px;
  }
  .user-q-text {
    font-size: 16px;
    font-weight: 500;
    color: var(--ink);
    margin: 0;
    line-height: 1.4;
    letter-spacing: -0.008em;
  }

  /* Reasoning trace */
  .reasoning {
    background: var(--magic-soft);
    border: 0.5px solid rgba(91, 63, 204, 0.15);
    border-radius: var(--radius-md);
    padding: 10px 12px;
    margin-bottom: 18px;
    animation: block-fade-up 0.3s cubic-bezier(0.2, 0.8, 0.2, 1) backwards;
  }
  .reasoning-h {
    font-size: 11px;
    color: var(--magic);
    font-weight: 500;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    margin-bottom: 8px;
    display: flex; align-items: center; gap: 6px;
  }
  .reasoning-h svg {
    width: 11px; height: 11px;
    animation: orb-spin 4s linear infinite;
  }
  .reasoning-step {
    display: flex; align-items: center; gap: 8px;
    font-size: 12px;
    color: var(--ink-2);
    padding: 3px 0;
    transition: color 0.2s;
  }
  .reasoning-step.pending { opacity: 0.45; }
  .reasoning-step.active { color: var(--ink); font-weight: 500; }
  .reasoning-step.done { color: var(--ink-2); }
  .step-dot {
    width: 7px; height: 7px;
    border-radius: 50%;
    background: var(--surface);
    border: 0.5px solid var(--line-3);
    flex-shrink: 0;
  }
  .reasoning-step.done .step-dot { background: var(--ok); border-color: var(--ok); }
  .reasoning-step.active .step-dot {
    background: var(--magic);
    border-color: var(--magic);
    animation: magic-pulse 1.4s ease-in-out infinite;
  }
  .step-time {
    margin-left: auto;
    font-size: 10.5px;
    color: var(--ink-4);
    font-variant-numeric: tabular-nums;
  }

  .reasoning.collapsed .reasoning-steps { display: none; }
  .reasoning.collapsed .reasoning-h::after {
    content: '';
    margin-left: auto;
    color: var(--magic);
    font-size: 11px;
  }
  .reasoning-toggle {
    background: transparent; border: none;
    margin-left: auto;
    color: var(--magic);
    font-size: 10.5px;
    font-weight: 500;
    cursor: pointer;
    padding: 0;
    text-transform: uppercase;
    letter-spacing: 0.04em;
  }
  .reasoning-toggle:hover { text-decoration: underline; }

  /* Streaming answer */
  .answer-block {
    margin-bottom: 16px;
  }
  .answer-text {
    font-size: 14.5px;
    line-height: 1.65;
    color: var(--ink);
    margin: 0 0 12px;
  }
  .answer-text:last-child { margin-bottom: 0; }
  .answer-cursor {
    display: inline-block;
    width: 2px;
    height: 0.95em;
    background: var(--magic);
    margin-left: 2px;
    vertical-align: -2px;
    animation: cursor-blink 1s step-end infinite;
  }
  .answer-cursor.hidden { display: none; }

  /* Citations (tappable) */
  .cite {
    display: inline-flex; align-items: center;
    height: 18px; min-width: 18px;
    padding: 0 5px;
    background: var(--magic-soft);
    color: var(--magic);
    border-radius: 4px;
    font-size: 10.5px;
    font-weight: 500;
    font-variant-numeric: tabular-nums;
    margin: 0 1px;
    cursor: pointer;
    border: 0.5px solid rgba(91, 63, 204, 0.15);
    vertical-align: 1px;
    line-height: 1;
    transition: background 0.12s, color 0.12s;
  }
  .cite:hover {
    background: var(--magic);
    color: #fff;
    border-color: var(--magic);
  }
  .cite.expanded {
    background: var(--magic);
    color: #fff;
    border-color: var(--magic);
  }

  /* Citation expansion (inline source preview) */
  .cite-source {
    margin: 8px 0;
    background: var(--surface);
    border: 0.5px solid var(--line);
    border-left: 2px solid var(--magic);
    border-radius: 0 var(--radius) var(--radius) 0;
    padding: 10px 12px;
    font-size: 12.5px;
    color: var(--ink-2);
    line-height: 1.5;
    animation: block-fade-up 0.18s ease;
    display: none;
  }
  .cite-source.show { display: block; }
  .cite-source-head {
    font-size: 10.5px;
    color: var(--ink-3);
    letter-spacing: 0.03em;
    text-transform: uppercase;
    font-weight: 500;
    margin-bottom: 4px;
    display: flex; align-items: center; gap: 6px;
  }
  .cite-source-head svg { width: 10px; height: 10px; stroke-width: 1.6; }
  .cite-source-quote {
    font-style: italic;
    color: var(--ink);
  }
  .cite-source-meta {
    font-size: 11px;
    color: var(--ink-3);
    margin-top: 6px;
  }

  /* Action chips after answer */
  .answer-actions {
    display: flex; flex-wrap: wrap; gap: 6px;
    margin-top: 14px;
    padding-top: 14px;
    border-top: 0.5px solid var(--line);
    animation: block-fade-up 0.3s cubic-bezier(0.2, 0.8, 0.2, 1) 0.1s backwards;
  }
  .answer-actions.hidden { display: none; }
  .a-chip {
    height: 26px;
    padding: 0 10px;
    background: var(--surface);
    border: 0.5px solid var(--line-2);
    border-radius: 999px;
    font-size: 11.5px;
    color: var(--ink-2);
    font-weight: 450;
    cursor: pointer;
    display: inline-flex; align-items: center; gap: 5px;
    transition: background 0.12s, border-color 0.12s, color 0.12s;
  }
  .a-chip:hover {
    background: var(--surface-hover);
    border-color: var(--line-3);
    color: var(--ink);
  }
  .a-chip svg { width: 10px; height: 10px; stroke-width: 1.8; }
  .a-chip.applied {
    background: var(--ok-soft);
    color: var(--ok);
    border-color: rgba(31, 122, 77, 0.25);
  }

  /* Suggested follow-ups */
  .followups {
    margin-top: 18px;
  }
  .followups-h {
    font-size: 10.5px;
    color: var(--ink-3);
    font-weight: 500;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    margin-bottom: 8px;
  }
  .fu-row {
    display: grid;
    grid-template-columns: 14px 1fr 14px;
    gap: 8px;
    padding: 9px 12px;
    border-radius: 999px;
    background: var(--surface);
    border: 0.5px solid var(--line-2);
    margin-bottom: 6px;
    cursor: pointer;
    align-items: center;
    text-align: left;
    width: 100%;
    color: var(--ink-2);
    font-size: 12.5px;
    transition: background 0.12s, border-color 0.12s, color 0.12s;
  }
  .fu-row:hover {
    background: var(--surface-hover);
    border-color: var(--line-3);
    color: var(--ink);
  }
  .fu-row .fu-icon { color: var(--magic); display: grid; place-items: center; }
  .fu-row .fu-icon svg { width: 11px; height: 11px; stroke-width: 1.8; }
  .fu-row .fu-arrow { color: var(--ink-4); }
  .fu-row .fu-arrow svg { width: 11px; height: 11px; stroke-width: 1.8; }

  /* COMPOSER */
  .composer {
    border-top: 0.5px solid var(--line);
    background: var(--bg);
    padding: 12px 18px 16px;
    flex-shrink: 0;
    position: relative;
  }
  .scope-row {
    display: flex; align-items: center; gap: 8px;
    margin-bottom: 10px;
    position: relative;
  }
  .scope-chip {
    display: inline-flex; align-items: center; gap: 6px;
    height: 24px;
    padding: 0 10px;
    background: var(--surface);
    border: 0.5px solid var(--line-2);
    border-radius: 999px;
    font-size: 11.5px;
    color: var(--ink-2);
    font-weight: 450;
    cursor: pointer;
  }
  .scope-chip:hover { background: var(--surface-hover); border-color: var(--line-3); color: var(--ink); }
  .scope-chip.active { background: var(--ink); color: #fff; border-color: var(--ink); }
  .scope-chip.active svg { color: #fff; }
  .scope-chip svg { width: 10px; height: 10px; stroke-width: 1.8; color: var(--ink-3); }
  .scope-chip .caret { color: var(--ink-4); margin-left: -2px; }
  .scope-chip.active .caret { color: rgba(255,255,255,0.7); }

  /* Scope dropdown */
  .scope-pop {
    position: absolute;
    bottom: calc(100% + 4px);
    left: 0;
    background: var(--surface);
    border: 0.5px solid var(--line-2);
    border-radius: var(--radius-md);
    box-shadow: 0 8px 24px rgba(0,0,0,0.08), 0 2px 6px rgba(0,0,0,0.04);
    min-width: 240px;
    padding: 4px;
    z-index: 30;
    display: none;
    animation: block-fade-up 0.16s ease;
  }
  .scope-pop.show { display: block; }
  .scope-opt {
    display: grid;
    grid-template-columns: 16px 1fr 14px;
    gap: 9px;
    padding: 8px 10px;
    border-radius: var(--radius);
    background: transparent; border: none;
    cursor: pointer;
    width: 100%;
    text-align: left;
    align-items: center;
    color: inherit;
  }
  .scope-opt:hover { background: var(--surface-hover); }
  .scope-opt-icon { color: var(--ink-3); display: grid; place-items: center; }
  .scope-opt-icon svg { width: 12px; height: 12px; stroke-width: 1.6; }
  .scope-opt-name { font-size: 12.5px; color: var(--ink); font-weight: 500; }
  .scope-opt-sub { font-size: 11px; color: var(--ink-3); margin-top: 1px; }
  .scope-opt-check { color: var(--magic); opacity: 0; }
  .scope-opt.selected .scope-opt-check { opacity: 1; }
  .scope-opt-check svg { width: 12px; height: 12px; stroke-width: 2.2; }

  .input-wrap {
    display: flex; align-items: flex-end;
    gap: 6px;
    background: var(--surface);
    border: 0.5px solid var(--line-2);
    border-radius: 12px;
    padding: 6px 6px 6px 14px;
    box-shadow: 0 1px 2px rgba(27,27,24,0.02);
    transition: border-color 0.12s, box-shadow 0.12s;
  }
  .input-wrap:focus-within {
    border-color: var(--ink-3);
    box-shadow: 0 0 0 3px rgba(27,27,24,0.05);
  }
  .input-text {
    flex: 1;
    border: none;
    background: transparent;
    resize: none;
    font-size: 14px;
    line-height: 1.5;
    color: var(--ink);
    padding: 6px 0;
    min-height: 24px;
    max-height: 120px;
  }
  .input-text::placeholder { color: var(--ink-4); }
  .input-text:disabled { color: var(--ink-3); }

  .input-send {
    width: 32px; height: 32px;
    border-radius: 50%;
    background: var(--surface-alt);
    color: var(--ink-4);
    border: none;
    display: grid; place-items: center;
    cursor: not-allowed;
    flex-shrink: 0;
    transition: background 0.12s, color 0.12s, transform 0.12s;
  }
  .input-send.ready {
    background: var(--ink);
    color: #fff;
    cursor: pointer;
  }
  .input-send.ready:hover { background: #000; transform: translateY(-1px); }
  .input-send.magic {
    background: var(--magic);
    color: #fff;
    cursor: pointer;
  }
  .input-send.magic:hover { background: #4a31a8; transform: translateY(-1px); }
  .input-send.thinking {
    background: var(--magic-soft);
    color: var(--magic);
    cursor: not-allowed;
  }
  .input-send svg { width: 13px; height: 13px; stroke-width: 1.8; transform: rotate(-45deg) translateX(-1px); }
  .input-send.thinking svg {
    transform: none;
    animation: orb-spin 1.4s linear infinite;
  }

  .composer-foot {
    margin-top: 8px;
    font-size: 11px;
    color: var(--ink-4);
    display: flex; align-items: center; gap: 6px;
  }
  .composer-foot svg { width: 10px; height: 10px; stroke-width: 1.8; color: var(--magic); }
  .composer-foot kbd {
    font-size: 10px;
    background: var(--surface-alt);
    border: 0.5px solid var(--line);
    border-radius: 3px;
    padding: 1px 5px;
    color: var(--ink-3);
    margin: 0 2px;
  }

  /* Toast */
  .toast {
    position: fixed;
    bottom: 100px;
    left: 50%;
    transform: translateX(-50%) translateY(40px);
    background: var(--ink);
    color: #fff;
    padding: 9px 14px;
    border-radius: 8px;
    font-size: 12.5px;
    box-shadow: 0 8px 24px rgba(0,0,0,0.18);
    opacity: 0;
    transition: opacity 0.2s, transform 0.2s;
    z-index: 80;
    display: flex; align-items: center; gap: 8px;
    pointer-events: none;
  }
  .toast.show { opacity: 1; transform: translateX(-50%) translateY(0); }
  .toast svg { width: 12px; height: 12px; color: var(--ok); stroke-width: 2.4; }

  /* History panel (slide in from left) */
  .history-pop {
    position: absolute;
    top: 56px;
    right: 18px;
    width: 280px;
    background: var(--surface);
    border: 0.5px solid var(--line-2);
    border-radius: var(--radius-md);
    box-shadow: 0 8px 24px rgba(0,0,0,0.08), 0 2px 6px rgba(0,0,0,0.04);
    z-index: 30;
    overflow: hidden;
    display: none;
    animation: block-fade-up 0.16s ease;
  }
  .history-pop.show { display: block; }
  .history-h {
    padding: 10px 14px 8px;
    font-size: 10.5px;
    color: var(--ink-3);
    font-weight: 500;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    border-bottom: 0.5px solid var(--line);
  }
  .history-row {
    display: grid;
    grid-template-columns: 1fr auto;
    gap: 10px;
    padding: 10px 14px;
    border-bottom: 0.5px solid var(--line);
    cursor: pointer;
    align-items: center;
  }
  .history-row:last-child { border-bottom: none; }
  .history-row:hover { background: var(--surface-alt); }
  .history-q {
    font-size: 12.5px;
    color: var(--ink);
    line-height: 1.35;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .history-time { font-size: 11px; color: var(--ink-3); }

  /* Scrim for popups */
  .pop-scrim {
    position: fixed; inset: 0;
    background: transparent;
    z-index: 25;
    display: none;
  }
  .pop-scrim.show { display: block; }
</style>
</head>
<body>

<div class="panel">

  <!-- HEADER -->
  <div class="panel-head">
    <div class="panel-head-l">
      <button class="panel-back hidden" id="back-btn" aria-label="Back">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M15 18l-6-6 6-6"/></svg>
      </button>
      <div>
        <div class="panel-eyebrow">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M12 3l1.5 4.5L18 9l-4.5 1.5L12 15l-1.5-4.5L6 9l4.5-1.5L12 3z"/></svg>
          Founder assistant
        </div>
        <h1 class="panel-title" id="panel-title">Ask BFN AI</h1>
      </div>
    </div>
    <div class="panel-actions">
      <button class="icon-btn" id="history-btn" aria-label="History">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>
      </button>
      <button class="icon-btn" aria-label="Close">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M18 6L6 18M6 6l12 12"/></svg>
      </button>
    </div>

    <!-- History popover -->
    <div class="history-pop" id="history-pop">
      <div class="history-h">Recent</div>
      <button class="history-row" data-history="What are Jalen's biggest narrative gaps?">
        <span class="history-q">What are Jalen's biggest narrative gaps?</span>
        <span class="history-time">12m</span>
      </button>
      <button class="history-row" data-history="Which mentor should we match Jalen with?">
        <span class="history-q">Which mentor should we match Jalen with?</span>
        <span class="history-time">2d</span>
      </button>
      <button class="history-row" data-history="Compare Jalen's traction to Cohort 7 average">
        <span class="history-q">Compare Jalen's traction to Cohort 7 average</span>
        <span class="history-time">1w</span>
      </button>
    </div>
  </div>

  <!-- GROUNDING STRIP -->
  <div class="grounding">
    <span class="grounding-icon">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
        <path d="M9 12l2 2 4-4"/>
        <circle cx="12" cy="12" r="9"/>
      </svg>
    </span>
    Grounded in <b id="grounding-name">Jalen's founder packet</b>
    <span class="meta" id="grounding-status"><span class="live-dot"></span>Ready</span>
  </div>

  <!-- BODY -->
  <div class="body" id="body">

    <!-- =========== SUGGESTIONS VIEW =========== -->
    <div class="suggestions-view" id="suggestions">
      <div class="sec-h">Suggested actions</div>
      <div class="actions">

        <button class="action" data-action="profile-read">
          <span class="action-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
              <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
              <circle cx="12" cy="12" r="3"/>
            </svg>
          </span>
          <span class="action-text">
            <div class="action-name">Profile read</div>
            <p class="action-desc">Read the packet and explain the founder story, traction signal, and narrative gaps.</p>
          </span>
          <span class="action-arrow">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M9 18l6-6-6-6"/></svg>
          </span>
        </button>

        <button class="action" data-action="gap-scan">
          <span class="action-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
              <circle cx="11" cy="11" r="7"/>
              <path d="M21 21l-4.3-4.3"/>
            </svg>
          </span>
          <span class="action-text">
            <div class="action-name">Gap scan</div>
            <p class="action-desc">Spot the missing proof, unclear claims, and places where the profile still feels thin.</p>
          </span>
          <span class="action-arrow">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M9 18l6-6-6-6"/></svg>
          </span>
        </button>

        <button class="action" data-action="warm-intro">
          <span class="action-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
              <path d="M14 9l4 4-4 4M6 13h12"/>
              <circle cx="6" cy="13" r="3"/>
            </svg>
          </span>
          <span class="action-text">
            <div class="action-name">Warm intro</div>
            <p class="action-desc">Recommend the strongest next connection and explain why the fit makes sense now.</p>
          </span>
          <span class="action-arrow">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M9 18l6-6-6-6"/></svg>
          </span>
        </button>

      </div>

      <div class="recents">
        <div class="sec-h">Recent</div>
        <button class="recent-row" data-history="What are Jalen's biggest narrative gaps?">
          <span class="recent-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg></span>
          <span class="recent-text">What are Jalen's biggest narrative gaps?</span>
          <span class="recent-arrow"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M9 18l6-6-6-6"/></svg></span>
        </button>
        <button class="recent-row" data-history="Which mentor should we match Jalen with?">
          <span class="recent-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg></span>
          <span class="recent-text">Which mentor should we match Jalen with?</span>
          <span class="recent-arrow"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M9 18l6-6-6-6"/></svg></span>
        </button>
      </div>
    </div>

    <!-- =========== ANSWER VIEW =========== -->
    <div class="answer-view" id="answer-view">
      <!-- Populated dynamically -->
    </div>

  </div>

  <!-- COMPOSER -->
  <div class="composer">

    <div class="scope-row">
      <button class="scope-chip" id="scope-btn">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
          <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/>
          <path d="M14 2v6h6"/>
        </svg>
        <span id="scope-label">Founder packet only</span>
        <span class="caret">⌄</span>
      </button>

      <div class="scope-pop" id="scope-pop">
        <button class="scope-opt selected" data-scope="packet" data-scope-label="Founder packet only" data-grounding="Jalen's founder packet">
          <span class="scope-opt-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><path d="M14 2v6h6"/></svg>
          </span>
          <span>
            <div class="scope-opt-name">Founder packet only</div>
            <div class="scope-opt-sub">Profile, deck, updates from Jalen</div>
          </span>
          <span class="scope-opt-check">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M5 12l5 5L20 7"/></svg>
          </span>
        </button>
        <button class="scope-opt" data-scope="cohort" data-scope-label="Cohort 7" data-grounding="Cohort 7 (28 founders)">
          <span class="scope-opt-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/></svg>
          </span>
          <span>
            <div class="scope-opt-name">Cohort 7</div>
            <div class="scope-opt-sub">All 28 founders + program data</div>
          </span>
          <span class="scope-opt-check">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M5 12l5 5L20 7"/></svg>
          </span>
        </button>
        <button class="scope-opt" data-scope="all" data-scope-label="All BFN data" data-grounding="All BFN founders &amp; programs">
          <span class="scope-opt-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15.3 15.3 0 014 10 15.3 15.3 0 01-4 10 15.3 15.3 0 01-4-10 15.3 15.3 0 014-10z"/></svg>
          </span>
          <span>
            <div class="scope-opt-name">All BFN data</div>
            <div class="scope-opt-sub">Across all cohorts and programs</div>
          </span>
          <span class="scope-opt-check">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M5 12l5 5L20 7"/></svg>
          </span>
        </button>
      </div>
    </div>

    <div class="input-wrap">
      <textarea class="input-text" id="input" placeholder="Ask about Jalen's story, gaps, fit, or next intro…" rows="1"></textarea>
      <button class="input-send" id="send-btn" aria-label="Send" disabled>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M22 2L11 13M22 2l-7 20-4-9-9-4z"/>
        </svg>
      </button>
    </div>

    <div class="composer-foot">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M12 3l1.5 4.5L18 9l-4.5 1.5L12 15l-1.5-4.5L6 9l4.5-1.5L12 3z"/></svg>
      <span id="foot-hint">Replies cite the packet · <kbd>↵</kbd> to send</span>
    </div>

  </div>

</div>

<!-- Scrim for popups -->
<div class="pop-scrim" id="pop-scrim"></div>

<!-- Toast -->
<div class="toast" id="toast">
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M5 12l5 5L20 7"/></svg>
  <span id="toast-text"></span>
</div>

<script>
const $ = (id) => document.getElementById(id);
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

let isThinking = false;
let currentScope = 'packet';

/* ============ SCRIPTED ANSWERS ============ */
const ANSWERS = {
  'profile-read': {
    question: "Read the packet and explain the founder story, traction signal, and narrative gaps.",
    steps: [
      { name: 'Loading founder packet', t: '2s' },
      { name: 'Cross-checking deck against profile', t: '4s' },
      { name: 'Synthesizing narrative', t: '6s' },
    ],
    paragraphs: [
      {
        text: "Jalen's story is strongest where it's most concrete. The packet establishes a clear arc: shipping ops at <CITE id='1'>Wayfair</CITE>, then a wedge into compliance software for mid-market logistics teams. Two paid pilots confirm the wedge — <CITE id='2'>$28k MRR</CITE> across them — and the deck frames this as the next stop on a longer industrial-software thesis.",
        citations: {
          '1': { source: 'Pitch deck Q1 2026', page: 'Slide 4', quote: 'Led ops at Wayfair for 4 years (2019–2023), scaling fulfillment from 2 to 14 distribution centers.' },
          '2': { source: 'Pilot results sheet', page: 'Row 12', quote: 'Q1 2026 pilot revenue: $18k (Hatch) + $10k (ARC) = $28k MRR confirmed.' }
        }
      },
      {
        text: "The traction signal is real but narrow. Both pilots are in cement and steel — useful for proof but the deck claims a broader 'industrial' market without showing how Jalen plans to cross into other verticals. <CITE id='3'>The 18-month runway</CITE> is reasonable for the seed round but assumes pilot-to-paid conversion at a rate not yet demonstrated.",
        citations: {
          '3': { source: 'Founder update', page: 'Apr 22', quote: 'Pre-seed of $750k closed Aug 2025, ~18 months runway at current burn.' }
        }
      },
      {
        text: "The biggest narrative gap is the team story. Jalen is solo on the deck despite Sade being CTO. The packet doesn't yet show how the founding partnership formed or what it makes possible — readers familiar with Sade from Stripe will notice the absence."
      }
    ],
    followups: [
      "What questions would investors ask Jalen first?",
      "How does this compare to Cohort 7 averages?",
      "Draft a one-pager from the packet"
    ]
  },
  'gap-scan': {
    question: "Spot the missing proof, unclear claims, and places where the profile still feels thin.",
    steps: [
      { name: 'Scanning packet for claims', t: '2s' },
      { name: 'Checking each against evidence', t: '5s' },
      { name: 'Ranking gaps by severity', t: '3s' },
    ],
    paragraphs: [
      {
        text: "Three gaps stand out — all in places where the deck makes a claim the packet doesn't yet substantiate.",
      },
      {
        text: "<b>Market sizing.</b> The deck cites <CITE id='1'>'$8B industrial compliance market'</CITE> but the source isn't in the packet. Without a Gartner or Forrester citation, this reads as estimated, not researched.",
        citations: {
          '1': { source: 'Pitch deck Q1 2026', page: 'Slide 7', quote: 'TAM: $8B industrial compliance market in North America.' }
        }
      },
      {
        text: "<b>Pilot-to-paid conversion.</b> <CITE id='2'>One pilot signed paid</CITE>, the second is in procurement review. The deck describes this as 'high conversion' which is true at n=1 but isn't yet a track record.",
        citations: {
          '2': { source: 'Pilot results sheet', page: 'Row 8', quote: 'Hatch converted to annual contract Apr 22; ARC pending procurement.' }
        }
      },
      {
        text: "<b>Team narrative.</b> Sade is named on the profile as CTO but absent from the deck. Either the deck needs a team slide or the profile should reflect Jalen as solo founder — the inconsistency reads as unresolved."
      }
    ],
    followups: [
      "Suggest sources for the market sizing claim",
      "How should Jalen position the team story?",
      "Generate a list of follow-up questions"
    ]
  },
  'warm-intro': {
    question: "Recommend the strongest next connection and explain why the fit makes sense now.",
    steps: [
      { name: 'Reading Jalen\\'s open lanes', t: '2s' },
      { name: 'Searching mentor pool', t: '4s' },
      { name: 'Ranking by fit', t: '5s' },
    ],
    paragraphs: [
      {
        text: "The strongest next intro is <CITE id='1'>Renee Adeyemi</CITE> (VP Eng, ex-B2B SaaS founder). Three reasons make this fit specifically right now:",
        citations: {
          '1': { source: 'Mentor pool', page: 'Active', quote: 'Renee Adeyemi · VP Engineering, ex-founder · 1/2 mentee slots open · accepting now.' }
        }
      },
      {
        text: "First, Renee built supplier-data pipelines at her last company — the exact technical work Sade is shipping next quarter. Second, she has open mentor capacity (1 of 2 slots) right now. Third, she's <CITE id='2'>already mentoring two industrial founders</CITE> in the pool, so she's tuned to the procurement-buyer dynamics Jalen will run into.",
        citations: {
          '2': { source: 'Mentor profile', page: 'Renee Adeyemi', quote: 'Currently mentoring 2 industrial-vertical founders in BFN.' }
        }
      },
      {
        text: "If Renee is unavailable, Jordan Taylor is the second-best fit — strong on the GTM side but with less direct technical-architecture experience."
      }
    ],
    followups: [
      "Draft an intro email to Renee",
      "Show me other strong-fit mentors",
      "What should Jalen prepare before the first meeting?"
    ]
  }
};

/* ============ HELPERS ============ */
function showToast(text) {
  $('toast-text').textContent = text;
  $('toast').classList.add('show');
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => $('toast').classList.remove('show'), 2200);
}

/* Replace <CITE id='N'> tags with clickable spans */
function processCitations(html, citations) {
  return html.replace(/<CITE id='(\\d+)'>(.*?)<\\/CITE>/g, (m, id, text) => {
    return `<span class="cite-wrap"><span class="cite" data-cite="${id}">${id}</span></span>`;
  }).replace(/<CITE id='(\\d+)'>([\\s\\S]*?)<\\/CITE>/g, (m, id, text) => text);
}

/* Re-process: keep cited text inline + add chip */
function citeText(html) {
  // Replace <CITE id='1'>some text</CITE> → "some text<chip>1</chip>"
  return html.replace(/<CITE id='(\\d+)'>([\\s\\S]*?)<\\/CITE>/g, (m, id, text) => {
    return `${text}<span class="cite" data-cite="${id}">${id}</span>`;
  });
}

/* Stream text word by word */
async function streamText(el, html, onProgress) {
  const words = html.split(/(\\s+|<[^>]+>)/).filter(Boolean);
  el.innerHTML = '';
  const cursor = document.createElement('span');
  cursor.className = 'answer-cursor';
  el.appendChild(cursor);
  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    cursor.insertAdjacentHTML('beforebegin', word);
    if (!word.startsWith('<') || word.includes('CITE')) {
      await sleep(28 + Math.random() * 50);
    }
    if (onProgress) onProgress(i / words.length);
  }
  cursor.classList.add('hidden');
}

/* ============ FLOW: RUN AN ACTION ============ */
async function runAction(actionKey) {
  if (isThinking) return;
  isThinking = true;

  const data = ANSWERS[actionKey];
  if (!data) return;

  // Switch to answer view
  $('suggestions').classList.add('hidden');
  $('answer-view').classList.add('show');
  $('back-btn').classList.remove('hidden');
  $('panel-title').textContent = 'Answer';
  $('grounding-status').classList.add('thinking');
  $('grounding-status').innerHTML = '<span class="live-dot"></span>Thinking…';
  $('send-btn').classList.remove('magic', 'ready');
  $('send-btn').classList.add('thinking');
  $('send-btn').disabled = true;
  $('input').disabled = true;
  $('input').value = '';

  const av = $('answer-view');
  av.innerHTML = '';

  // 1. User question echo
  const qBlock = document.createElement('div');
  qBlock.className = 'user-q';
  qBlock.innerHTML = `
    <div class="user-q-eyebrow">Your question</div>
    <p class="user-q-text">${data.question}</p>
  `;
  av.appendChild(qBlock);
  $('body').scrollTop = 0;

  // 2. Reasoning trace
  const reasoningBlock = document.createElement('div');
  reasoningBlock.className = 'reasoning';
  reasoningBlock.innerHTML = `
    <div class="reasoning-h">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M12 3l1.5 4.5L18 9l-4.5 1.5L12 15l-1.5-4.5L6 9l4.5-1.5L12 3z"/></svg>
      Reasoning
      <button class="reasoning-toggle" id="reasoning-toggle">Hide</button>
    </div>
    <div class="reasoning-steps" id="reasoning-steps">
      ${data.steps.map((s, i) => `
        <div class="reasoning-step pending" data-step="${i}">
          <span class="step-dot"></span>
          <span>${s.name}</span>
          <span class="step-time"></span>
        </div>
      `).join('')}
    </div>
  `;
  av.appendChild(reasoningBlock);

  // Wire reasoning toggle
  setTimeout(() => {
    const toggle = $('reasoning-toggle');
    if (toggle) {
      toggle.addEventListener('click', e => {
        e.stopPropagation();
        const r = reasoningBlock;
        r.classList.toggle('collapsed');
        toggle.textContent = r.classList.contains('collapsed') ? 'Show' : 'Hide';
      });
    }
  }, 0);

  // 3. Run steps sequentially
  const stepEls = reasoningBlock.querySelectorAll('.reasoning-step');
  for (let i = 0; i < stepEls.length; i++) {
    stepEls[i].classList.remove('pending');
    stepEls[i].classList.add('active');
    await sleep(900 + Math.random() * 600);
    stepEls[i].classList.remove('active');
    stepEls[i].classList.add('done');
    stepEls[i].querySelector('.step-time').textContent = data.steps[i].t;
  }

  // Auto-collapse reasoning after done
  await sleep(400);
  reasoningBlock.classList.add('collapsed');
  $('reasoning-toggle').textContent = 'Show';

  // 4. Stream paragraphs
  const ansBlock = document.createElement('div');
  ansBlock.className = 'answer-block';
  av.appendChild(ansBlock);

  for (let i = 0; i < data.paragraphs.length; i++) {
    const p = data.paragraphs[i];
    const pEl = document.createElement('p');
    pEl.className = 'answer-text';
    ansBlock.appendChild(pEl);

    await streamText(pEl, citeText(p.text), (progress) => {
      $('body').scrollTop = $('body').scrollHeight;
    });

    // After paragraph completes, render citation source containers (hidden)
    if (p.citations) {
      Object.entries(p.citations).forEach(([id, cite]) => {
        const sourceEl = document.createElement('div');
        sourceEl.className = 'cite-source';
        sourceEl.dataset.citeSource = id;
        sourceEl.dataset.parentP = i;
        sourceEl.innerHTML = `
          <div class="cite-source-head">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><path d="M14 2v6h6"/></svg>
            ${cite.source} · ${cite.page}
          </div>
          <div class="cite-source-quote">"${cite.quote}"</div>
        `;
        // Insert after the paragraph
        pEl.insertAdjacentElement('afterend', sourceEl);
      });
    }

    await sleep(120);
  }

  // 5. Action chips
  const actionChips = document.createElement('div');
  actionChips.className = 'answer-actions';
  actionChips.innerHTML = `
    <button class="a-chip" data-chip-action="copy">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/></svg>
      Copy
    </button>
    <button class="a-chip" data-chip-action="send-founder">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M22 2L11 13M22 2l-7 20-4-9-9-4z"/></svg>
      Send to founder
    </button>
    <button class="a-chip" data-chip-action="save-notes">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M19 21l-7-5-7 5V5a2 2 0 012-2h10a2 2 0 012 2z"/></svg>
      Save to notes
    </button>
    <button class="a-chip" data-chip-action="regenerate">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 12a9 9 0 0115-6.7L21 8M21 3v5h-5"/></svg>
      Regenerate
    </button>
  `;
  av.appendChild(actionChips);

  // 6. Follow-ups
  const fuBlock = document.createElement('div');
  fuBlock.className = 'followups';
  fuBlock.innerHTML = `
    <div class="followups-h">Suggested follow-ups</div>
    ${data.followups.map(f => `
      <button class="fu-row" data-followup="${f}">
        <span class="fu-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M12 3l1.5 4.5L18 9l-4.5 1.5L12 15l-1.5-4.5L6 9l4.5-1.5L12 3z"/></svg></span>
        <span>${f}</span>
        <span class="fu-arrow"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M9 18l6-6-6-6"/></svg></span>
      </button>
    `).join('')}
  `;
  av.appendChild(fuBlock);

  // Done thinking
  $('grounding-status').classList.remove('thinking');
  $('grounding-status').innerHTML = '<span class="live-dot"></span>Ready';
  $('send-btn').classList.remove('thinking');
  $('input').disabled = false;
  $('input').placeholder = 'Ask a follow-up…';
  $('send-btn').disabled = true;
  isThinking = false;

  // Re-wire interactivity
  wireCites();
  wireChips();
  wireFollowups();
  $('body').scrollTop = $('body').scrollHeight;
}

/* Run a custom question (using profile-read as default flow) */
async function runCustom(q) {
  // Use profile-read content but swap question
  const data = JSON.parse(JSON.stringify(ANSWERS['profile-read']));
  data.question = q;
  data.paragraphs[0] = {
    text: "Looking at " + (q.toLowerCase().includes('jalen') ? 'Jalen\\'s' : 'the') + " packet to answer this. The strongest signals come from the pilot results and the most recent founder update — both confirm <CITE id='1'>$28k MRR</CITE> from two industrial customers.",
    citations: {
      '1': { source: 'Pilot results sheet', page: 'Row 12', quote: 'Q1 2026 pilot revenue: $18k (Hatch) + $10k (ARC) = $28k MRR confirmed.' }
    }
  };
  data.paragraphs = data.paragraphs.slice(0, 2);
  data.followups = [
    "Show me the supporting evidence",
    "Compare this to Cohort 7 average",
    "What should Jalen prioritize next?"
  ];
  ANSWERS['custom'] = data;
  await runAction('custom');
}

/* ============ WIRE INTERACTIONS ============ */

/* Citation chips */
function wireCites() {
  document.querySelectorAll('.cite').forEach(c => {
    c.addEventListener('click', e => {
      e.stopPropagation();
      const id = c.dataset.cite;
      // Find the closest paragraph's source el
      const parentP = c.closest('.answer-text');
      const sourceEls = parentP ? parentP.parentElement.querySelectorAll(`.cite-source[data-cite-source="${id}"]`) : [];
      // Toggle the closest one
      let closest = null;
      sourceEls.forEach(el => {
        if (!closest && el.previousElementSibling === parentP) closest = el;
      });
      if (!closest && sourceEls.length > 0) {
        // Find nearest in DOM
        closest = Array.from(sourceEls).find(el => {
          let cur = parentP;
          while (cur) {
            if (cur === el) return true;
            cur = cur.nextElementSibling;
          }
          return false;
        });
      }
      if (closest) {
        const wasOpen = closest.classList.contains('show');
        // Close all citation sources first
        document.querySelectorAll('.cite-source').forEach(s => s.classList.remove('show'));
        document.querySelectorAll('.cite').forEach(c2 => c2.classList.remove('expanded'));
        if (!wasOpen) {
          closest.classList.add('show');
          c.classList.add('expanded');
        }
      }
    });
  });
}

/* Action chips */
function wireChips() {
  document.querySelectorAll('.a-chip').forEach(chip => {
    chip.addEventListener('click', () => {
      const action = chip.dataset.chipAction;
      if (action === 'copy') {
        showToast('Answer copied to clipboard');
      } else if (action === 'send-founder') {
        chip.classList.add('applied');
        chip.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M5 12l5 5L20 7"/></svg> Sent to Jalen`;
        showToast('Shared with Jalen via Discord');
      } else if (action === 'save-notes') {
        chip.classList.add('applied');
        chip.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M5 12l5 5L20 7"/></svg> Saved`;
        showToast('Saved to operator notes');
      } else if (action === 'regenerate') {
        showToast('Regenerating with same prompt…');
      }
    });
  });
}

/* Follow-up rows */
function wireFollowups() {
  document.querySelectorAll('.fu-row').forEach(fu => {
    fu.addEventListener('click', () => {
      const q = fu.dataset.followup;
      runCustom(q);
    });
  });
}

/* ============ ACTION TRIGGERS ============ */
document.querySelectorAll('.action').forEach(a => {
  a.addEventListener('click', () => runAction(a.dataset.action));
});

/* Recent prompts → run custom */
document.querySelectorAll('[data-history]').forEach(h => {
  h.addEventListener('click', () => {
    const q = h.dataset.history;
    closeAllPops();
    runCustom(q);
  });
});

/* Back button */
$('back-btn').addEventListener('click', () => {
  if (isThinking) return;
  $('answer-view').classList.remove('show');
  $('suggestions').classList.remove('hidden');
  $('back-btn').classList.add('hidden');
  $('panel-title').textContent = 'Ask BFN AI';
  $('input').value = '';
  $('input').placeholder = 'Ask about Jalen\\'s story, gaps, fit, or next intro…';
  updateSendButton();
  $('body').scrollTop = 0;
});

/* History button */
$('history-btn').addEventListener('click', e => {
  e.stopPropagation();
  closeAllPops();
  $('history-pop').classList.add('show');
  $('pop-scrim').classList.add('show');
});

/* Scope chip */
$('scope-btn').addEventListener('click', e => {
  e.stopPropagation();
  closeAllPops();
  $('scope-pop').classList.add('show');
  $('scope-btn').classList.add('active');
  $('pop-scrim').classList.add('show');
});

document.querySelectorAll('.scope-opt').forEach(opt => {
  opt.addEventListener('click', e => {
    e.stopPropagation();
    document.querySelectorAll('.scope-opt').forEach(x => x.classList.remove('selected'));
    opt.classList.add('selected');
    $('scope-label').textContent = opt.dataset.scopeLabel;
    $('grounding-name').textContent = opt.dataset.grounding;
    currentScope = opt.dataset.scope;
    closeAllPops();
    showToast('Scope changed to ' + opt.dataset.scopeLabel);
  });
});

/* Close popups */
function closeAllPops() {
  $('history-pop').classList.remove('show');
  $('scope-pop').classList.remove('show');
  $('scope-btn').classList.remove('active');
  $('pop-scrim').classList.remove('show');
}
$('pop-scrim').addEventListener('click', closeAllPops);
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeAllPops(); });

/* ============ INPUT + SEND ============ */
const ta = $('input');
const sendBtn = $('send-btn');

function updateSendButton() {
  if (isThinking) return;
  if (ta.value.trim().length > 0) {
    sendBtn.classList.add('magic');
    sendBtn.classList.remove('ready');
    sendBtn.disabled = false;
  } else {
    sendBtn.classList.remove('magic', 'ready');
    sendBtn.disabled = true;
  }
}

ta.addEventListener('input', () => {
  ta.style.height = 'auto';
  ta.style.height = Math.min(ta.scrollHeight, 120) + 'px';
  updateSendButton();
});

ta.addEventListener('keydown', e => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    if (sendBtn.disabled) return;
    sendBtn.click();
  }
});

sendBtn.addEventListener('click', () => {
  const q = ta.value.trim();
  if (!q) return;
  ta.style.height = 'auto';
  runCustom(q);
});

/* Initialize */
updateSendButton();
</script>

</body>
</html>
```
