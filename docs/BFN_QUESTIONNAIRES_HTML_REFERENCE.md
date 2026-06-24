# BFN Questionnaires HTML Reference

This file preserves the user-provided HTML reference for the BFN questionnaires workspace.

Implementation note: use this as the exact visual, layout, and interaction reference for the dedicated operator Questionnaires surface while wiring it into the real accelerator questionnaire, intake, response, Airtable, and automation runtime.

```html
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>BFN — Questionnaires</title>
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
    --warn-soft:     #FBF3DF;
    --magic:         #5B3FCC;
    --magic-soft:    #F0EDFB;
    --airtable:      #FCB400;
    --airtable-soft: #FEF3D2;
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
  .serif { font-family: 'Source Serif 4', Georgia, serif; }
  button { font-family: inherit; font-size: inherit; cursor: pointer; }
  a { text-decoration: none; color: inherit; }
  input, textarea, select { font-family: inherit; }
  input:focus, textarea:focus, select:focus { outline: none; }

  .app {
    display: grid;
    grid-template-columns: 240px minmax(0, 1fr);
    min-height: 100vh;
  }

  /* SIDEBAR */
  .side {
    border-right: 0.5px solid var(--line);
    background: var(--bg);
    padding: 14px 10px;
    display: flex; flex-direction: column;
    gap: 14px;
    position: sticky; top: 0;
    height: 100vh;
    overflow-y: auto;
  }
  .ws { display: flex; align-items: center; gap: 10px; padding: 6px 8px; border-radius: var(--radius); cursor: pointer; }
  .ws:hover { background: var(--surface-hover); }
  .ws-logo { width: 26px; height: 26px; border-radius: 6px; background: var(--ink); color: #fff; display: grid; place-items: center; font-weight: 550; font-size: 12px; }
  .ws-name { font-weight: 500; font-size: 13px; }
  .ws-sub { font-size: 11px; color: var(--ink-3); }
  .ws-caret { margin-left: auto; color: var(--ink-3); font-size: 11px; }

  .nav-section { display: flex; flex-direction: column; gap: 1px; }
  .nav-label { padding: 4px 10px; font-size: 11px; color: var(--ink-3); }
  .nav-item {
    display: flex; align-items: center; gap: 9px;
    padding: 5px 10px;
    border-radius: var(--radius);
    color: var(--ink-2);
    font-size: 13px; font-weight: 450;
    cursor: pointer;
    text-decoration: none;
    background: transparent;
    border: none;
    text-align: left;
    width: 100%;
    font-family: inherit;
  }
  .nav-item:hover { background: var(--surface-hover); }
  .nav-item.active {
    background: var(--surface); color: var(--ink); font-weight: 500;
    box-shadow: 0 0 0 0.5px var(--line-2), 0 1px 2px rgba(27,27,24,0.04);
  }
  .nav-icon { width: 14px; height: 14px; opacity: 0.85; flex-shrink: 0; }
  .nav-count { margin-left: auto; font-size: 11px; color: var(--ink-3); font-variant-numeric: tabular-nums; }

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
  main {
    display: flex; flex-direction: column;
    min-width: 0;
    background: var(--bg);
  }
  .top {
    display: flex; align-items: center; justify-content: space-between;
    padding: 12px 28px;
    border-bottom: 0.5px solid var(--line);
    background: var(--bg);
    position: sticky; top: 0; z-index: 10;
  }
  .top-l { display: flex; align-items: center; gap: 14px; min-width: 0; flex: 1; }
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
  .btn:disabled { opacity: 0.4; cursor: not-allowed; }
  .btn-ghost { background: transparent; border-color: transparent; box-shadow: none; }
  .btn-ghost:hover { background: var(--surface-hover); color: var(--ink); }
  .btn-primary { background: var(--ink); border-color: var(--ink); color: #fff; }
  .btn-primary:hover { background: #000; }
  .btn-magic { color: var(--magic); border-color: rgba(91,63,204,0.18); }
  .btn-magic:hover { background: var(--magic-soft); border-color: rgba(91,63,204,0.35); color: var(--magic); }
  .icon { width: 14px; height: 14px; stroke-width: 1.5; }

  /* Status pill */
  .status-pill {
    display: inline-flex; align-items: center; gap: 5px;
    padding: 2px 8px;
    border-radius: 999px;
    font-size: 11px; font-weight: 500;
    margin-left: 6px;
  }
  .status-pill.draft { background: var(--warn-soft); color: var(--warn); }
  .status-pill.draft .dot { width: 5px; height: 5px; border-radius: 50%; background: var(--warn); }
  .status-pill.live { background: var(--ok-soft); color: var(--ok); }
  .status-pill.live .dot { width: 5px; height: 5px; border-radius: 50%; background: var(--ok); animation: dot-breathe 2.6s ease-in-out infinite; }
  @keyframes dot-breathe {
    0%, 100% { box-shadow: 0 0 0 0 rgba(31,122,77,0.45); }
    50%      { box-shadow: 0 0 0 4px rgba(31,122,77,0); }
  }

  /* PAGE STAGES */
  .stage { display: none; }
  .stage.active { display: block; }

  /* ============ STAGE 1: INDEX ============ */
  .index-page {
    max-width: 1100px;
    margin: 0 auto;
    padding: 32px 28px 80px;
  }
  .page-h-row {
    display: flex; align-items: baseline; justify-content: space-between;
    margin-bottom: 4px;
  }
  .page-h {
    font-size: 22px;
    font-weight: 500;
    letter-spacing: -0.018em;
    margin: 0;
  }
  .page-sub {
    font-size: 13px; color: var(--ink-3);
    margin: 0 0 28px;
    max-width: 56ch; line-height: 1.55;
  }

  /* Filter row (like campaigns) */
  .filter-row {
    display: flex; align-items: center; justify-content: space-between;
    margin-bottom: 24px;
    gap: 12px;
  }
  .filter-tabs { display: flex; gap: 14px; align-items: center; }
  .ftab {
    background: transparent; border: none;
    padding: 4px 0;
    font-size: 13px; color: var(--ink-3);
    border-bottom: 1px solid transparent;
    margin-bottom: -1px;
    font-weight: 450;
    display: inline-flex; align-items: center; gap: 5px;
  }
  .ftab:hover { color: var(--ink); }
  .ftab.active { color: var(--ink); border-bottom-color: var(--ink); font-weight: 500; }
  .ftab .ct { font-size: 11px; color: var(--ink-4); font-variant-numeric: tabular-nums; }
  .ftab.active .ct { color: var(--ink-3); }

  /* CARD GRID — like campaigns */
  .grid {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 14px;
  }
  .card {
    background: var(--surface);
    border: 0.5px solid var(--line);
    border-radius: var(--radius-lg);
    padding: 22px 24px;
    cursor: pointer;
    transition: border-color 0.12s, transform 0.12s, box-shadow 0.12s;
    position: relative;
    display: flex; flex-direction: column;
    min-height: 180px;
  }
  .card:hover {
    border-color: var(--line-3);
    transform: translateY(-1px);
    box-shadow: 0 1px 2px rgba(27,27,24,0.04), 0 6px 18px rgba(27,27,24,0.05);
  }

  /* Featured card — Intake gets emphasis */
  .card.featured {
    grid-column: span 2;
    min-height: 180px;
    background: var(--surface);
    border-color: var(--line-2);
    padding: 24px 28px;
  }
  .card.featured::before {
    content: '';
    position: absolute;
    left: 0; top: 0; bottom: 0;
    width: 3px;
    background: var(--ink);
    border-radius: var(--radius-lg) 0 0 var(--radius-lg);
  }
  .card.featured .card-eyebrow { color: var(--ink-2); }
  .card.featured .card-name { font-size: 22px; }

  .card-eyebrow {
    display: inline-flex; align-items: center; gap: 5px;
    font-size: 11px;
    color: var(--ink-3);
    letter-spacing: 0.04em;
    text-transform: uppercase;
    font-weight: 500;
    margin-bottom: 8px;
  }
  .card-eyebrow svg { width: 11px; height: 11px; stroke-width: 1.6; }

  .card-h-row {
    display: flex; align-items: flex-start; justify-content: space-between;
    gap: 14px;
    margin-bottom: 4px;
  }
  .card-name {
    font-size: 18px;
    font-weight: 500;
    letter-spacing: -0.012em;
    margin: 0;
    color: var(--ink);
  }
  .card-arrow {
    width: 26px; height: 26px;
    border-radius: 50%;
    border: 0.5px solid var(--line-2);
    color: var(--ink-3);
    display: grid; place-items: center;
    flex-shrink: 0;
    transition: background 0.12s, color 0.12s, border-color 0.12s;
  }
  .card:hover .card-arrow {
    background: var(--ink);
    color: #fff;
    border-color: var(--ink);
  }
  .card-arrow svg { width: 11px; height: 11px; stroke-width: 1.8; }

  .card-desc {
    font-size: 13px;
    color: var(--ink-3);
    line-height: 1.55;
    margin: 0 0 auto;
    max-width: 60ch;
  }

  .card-foot {
    display: flex; align-items: center; gap: 12px;
    margin-top: 18px;
    padding-top: 14px;
    border-top: 0.5px solid var(--line);
    font-size: 12px;
    color: var(--ink-3);
    flex-wrap: wrap;
  }
  .card-foot .item { display: inline-flex; align-items: center; gap: 5px; }
  .card-foot .sep { color: var(--ink-4); }
  .card-foot b { color: var(--ink-2); font-weight: 500; }

  /* Integration badge (Airtable on intake card) */
  .integ-badge {
    display: inline-flex; align-items: center; gap: 5px;
    padding: 2px 8px;
    background: var(--airtable-soft);
    border: 0.5px solid rgba(252, 180, 0, 0.3);
    border-radius: 999px;
    font-size: 11px;
    color: #6E5300;
    font-weight: 500;
  }
  .integ-badge svg { width: 11px; height: 11px; }
  .integ-badge .dot {
    width: 5px; height: 5px; border-radius: 50%;
    background: var(--airtable);
    box-shadow: 0 0 0 0 rgba(252, 180, 0, 0.4);
    animation: dot-breathe-amber 2.6s ease-in-out infinite;
  }
  @keyframes dot-breathe-amber {
    0%, 100% { box-shadow: 0 0 0 0 rgba(252, 180, 0, 0.4); }
    50%      { box-shadow: 0 0 0 4px rgba(252, 180, 0, 0); }
  }

  /* Live activity line */
  .activity-line {
    margin-top: 12px;
    padding: 8px 12px;
    background: var(--surface-alt);
    border-radius: 6px;
    font-size: 12px;
    color: var(--ink-2);
    display: flex; align-items: center; gap: 8px;
  }
  .activity-line svg { width: 11px; height: 11px; color: var(--ink-3); }
  .activity-line .ts { margin-left: auto; color: var(--ink-3); font-size: 11px; }

  /* Empty/new card */
  .new-card {
    background: var(--bg);
    border: 0.5px dashed var(--line-3);
    border-radius: var(--radius-lg);
    padding: 22px 24px;
    cursor: pointer;
    display: flex; flex-direction: column; align-items: flex-start;
    justify-content: center;
    min-height: 180px;
    transition: border-color 0.12s, background 0.12s;
  }
  .new-card:hover {
    border-color: var(--ink-3);
    background: var(--surface);
    border-style: solid;
  }
  .new-card-icon {
    width: 32px; height: 32px;
    border-radius: 8px;
    background: var(--surface-alt);
    color: var(--ink-2);
    display: grid; place-items: center;
    margin-bottom: 12px;
  }
  .new-card-icon svg { width: 14px; height: 14px; stroke-width: 1.8; }
  .new-card-name { font-size: 14px; font-weight: 500; margin-bottom: 2px; }
  .new-card-sub { font-size: 12px; color: var(--ink-3); }

  /* ============ STAGE 2: INTAKE BUILDER ============ */
  .builder { display: grid; grid-template-columns: minmax(0, 1fr) 320px; min-height: calc(100vh - 53px); }
  .builder-main { overflow-y: auto; }
  .builder-tabs {
    position: sticky; top: 0;
    background: var(--bg);
    border-bottom: 0.5px solid var(--line);
    padding: 0 28px;
    display: flex; gap: 0;
    z-index: 9;
  }
  .btab {
    padding: 12px 14px;
    background: transparent; border: none;
    font-size: 13px; font-weight: 450;
    color: var(--ink-3);
    border-bottom: 1.5px solid transparent;
    margin-bottom: -0.5px;
    display: inline-flex; align-items: center; gap: 6px;
  }
  .btab:hover { color: var(--ink); }
  .btab.active {
    color: var(--ink); font-weight: 500;
    border-bottom-color: var(--ink);
  }
  .btab svg { width: 12px; height: 12px; stroke-width: 1.6; }
  .btab .ct {
    font-size: 11px;
    color: var(--ink-4);
    background: var(--surface-alt);
    padding: 1px 6px;
    border-radius: 8px;
    font-variant-numeric: tabular-nums;
    margin-left: 2px;
  }
  .btab.active .ct { color: var(--ink-2); background: var(--surface); }

  .builder-body { padding: 32px 28px 80px; }
  .builder-body.narrow {
    max-width: 720px;
    margin: 0 auto;
  }

  /* Intake hero */
  .intake-hero {
    margin-bottom: 32px;
  }
  .intake-eyebrow {
    display: inline-flex; align-items: center; gap: 6px;
    font-size: 11px;
    color: var(--ink-3);
    letter-spacing: 0.04em;
    text-transform: uppercase;
    font-weight: 500;
    margin-bottom: 10px;
  }
  .intake-eyebrow svg { width: 11px; height: 11px; }
  .intake-title {
    font-family: 'Source Serif 4', Georgia, serif;
    font-size: 28px;
    font-weight: 500;
    letter-spacing: -0.012em;
    line-height: 1.25;
    color: var(--ink);
    margin: 0 0 6px;
    border: none; background: transparent;
    width: 100%;
  }
  .intake-desc {
    font-size: 14px;
    color: var(--ink-2);
    line-height: 1.6;
    margin: 0 0 18px;
    border: none; background: transparent;
    width: 100%; resize: none;
    font-family: inherit;
  }
  .intake-meta {
    display: flex; align-items: center; gap: 12px;
    flex-wrap: wrap;
    font-size: 12.5px; color: var(--ink-3);
  }
  .intake-meta .item { display: inline-flex; align-items: center; gap: 5px; }
  .intake-meta .sep { color: var(--ink-4); }
  .intake-meta b { color: var(--ink-2); font-weight: 500; }

  /* Pipeline overview — unique to intake */
  .pipeline {
    display: grid;
    grid-template-columns: 1fr 1fr 1fr;
    gap: 0;
    background: var(--surface);
    border: 0.5px solid var(--line);
    border-radius: var(--radius-lg);
    overflow: hidden;
    margin-bottom: 32px;
  }
  .pipe-stage {
    padding: 16px 20px;
    border-right: 0.5px solid var(--line);
    position: relative;
  }
  .pipe-stage:last-child { border-right: none; }
  .pipe-stage-head {
    display: flex; align-items: center; gap: 8px;
    margin-bottom: 10px;
  }
  .pipe-stage-icon {
    width: 22px; height: 22px;
    border-radius: 6px;
    background: var(--surface-alt);
    color: var(--ink-2);
    display: grid; place-items: center;
    flex-shrink: 0;
  }
  .pipe-stage-icon svg { width: 12px; height: 12px; stroke-width: 1.6; }
  .pipe-stage-icon.airtable {
    background: var(--airtable-soft);
    color: #6E5300;
  }
  .pipe-stage-icon.bfn {
    background: var(--ink);
    color: #fff;
  }
  .pipe-stage-name { font-size: 12px; font-weight: 500; color: var(--ink-2); letter-spacing: 0.02em; }
  .pipe-stage-val {
    font-size: 22px; font-weight: 500;
    margin: 0 0 2px;
    font-variant-numeric: tabular-nums;
    letter-spacing: -0.01em;
  }
  .pipe-stage-sub {
    font-size: 11.5px;
    color: var(--ink-3);
    line-height: 1.4;
  }
  .pipe-arrow {
    position: absolute;
    right: -10px; top: 50%;
    transform: translateY(-50%);
    width: 20px; height: 20px;
    background: var(--bg);
    border: 0.5px solid var(--line);
    border-radius: 50%;
    display: grid; place-items: center;
    z-index: 2;
  }
  .pipe-arrow svg { width: 10px; height: 10px; color: var(--ink-3); stroke-width: 2; }

  /* Section headers */
  .sec-head {
    display: flex; align-items: baseline; justify-content: space-between;
    margin: 0 0 14px;
    padding-bottom: 10px;
    border-bottom: 0.5px solid var(--line);
  }
  .sec-head h2 {
    font-size: 14px; font-weight: 500; margin: 0;
  }
  .sec-head .meta {
    font-size: 12px; color: var(--ink-3);
  }
  .sec-action {
    background: transparent; border: none;
    padding: 2px 6px; border-radius: 4px;
    font-size: 12px; color: var(--ink-3);
  }
  .sec-action:hover { background: var(--surface-hover); color: var(--ink); }

  /* ============ AIRTABLE INTEGRATION CARD ============ */
  .integ-card {
    background: var(--surface);
    border: 0.5px solid var(--line);
    border-radius: var(--radius-lg);
    margin-bottom: 24px;
    overflow: hidden;
  }
  .integ-head {
    padding: 16px 18px;
    display: flex; align-items: center; gap: 12px;
    border-bottom: 0.5px solid var(--line);
  }
  .integ-logo {
    width: 36px; height: 36px;
    border-radius: 8px;
    background: var(--airtable-soft);
    display: grid; place-items: center;
    flex-shrink: 0;
  }
  .integ-logo svg { width: 18px; height: 18px; }
  .integ-info { flex: 1; min-width: 0; }
  .integ-name {
    font-size: 14px; font-weight: 500;
    margin: 0 0 2px;
    display: flex; align-items: center; gap: 8px;
  }
  .integ-status {
    display: inline-flex; align-items: center; gap: 4px;
    font-size: 11px;
    color: var(--ok);
    background: var(--ok-soft);
    padding: 1px 7px;
    border-radius: 999px;
    font-weight: 500;
  }
  .integ-status .dot {
    width: 5px; height: 5px;
    border-radius: 50%;
    background: var(--ok);
    animation: dot-breathe 2.6s ease-in-out infinite;
  }
  .integ-sub { font-size: 12px; color: var(--ink-3); }
  .integ-actions { display: flex; gap: 6px; flex-shrink: 0; }

  .integ-body { padding: 4px 0; }

  /* Form rows inside integration card */
  .integ-row {
    display: grid;
    grid-template-columns: 180px 1fr;
    gap: 16px;
    padding: 12px 18px;
    border-bottom: 0.5px solid var(--line);
    align-items: center;
  }
  .integ-row:last-child { border-bottom: none; }
  .integ-row-l { font-size: 12.5px; }
  .integ-row-name { color: var(--ink); font-weight: 500; }
  .integ-row-sub { font-size: 11.5px; color: var(--ink-3); margin-top: 1px; line-height: 1.4; }
  .integ-row-r { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }

  .sel {
    height: 30px; padding: 0 28px 0 10px;
    background: var(--surface);
    border: 0.5px solid var(--line-2);
    border-radius: var(--radius);
    font-size: 13px; color: var(--ink);
    cursor: pointer;
    appearance: none;
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='10' viewBox='0 0 24 24' fill='none' stroke='%2387857C' stroke-width='2'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E");
    background-repeat: no-repeat;
    background-position: right 10px center;
  }
  .sel:hover { border-color: var(--line-3); }

  /* Toggle */
  .toggle {
    position: relative;
    width: 28px; height: 16px;
    border-radius: 999px;
    background: #DBD9D2;
    cursor: pointer;
    flex-shrink: 0;
    transition: background 0.15s;
  }
  .toggle::after {
    content: '';
    position: absolute;
    top: 2px; left: 2px;
    width: 12px; height: 12px;
    border-radius: 50%;
    background: #fff;
    box-shadow: 0 1px 2px rgba(0,0,0,0.15);
    transition: transform 0.15s;
  }
  .toggle.on { background: var(--ok); }
  .toggle.on::after { transform: translateX(12px); }

  /* Sync direction segmented */
  .seg {
    display: inline-flex;
    background: var(--surface-alt);
    border-radius: var(--radius);
    padding: 2px;
  }
  .seg button {
    height: 24px; padding: 0 11px;
    font-size: 12px; font-weight: 450;
    background: transparent;
    border: none;
    border-radius: 4px;
    color: var(--ink-3);
    display: inline-flex; align-items: center; gap: 5px;
  }
  .seg button:hover { color: var(--ink); }
  .seg button.active {
    background: var(--surface); color: var(--ink); font-weight: 500;
    box-shadow: 0 0 0 0.5px var(--line-2), 0 1px 2px rgba(27,27,24,0.04);
  }
  .seg button svg { width: 10px; height: 10px; stroke-width: 1.8; }

  /* Field mapping table */
  .mapping {
    background: var(--surface);
    border: 0.5px solid var(--line);
    border-radius: var(--radius-md);
    overflow: hidden;
  }
  .mapping-head {
    display: grid;
    grid-template-columns: 1fr 22px 1fr 80px 24px;
    gap: 12px;
    padding: 9px 14px;
    background: var(--surface-alt);
    border-bottom: 0.5px solid var(--line);
    font-size: 11px;
    color: var(--ink-3);
    font-weight: 500;
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }
  .mapping-row {
    display: grid;
    grid-template-columns: 1fr 22px 1fr 80px 24px;
    gap: 12px;
    padding: 10px 14px;
    border-bottom: 0.5px solid var(--line);
    align-items: center;
    font-size: 12.5px;
  }
  .mapping-row:last-of-type { border-bottom: none; }
  .field-pill {
    display: inline-flex; align-items: center; gap: 5px;
    padding: 3px 8px;
    background: var(--surface-alt);
    border: 0.5px solid var(--line);
    border-radius: 4px;
    font-size: 11.5px;
    color: var(--ink);
    font-family: 'JetBrains Mono', monospace;
  }
  .field-pill.airtable {
    background: var(--airtable-soft);
    border-color: rgba(252, 180, 0, 0.25);
    color: #6E5300;
  }
  .field-pill.bfn {
    background: var(--magic-soft);
    border-color: rgba(91, 63, 204, 0.18);
    color: var(--magic);
  }
  .map-arrow {
    color: var(--ink-3);
    text-align: center;
    font-size: 14px;
  }
  .map-type {
    font-size: 11px;
    color: var(--ink-3);
    background: var(--surface-alt);
    padding: 1px 6px;
    border-radius: 4px;
    text-align: center;
    font-family: 'JetBrains Mono', monospace;
  }
  .map-act {
    width: 22px; height: 22px;
    background: transparent; border: none;
    color: var(--ink-3);
    border-radius: 4px;
    display: grid; place-items: center;
    opacity: 0;
    transition: opacity 0.1s;
  }
  .mapping-row:hover .map-act { opacity: 1; }
  .map-act:hover { background: var(--surface-hover); color: var(--ink); }
  .map-act svg { width: 12px; height: 12px; stroke-width: 1.6; }

  /* Add mapping row */
  .map-add {
    display: grid;
    grid-template-columns: 1fr 22px 1fr 80px 24px;
    gap: 12px;
    padding: 8px 14px;
    background: var(--bg);
    border-top: 0.5px solid var(--line);
    align-items: center;
    cursor: pointer;
  }
  .map-add:hover { background: var(--surface-alt); }
  .map-add .add-pill {
    display: inline-flex; align-items: center; gap: 5px;
    font-size: 12px;
    color: var(--ink-3);
  }
  .map-add svg { width: 11px; height: 11px; }

  /* Sync log */
  .sync-log {
    display: flex; flex-direction: column;
  }
  .sync-row {
    display: grid;
    grid-template-columns: 12px 1fr auto;
    gap: 10px;
    padding: 9px 0;
    border-bottom: 0.5px solid var(--line);
    align-items: center;
    font-size: 12.5px;
  }
  .sync-row:last-child { border-bottom: none; }
  .sync-dot {
    width: 6px; height: 6px;
    border-radius: 50%;
    background: var(--ok);
    margin-left: 3px;
  }
  .sync-dot.warn { background: var(--warn); }
  .sync-dot.live {
    box-shadow: 0 0 0 0 rgba(31,122,77,0.45);
    animation: dot-breathe 2.6s ease-in-out infinite;
  }
  .sync-text { color: var(--ink); }
  .sync-text .meta { color: var(--ink-3); font-size: 11px; margin-top: 1px; }
  .sync-time { font-size: 11px; color: var(--ink-3); white-space: nowrap; }

  /* Question blocks (reused from previous builder) */
  .block {
    position: relative;
    padding: 14px 16px;
    border-radius: var(--radius-md);
    border: 0.5px solid transparent;
    margin-bottom: 4px;
    cursor: pointer;
    transition: border-color 0.12s, background 0.12s, box-shadow 0.12s;
  }
  .block:hover {
    background: var(--surface);
    border-color: var(--line);
  }
  .block.selected {
    background: var(--surface);
    border-color: var(--line-2);
    box-shadow: 0 0 0 0.5px var(--line-2), 0 1px 2px rgba(27,27,24,0.04);
  }
  .block-head {
    display: grid;
    grid-template-columns: 18px 1fr auto;
    gap: 10px;
    align-items: flex-start;
    margin-bottom: 6px;
  }
  .block-type-icon {
    width: 18px; height: 18px;
    display: grid; place-items: center;
    color: var(--ink-3);
    flex-shrink: 0;
    margin-top: 2px;
  }
  .block-type-icon.bfn { color: var(--magic); }
  .block-type-icon.airtable { color: #6E5300; }
  .block-type-icon svg { width: 13px; height: 13px; stroke-width: 1.6; }
  .block-label {
    font-size: 14px;
    color: var(--ink);
    font-weight: 500;
    margin: 0 0 2px;
    line-height: 1.4;
  }
  .block-help {
    font-size: 12px;
    color: var(--ink-3);
    line-height: 1.5;
  }
  .block-actions {
    display: flex; align-items: center; gap: 2px;
    opacity: 0;
    transition: opacity 0.1s;
  }
  .block:hover .block-actions,
  .block.selected .block-actions { opacity: 1; }
  .block-act {
    width: 24px; height: 24px;
    background: transparent; border: none;
    color: var(--ink-3);
    border-radius: var(--radius);
    display: grid; place-items: center;
  }
  .block-act:hover { background: var(--surface-alt); color: var(--ink); }
  .block-act svg { width: 12px; height: 12px; stroke-width: 1.6; }

  /* BFN sync indicator on block */
  .sync-pill {
    display: inline-flex; align-items: center; gap: 4px;
    padding: 1px 7px;
    background: var(--airtable-soft);
    border-radius: 4px;
    font-size: 10.5px;
    color: #6E5300;
    font-weight: 500;
    margin-left: 6px;
  }
  .sync-pill svg { width: 9px; height: 9px; }
  .sync-pill code {
    font-family: 'JetBrains Mono', monospace;
    font-size: 10px;
  }

  /* Block input ghost */
  .block-input {
    margin-left: 28px;
    margin-top: 8px;
  }
  .input-ghost {
    height: 32px;
    background: var(--bg);
    border: 0.5px dashed var(--line-2);
    border-radius: var(--radius);
    padding: 0 12px;
    display: flex; align-items: center;
    font-size: 13px;
    color: var(--ink-4);
  }
  .input-ghost.long { height: 56px; align-items: flex-start; padding: 8px 12px; }
  .options-list { display: flex; flex-direction: column; gap: 4px; }
  .option-row {
    display: flex; align-items: center; gap: 10px;
    padding: 3px 0;
    font-size: 13px;
    color: var(--ink-2);
  }
  .option-marker {
    width: 14px; height: 14px;
    border-radius: 50%;
    border: 0.5px solid var(--line-3);
    background: var(--bg);
    flex-shrink: 0;
  }
  .option-marker.square { border-radius: 3px; }

  /* Add block inline */
  .add-block {
    display: flex; align-items: center;
    margin: 6px 0;
    opacity: 0.6;
    transition: opacity 0.1s;
  }
  .add-block:hover { opacity: 1; }
  .add-line { flex: 1; height: 0.5px; background: var(--line-2); }
  .add-pill-btn {
    margin: 0 12px;
    height: 22px; padding: 0 10px;
    border: 0.5px dashed var(--line-3);
    border-radius: 999px;
    background: var(--bg);
    color: var(--ink-3);
    font-size: 11.5px;
    display: inline-flex; align-items: center; gap: 5px;
  }
  .add-pill-btn:hover {
    color: var(--ink); border-color: var(--ink-3);
    background: var(--surface);
  }
  .add-pill-btn svg { width: 10px; height: 10px; stroke-width: 2; }

  /* AI generate slot */
  .ai-slot {
    margin: 24px 0 12px;
    padding: 14px 16px;
    background: var(--magic-soft);
    border: 0.5px dashed rgba(91,63,204,0.25);
    border-radius: var(--radius-md);
    display: flex; align-items: center; gap: 10px;
    cursor: pointer;
    transition: background 0.12s, border-color 0.12s;
  }
  .ai-slot:hover {
    background: rgba(91,63,204,0.08);
    border-color: rgba(91,63,204,0.4);
    border-style: solid;
  }
  .ai-slot-icon {
    width: 28px; height: 28px;
    border-radius: 6px;
    background: rgba(91,63,204,0.12);
    color: var(--magic);
    display: grid; place-items: center;
    flex-shrink: 0;
  }
  .ai-slot-icon svg { width: 14px; height: 14px; stroke-width: 1.6; }
  .ai-slot-text { flex: 1; }
  .ai-slot-name { font-size: 13px; font-weight: 500; color: var(--ink); margin-bottom: 1px; }
  .ai-slot-sub { font-size: 11.5px; color: var(--ink-3); }
  .ai-slot-arrow { color: var(--magic); font-size: 14px; }

  /* INSPECTOR */
  .insp {
    border-left: 0.5px solid var(--line);
    background: var(--bg);
    overflow-y: auto;
    height: 100vh;
    position: sticky; top: 0;
  }
  .insp-h-row {
    padding: 14px 18px;
    border-bottom: 0.5px solid var(--line);
    display: flex; align-items: center; justify-content: space-between;
  }
  .insp-h-name { font-size: 13px; font-weight: 500; }
  .insp-h-sub { font-size: 11px; color: var(--ink-3); }
  .insp-body { padding: 18px 20px; }
  .insp-section { margin-bottom: 24px; }
  .insp-h {
    font-size: 11px;
    color: var(--ink-3);
    font-weight: 500;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    margin-bottom: 10px;
  }
  .insp-row {
    display: grid;
    grid-template-columns: 1fr auto;
    gap: 10px;
    align-items: center;
    padding: 8px 0;
    border-bottom: 0.5px solid var(--line);
  }
  .insp-row:last-child { border-bottom: none; }
  .insp-row-l { font-size: 12.5px; color: var(--ink); }
  .insp-row-sub { font-size: 11px; color: var(--ink-3); margin-top: 1px; line-height: 1.4; }

  /* Save bar */
  .savebar {
    position: fixed;
    bottom: 24px; left: 50%;
    transform: translateX(-50%) translateY(100px);
    background: var(--ink);
    color: #fff;
    border-radius: 10px;
    padding: 6px 6px 6px 16px;
    display: flex; align-items: center; gap: 12px;
    font-size: 13px;
    box-shadow: 0 8px 24px rgba(0,0,0,0.18);
    z-index: 50;
    transition: transform 0.22s cubic-bezier(0.2, 0.8, 0.2, 1);
  }
  .savebar.show { transform: translateX(-50%) translateY(0); }
  .savebar .summary { color: rgba(255,255,255,0.78); }
  .savebar .summary b { color: #fff; font-weight: 500; }
  .savebar button {
    height: 28px; padding: 0 11px;
    font-size: 12.5px;
    background: transparent;
    border: 0.5px solid rgba(255,255,255,0.18);
    color: #fff;
    border-radius: 6px;
  }
  .savebar button:hover { background: rgba(255,255,255,0.08); }
  .savebar button.primary { background: #fff; color: var(--ink); border-color: #fff; }
  .savebar button.primary:hover { background: #f0f0f0; }

  /* Toast */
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
    z-index: 80;
    display: flex; align-items: center; gap: 8px;
  }
  .toast.show { opacity: 1; transform: translateX(-50%) translateY(0); }
  .toast svg { width: 13px; height: 13px; color: var(--ok); }

  @media (max-width: 1100px) {
    .builder { grid-template-columns: 1fr; }
    .insp { display: none; }
    .pipeline { grid-template-columns: 1fr; }
    .pipe-stage { border-right: none; border-bottom: 0.5px solid var(--line); }
    .pipe-stage:last-child { border-bottom: none; }
    .pipe-arrow { display: none; }
  }
  @media (max-width: 720px) {
    .app { grid-template-columns: 1fr; }
    .side { display: none; }
    .grid { grid-template-columns: 1fr; }
    .card.featured { grid-column: span 1; }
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

    <div class="nav-section">
      <a class="nav-item">
        <svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg>
        Directory
      </a>
      <a class="nav-item">
        <svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M3 11l18-7-7 18-2.5-7.5L3 11z"/></svg>
        Campaigns
      </a>
      <button class="nav-item active" id="nav-questionnaires">
        <svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><path d="M14 2v6h6M16 13H8M16 17H8M10 9H8"/></svg>
        Questionnaires
      </button>
      <a class="nav-item">
        <svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M12 3l1.5 4.5L18 9l-4.5 1.5L12 15l-1.5-4.5L6 9l4.5-1.5L12 3z"/></svg>
        Ask
      </a>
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

    <!-- ============ STAGE 1: INDEX ============ -->
    <div class="stage active" id="stage-index">
      <div class="top">
        <div class="top-l">
          <div class="partner">
            <span class="uoft">U of T</span>
            <span class="div"></span>
            <span>BFN Incubator</span>
          </div>
          <div class="crumbs">
            <span class="here">Questionnaires</span>
          </div>
        </div>
        <div class="top-actions">
          <button class="btn btn-ghost">
            <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3"/></svg>
            Export
          </button>
          <button class="btn btn-primary" id="new-q-btn">
            <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M12 5v14M5 12h14"/></svg>
            New questionnaire
          </button>
        </div>
      </div>

      <div class="index-page">
        <div class="page-h-row">
          <h1 class="page-h">Questionnaires</h1>
        </div>
        <p class="page-sub">Intake forms, check-ins, and surveys that feed founder profiles. Answers auto-update structured fields and trigger downstream automations.</p>

        <div class="filter-row">
          <div class="filter-tabs">
            <button class="ftab active">All <span class="ct">5</span></button>
            <button class="ftab">Live <span class="ct">2</span></button>
            <button class="ftab">Drafts <span class="ct">3</span></button>
            <button class="ftab">Archived <span class="ct">0</span></button>
          </div>
        </div>

        <div class="grid">

          <!-- INTAKE — featured, full-width, clickable -->
          <div class="card featured" id="open-intake">
            <div class="card-eyebrow">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><path d="M14 2v6h6M9 13h6M9 17h4"/></svg>
              Primary intake · system of record
            </div>
            <div class="card-h-row">
              <h2 class="card-name">Cohort 8 intake</h2>
              <div class="card-arrow">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M7 17l10-10M7 7h10v10"/></svg>
              </div>
            </div>
            <p class="card-desc">The application form that opens new founder profiles. Connects to Airtable for legacy intake data and auto-creates founder profiles on submit.</p>

            <div class="card-foot">
              <span class="status-pill live"><span class="dot"></span>Live</span>
              <span class="item"><b>14</b> questions</span>
              <span class="sep">·</span>
              <span class="item"><b>28 / 32</b> responded</span>
              <span class="sep">·</span>
              <span class="integ-badge">
                <span class="dot"></span>
                <svg viewBox="0 0 24 24" fill="#FCB400" stroke="none"><circle cx="6" cy="12" r="3"/><circle cx="14" cy="8" r="3"/><circle cx="14" cy="16" r="3"/></svg>
                Airtable connected
              </span>
            </div>

            <div class="activity-line">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>
              New response from <b style="color: var(--ink);">Maya Rodriguez</b> · profile auto-created
              <span class="ts">8m ago</span>
            </div>
          </div>

          <!-- Quarterly check-in -->
          <div class="card">
            <div class="card-eyebrow">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="12" cy="12" r="10"/><path d="M12 7v5l3 2"/></svg>
              Recurring · quarterly
            </div>
            <div class="card-h-row">
              <h2 class="card-name">Q3 founder check-in</h2>
              <div class="card-arrow">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M7 17l10-10M7 7h10v10"/></svg>
              </div>
            </div>
            <p class="card-desc">Three-month progress survey — goals, blockers, fundraising status, mentor feedback.</p>
            <div class="card-foot">
              <span class="status-pill draft"><span class="dot"></span>Draft</span>
              <span class="item"><b>8</b> questions</span>
              <span class="sep">·</span>
              <span class="item">Sends Jul 1</span>
            </div>
          </div>

          <!-- Mentor matching -->
          <div class="card">
            <div class="card-eyebrow">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="12" cy="8" r="5"/><path d="M3 21a9 9 0 0118 0"/></svg>
              Triggered · per founder
            </div>
            <div class="card-h-row">
              <h2 class="card-name">Mentor matching survey</h2>
              <div class="card-arrow">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M7 17l10-10M7 7h10v10"/></svg>
              </div>
            </div>
            <p class="card-desc">Sent when readiness score crosses 80. Captures specific expertise needs to feed the matcher.</p>
            <div class="card-foot">
              <span class="status-pill draft"><span class="dot"></span>Draft</span>
              <span class="item"><b>5</b> questions</span>
              <span class="sep">·</span>
              <span class="item">Auto-trigger</span>
            </div>
          </div>

          <!-- Pulse survey -->
          <div class="card">
            <div class="card-eyebrow">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>
              Live · weekly
            </div>
            <div class="card-h-row">
              <h2 class="card-name">Weekly pulse · all cohorts</h2>
              <div class="card-arrow">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M7 17l10-10M7 7h10v10"/></svg>
              </div>
            </div>
            <p class="card-desc">Three-question weekly check feeding the audit AI's "stalling founders" detection.</p>
            <div class="card-foot">
              <span class="status-pill live"><span class="dot"></span>Live</span>
              <span class="item"><b>3</b> questions</span>
              <span class="sep">·</span>
              <span class="item"><b>76</b> founders</span>
              <span class="sep">·</span>
              <span class="item" style="color: var(--ok);">68% response rate</span>
            </div>
          </div>

          <!-- Pilot results -->
          <div class="card">
            <div class="card-eyebrow">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 21V9"/></svg>
              On goal completion
            </div>
            <div class="card-h-row">
              <h2 class="card-name">Pilot results</h2>
              <div class="card-arrow">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M7 17l10-10M7 7h10v10"/></svg>
              </div>
            </div>
            <p class="card-desc">Completed when a founder marks Goal 1 done. Captures lessons, attribution, and pilot retention data.</p>
            <div class="card-foot">
              <span class="status-pill draft"><span class="dot"></span>Draft</span>
              <span class="item"><b>12</b> questions</span>
              <span class="sep">·</span>
              <span class="item">Goal-triggered</span>
            </div>
          </div>

          <!-- New from template -->
          <div class="new-card">
            <div class="new-card-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M12 5v14M5 12h14"/></svg>
            </div>
            <div class="new-card-name">Start from template</div>
            <div class="new-card-sub">Goal review · Application · Survey · Blank</div>
          </div>

        </div>
      </div>
    </div>

    <!-- ============ STAGE 2: INTAKE BUILDER ============ -->
    <div class="stage" id="stage-intake">
      <div class="top">
        <div class="top-l">
          <div class="partner">
            <span class="uoft">U of T</span>
            <span class="div"></span>
            <span>BFN Incubator</span>
          </div>
          <div class="crumbs">
            <button class="back" id="back-to-index">
              <svg style="width:11px;height:11px;" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M15 18l-6-6 6-6"/></svg>
              Questionnaires
            </button>
            <span class="sep">/</span>
            <span class="here">Cohort 8 intake</span>
            <span class="status-pill live"><span class="dot"></span>Live</span>
          </div>
        </div>
        <div class="top-actions">
          <button class="btn btn-ghost">
            <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
            Preview
          </button>
          <button class="btn btn-ghost">
            <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M4 12v7a2 2 0 002 2h12a2 2 0 002-2v-7M16 6l-4-4-4 4M12 2v13"/></svg>
            Share
          </button>
          <button class="btn btn-primary">Save changes</button>
        </div>
      </div>

      <div class="builder">
        <div class="builder-main">

          <!-- TABS -->
          <div class="builder-tabs">
            <button class="btab active" data-btab="questions">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 015.83 1c0 2-3 3-3 3M12 17h.01"/></svg>
              Questions
              <span class="ct">14</span>
            </button>
            <button class="btab" data-btab="airtable">
              <svg viewBox="0 0 24 24" fill="#FCB400" stroke="none"><circle cx="6" cy="12" r="3"/><circle cx="14" cy="8" r="3"/><circle cx="14" cy="16" r="3"/></svg>
              Airtable
              <span class="status-pill live" style="margin: 0;"><span class="dot"></span>Connected</span>
            </button>
            <button class="btab" data-btab="distribution">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M22 2L11 13M22 2l-7 20-4-9-9-4z"/></svg>
              Distribution
            </button>
            <button class="btab" data-btab="responses">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>
              Responses
              <span class="ct">28</span>
            </button>
          </div>

          <!-- TAB: QUESTIONS -->
          <div class="builder-body narrow" id="tab-questions">

            <!-- Hero -->
            <div class="intake-hero">
              <div class="intake-eyebrow">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><path d="M14 2v6h6"/></svg>
                Primary intake · system of record
              </div>
              <input class="intake-title" value="Cohort 8 intake" />
              <textarea class="intake-desc" rows="2">The application form that opens new founder profiles. Connects to Airtable for legacy data and auto-creates BFN profiles on submit.</textarea>
              <div class="intake-meta">
                <span class="item"><b>14</b> questions</span>
                <span class="sep">·</span>
                <span class="item">Estimated <b>10 min</b></span>
                <span class="sep">·</span>
                <span class="item"><b>28 / 32</b> responses</span>
                <span class="sep">·</span>
                <span class="item" style="color: var(--ok);">●  Synced 4m ago</span>
              </div>
            </div>

            <!-- Pipeline overview -->
            <div class="pipeline">
              <div class="pipe-stage">
                <div class="pipe-stage-head">
                  <div class="pipe-stage-icon airtable">
                    <svg viewBox="0 0 24 24" fill="#FCB400" stroke="none"><circle cx="6" cy="12" r="3"/><circle cx="14" cy="8" r="3"/><circle cx="14" cy="16" r="3"/></svg>
                  </div>
                  <span class="pipe-stage-name">Airtable source</span>
                </div>
                <div class="pipe-stage-val">142</div>
                <div class="pipe-stage-sub">Legacy applicants imported · last sync 4m ago</div>
                <div class="pipe-arrow"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M5 12h14M13 5l7 7-7 7"/></svg></div>
              </div>
              <div class="pipe-stage">
                <div class="pipe-stage-head">
                  <div class="pipe-stage-icon">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><path d="M14 2v6h6M9 13h6M9 17h4"/></svg>
                  </div>
                  <span class="pipe-stage-name">Intake form</span>
                </div>
                <div class="pipe-stage-val">28</div>
                <div class="pipe-stage-sub">New responses this cohort · 4 in review</div>
                <div class="pipe-arrow"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M5 12h14M13 5l7 7-7 7"/></svg></div>
              </div>
              <div class="pipe-stage">
                <div class="pipe-stage-head">
                  <div class="pipe-stage-icon bfn">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="8" r="5"/><path d="M3 21a9 9 0 0118 0"/></svg>
                  </div>
                  <span class="pipe-stage-name">Founder profiles</span>
                </div>
                <div class="pipe-stage-val">170</div>
                <div class="pipe-stage-sub">Total in directory · 24 created this month</div>
              </div>
            </div>

            <!-- QUESTION SECTIONS -->
            <div class="sec-head">
              <h2>Founder &amp; venture</h2>
              <span class="meta">5 questions · all required</span>
            </div>

            <div class="block selected" data-block="1">
              <div class="block-head">
                <span class="block-type-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M4 6h16M4 12h10"/></svg></span>
                <div>
                  <div class="block-label">
                    What's your name?
                    <span class="sync-pill">
                      <svg viewBox="0 0 24 24" fill="#FCB400" stroke="none"><circle cx="6" cy="12" r="3"/><circle cx="14" cy="8" r="3"/><circle cx="14" cy="16" r="3"/></svg>
                      <code>founder.name</code>
                    </span>
                  </div>
                  <div class="block-help">Both founders if you have a co-founder, comma separated.</div>
                </div>
                <div class="block-actions">
                  <button class="block-act" title="Duplicate"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/></svg></button>
                  <button class="block-act" title="More"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="6" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="18" cy="12" r="1"/></svg></button>
                </div>
              </div>
              <div class="block-input"><div class="input-ghost">Short answer</div></div>
            </div>

            <div class="add-block"><div class="add-line"></div><button class="add-pill-btn"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M12 5v14M5 12h14"/></svg>Add</button><div class="add-line"></div></div>

            <div class="block" data-block="2">
              <div class="block-head">
                <span class="block-type-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M3 8l9 6 9-6M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/></svg></span>
                <div>
                  <div class="block-label">
                    Email address
                    <span class="sync-pill">
                      <svg viewBox="0 0 24 24" fill="#FCB400" stroke="none"><circle cx="6" cy="12" r="3"/><circle cx="14" cy="8" r="3"/><circle cx="14" cy="16" r="3"/></svg>
                      <code>founder.email</code>
                    </span>
                  </div>
                </div>
              </div>
              <div class="block-input"><div class="input-ghost">name@example.com</div></div>
            </div>

            <div class="add-block"><div class="add-line"></div><button class="add-pill-btn"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M12 5v14M5 12h14"/></svg>Add</button><div class="add-line"></div></div>

            <div class="block" data-block="3">
              <div class="block-head">
                <span class="block-type-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/></svg></span>
                <div>
                  <div class="block-label">
                    Venture name
                    <span class="sync-pill">
                      <svg viewBox="0 0 24 24" fill="#FCB400" stroke="none"><circle cx="6" cy="12" r="3"/><circle cx="14" cy="8" r="3"/><circle cx="14" cy="16" r="3"/></svg>
                      <code>venture.name</code>
                    </span>
                  </div>
                </div>
              </div>
              <div class="block-input"><div class="input-ghost">Short answer</div></div>
            </div>

            <div class="add-block"><div class="add-line"></div><button class="add-pill-btn"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M12 5v14M5 12h14"/></svg>Add</button><div class="add-line"></div></div>

            <div class="block" data-block="4">
              <div class="block-head">
                <span class="block-type-icon bfn"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M12 3l1.5 4.5L18 9l-4.5 1.5L12 15l-1.5-4.5L6 9l4.5-1.5L12 3z"/></svg></span>
                <div>
                  <div class="block-label">
                    What stage is your venture at?
                    <span class="sync-pill">
                      <svg viewBox="0 0 24 24" fill="#FCB400" stroke="none"><circle cx="6" cy="12" r="3"/><circle cx="14" cy="8" r="3"/><circle cx="14" cy="16" r="3"/></svg>
                      <code>venture.stage</code>
                    </span>
                  </div>
                  <div class="block-help">Tags your profile and feeds cohort filtering.</div>
                </div>
              </div>
              <div class="block-input">
                <div class="options-list">
                  <div class="option-row"><span class="option-marker"></span>Idea</div>
                  <div class="option-row"><span class="option-marker"></span>Pre-seed</div>
                  <div class="option-row"><span class="option-marker"></span>Pilot</div>
                  <div class="option-row"><span class="option-marker"></span>Seed</div>
                  <div class="option-row"><span class="option-marker"></span>Post-seed</div>
                </div>
              </div>
            </div>

            <div class="add-block"><div class="add-line"></div><button class="add-pill-btn"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M12 5v14M5 12h14"/></svg>Add</button><div class="add-line"></div></div>

            <div class="block" data-block="5">
              <div class="block-head">
                <span class="block-type-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M4 6h16M4 12h16M4 18h12"/></svg></span>
                <div>
                  <div class="block-label">
                    What does your venture do?
                    <span class="sync-pill">
                      <svg viewBox="0 0 24 24" fill="#FCB400" stroke="none"><circle cx="6" cy="12" r="3"/><circle cx="14" cy="8" r="3"/><circle cx="14" cy="16" r="3"/></svg>
                      <code>venture.summary</code>
                    </span>
                  </div>
                  <div class="block-help">One paragraph. Pretend you're explaining at a dinner party.</div>
                </div>
              </div>
              <div class="block-input"><div class="input-ghost long">Long-form answer · max 500 words</div></div>
            </div>

            <div class="sec-head" style="margin-top: 32px;">
              <h2>Goals &amp; support</h2>
              <span class="meta">4 questions</span>
            </div>

            <div class="block" data-block="6">
              <div class="block-head">
                <span class="block-type-icon bfn"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M12 3l1.5 4.5L18 9l-4.5 1.5L12 15l-1.5-4.5L6 9l4.5-1.5L12 3z"/></svg></span>
                <div>
                  <div class="block-label">
                    Top 3 goals for this cohort
                    <span class="sync-pill">
                      <svg viewBox="0 0 24 24" fill="#FCB400" stroke="none"><circle cx="6" cy="12" r="3"/><circle cx="14" cy="8" r="3"/><circle cx="14" cy="16" r="3"/></svg>
                      <code>founder.goals[]</code>
                    </span>
                  </div>
                </div>
              </div>
              <div class="block-input"><div class="input-ghost long">Long-form answer</div></div>
            </div>

            <div class="add-block"><div class="add-line"></div><button class="add-pill-btn"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M12 5v14M5 12h14"/></svg>Add</button><div class="add-line"></div></div>

            <div class="block" data-block="7">
              <div class="block-head">
                <span class="block-type-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg></span>
                <div>
                  <div class="block-label">What support are you looking for? (multi-select)</div>
                </div>
              </div>
              <div class="block-input">
                <div class="options-list">
                  <div class="option-row"><span class="option-marker square"></span>Mentorship</div>
                  <div class="option-row"><span class="option-marker square"></span>Investor introductions</div>
                  <div class="option-row"><span class="option-marker square"></span>Peer cohort community</div>
                  <div class="option-row"><span class="option-marker square"></span>Pilot partner introductions</div>
                  <div class="option-row"><span class="option-marker square"></span>Co-founder match</div>
                </div>
              </div>
            </div>

            <!-- AI generate slot -->
            <div class="ai-slot">
              <div class="ai-slot-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M12 3l1.5 4.5L18 9l-4.5 1.5L12 15l-1.5-4.5L6 9l4.5-1.5L12 3z"/></svg>
              </div>
              <div class="ai-slot-text">
                <div class="ai-slot-name">Generate more questions with AI</div>
                <div class="ai-slot-sub">Drafts questions tailored to BFN's data model and your cohort goals.</div>
              </div>
              <span class="ai-slot-arrow">→</span>
            </div>

            <div style="text-align: center; padding: 12px; font-size: 12px; color: var(--ink-3);">
              7 of 14 questions shown · <a style="color: var(--ink); text-decoration: underline; text-decoration-color: var(--line-2); cursor: pointer;">Show all</a>
            </div>
          </div>

          <!-- TAB: AIRTABLE -->
          <div class="builder-body narrow" id="tab-airtable" style="display: none;">

            <div style="margin-bottom: 24px;">
              <h1 style="font-family: 'Source Serif 4', Georgia, serif; font-size: 24px; font-weight: 500; letter-spacing: -0.012em; margin: 0 0 6px;">Airtable integration</h1>
              <p style="font-size: 13.5px; color: var(--ink-3); margin: 0; line-height: 1.55;">Sync intake responses with your Airtable base. Map columns to BFN founder fields and configure sync direction.</p>
            </div>

            <!-- Connection card -->
            <div class="integ-card">
              <div class="integ-head">
                <div class="integ-logo">
                  <svg viewBox="0 0 24 24" fill="#FCB400" stroke="none">
                    <circle cx="6" cy="12" r="3"/>
                    <circle cx="14" cy="8" r="3"/>
                    <circle cx="14" cy="16" r="3"/>
                  </svg>
                </div>
                <div class="integ-info">
                  <div class="integ-name">
                    Airtable
                    <span class="integ-status">
                      <span class="dot"></span>Connected
                    </span>
                  </div>
                  <div class="integ-sub">Workspace: <b style="color: var(--ink-2);">BFN Operations</b> · Base: <b style="color: var(--ink-2);">Founder Pipeline</b></div>
                </div>
                <div class="integ-actions">
                  <button class="btn btn-ghost">Disconnect</button>
                  <button class="btn">
                    <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M3 12a9 9 0 0115-6.7L21 8M21 3v5h-5"/></svg>
                    Test sync
                  </button>
                </div>
              </div>

              <div class="integ-body">
                <div class="integ-row">
                  <div class="integ-row-l">
                    <div class="integ-row-name">Source table</div>
                    <div class="integ-row-sub">Which Airtable table holds applicant records</div>
                  </div>
                  <div class="integ-row-r">
                    <select class="sel" style="min-width: 220px;">
                      <option>Cohort 8 Applications</option>
                      <option>Cohort 7 Applications (legacy)</option>
                      <option>Founder pipeline · all</option>
                    </select>
                    <span style="font-size: 11px; color: var(--ink-3);">142 records</span>
                  </div>
                </div>

                <div class="integ-row">
                  <div class="integ-row-l">
                    <div class="integ-row-name">Sync direction</div>
                    <div class="integ-row-sub">Where data flows. Two-way means BFN updates Airtable on profile edits.</div>
                  </div>
                  <div class="integ-row-r">
                    <div class="seg">
                      <button class="active">Read only</button>
                      <button>Write back</button>
                      <button>Two-way</button>
                    </div>
                  </div>
                </div>

                <div class="integ-row">
                  <div class="integ-row-l">
                    <div class="integ-row-name">Cadence</div>
                    <div class="integ-row-sub">How often to pull from Airtable</div>
                  </div>
                  <div class="integ-row-r">
                    <select class="sel" style="min-width: 180px;">
                      <option>Real-time (webhook)</option>
                      <option selected>Every 15 minutes</option>
                      <option>Hourly</option>
                      <option>Daily at 9am ET</option>
                      <option>Manual only</option>
                    </select>
                  </div>
                </div>

                <div class="integ-row">
                  <div class="integ-row-l">
                    <div class="integ-row-name">Auto-create profiles</div>
                    <div class="integ-row-sub">Create a draft founder profile for each new Airtable row</div>
                  </div>
                  <div class="integ-row-r">
                    <div class="toggle on" data-toggle></div>
                  </div>
                </div>

                <div class="integ-row">
                  <div class="integ-row-l">
                    <div class="integ-row-name">AI enrichment</div>
                    <div class="integ-row-sub">Use AI to extract structured fields from free-text answers (stage, sector, etc.)</div>
                  </div>
                  <div class="integ-row-r">
                    <div class="toggle on" data-toggle></div>
                  </div>
                </div>
              </div>
            </div>

            <!-- Field mapping -->
            <div class="sec-head">
              <h2>Field mapping</h2>
              <span class="meta">8 fields mapped · 2 unmapped</span>
            </div>

            <div class="mapping">
              <div class="mapping-head">
                <span>Airtable column</span>
                <span></span>
                <span>BFN field</span>
                <span style="text-align: center;">Type</span>
                <span></span>
              </div>

              <div class="mapping-row">
                <span class="field-pill airtable">Full Name</span>
                <span class="map-arrow">→</span>
                <span class="field-pill bfn">founder.name</span>
                <span class="map-type">string</span>
                <button class="map-act"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="6" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="18" cy="12" r="1"/></svg></button>
              </div>

              <div class="mapping-row">
                <span class="field-pill airtable">Email</span>
                <span class="map-arrow">→</span>
                <span class="field-pill bfn">founder.email</span>
                <span class="map-type">email</span>
                <button class="map-act"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="6" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="18" cy="12" r="1"/></svg></button>
              </div>

              <div class="mapping-row">
                <span class="field-pill airtable">Company</span>
                <span class="map-arrow">→</span>
                <span class="field-pill bfn">venture.name</span>
                <span class="map-type">string</span>
                <button class="map-act"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="6" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="18" cy="12" r="1"/></svg></button>
              </div>

              <div class="mapping-row">
                <span class="field-pill airtable">Stage</span>
                <span class="map-arrow">→</span>
                <span class="field-pill bfn">venture.stage</span>
                <span class="map-type">enum</span>
                <button class="map-act"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="6" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="18" cy="12" r="1"/></svg></button>
              </div>

              <div class="mapping-row">
                <span class="field-pill airtable">Description</span>
                <span class="map-arrow">→</span>
                <span class="field-pill bfn">venture.summary</span>
                <span class="map-type">text</span>
                <button class="map-act"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="6" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="18" cy="12" r="1"/></svg></button>
              </div>

              <div class="mapping-row">
                <span class="field-pill airtable">Cohort</span>
                <span class="map-arrow">→</span>
                <span class="field-pill bfn">founder.cohort</span>
                <span class="map-type">link</span>
                <button class="map-act"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="6" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="18" cy="12" r="1"/></svg></button>
              </div>

              <div class="mapping-row">
                <span class="field-pill airtable">Goals (text)</span>
                <span class="map-arrow">→</span>
                <span class="field-pill bfn">founder.goals[]</span>
                <span class="map-type">array</span>
                <button class="map-act"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="6" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="18" cy="12" r="1"/></svg></button>
              </div>

              <div class="mapping-row">
                <span class="field-pill airtable">Submitted At</span>
                <span class="map-arrow">→</span>
                <span class="field-pill bfn">founder.joined_at</span>
                <span class="map-type">datetime</span>
                <button class="map-act"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="6" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="18" cy="12" r="1"/></svg></button>
              </div>

              <div class="map-add">
                <span class="add-pill"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 5v14M5 12h14"/></svg>Map another field</span>
              </div>
            </div>

            <p style="font-size: 11.5px; color: var(--ink-3); margin: 8px 0 0;">
              <span style="display: inline-block; width: 5px; height: 5px; border-radius: 50%; background: var(--warn); margin-right: 4px; vertical-align: 1px;"></span>
              <b style="color: var(--ink-2); font-weight: 500;">2 unmapped Airtable columns:</b> "Phone", "LinkedIn URL" — these will not import unless mapped.
            </p>

            <!-- Sync log -->
            <div class="sec-head" style="margin-top: 32px;">
              <h2>Recent syncs</h2>
              <button class="sec-action">View full log →</button>
            </div>

            <div class="sync-log">
              <div class="sync-row">
                <span class="sync-dot live"></span>
                <div class="sync-text">
                  Imported 3 new applicants from Airtable
                  <div class="meta">Maya Rodriguez, Tope Nwankwo, Kojo Wilson · 0 errors</div>
                </div>
                <span class="sync-time">4m ago</span>
              </div>
              <div class="sync-row">
                <span class="sync-dot"></span>
                <div class="sync-text">
                  Synced 142 records · no changes
                  <div class="meta">Pulled from Cohort 8 Applications</div>
                </div>
                <span class="sync-time">19m ago</span>
              </div>
              <div class="sync-row">
                <span class="sync-dot warn"></span>
                <div class="sync-text">
                  Sync error · 1 record skipped
                  <div class="meta">Missing required field "Stage" on Eze Onuoha's row</div>
                </div>
                <span class="sync-time">34m ago</span>
              </div>
              <div class="sync-row">
                <span class="sync-dot"></span>
                <div class="sync-text">
                  Imported 28 records on initial setup
                  <div class="meta">First sync · field mapping applied</div>
                </div>
                <span class="sync-time">2d ago</span>
              </div>
            </div>
          </div>

          <!-- TAB: DISTRIBUTION -->
          <div class="builder-body narrow" id="tab-distribution" style="display: none;">
            <div style="margin-bottom: 24px;">
              <h1 style="font-family: 'Source Serif 4', Georgia, serif; font-size: 24px; font-weight: 500; letter-spacing: -0.012em; margin: 0 0 6px;">Distribution</h1>
              <p style="font-size: 13.5px; color: var(--ink-3); margin: 0;">Configure how this intake gets to applicants and what happens after they submit.</p>
            </div>

            <div class="integ-card">
              <div class="integ-body">
                <div class="integ-row">
                  <div class="integ-row-l">
                    <div class="integ-row-name">Public link</div>
                    <div class="integ-row-sub">Anyone with this URL can apply</div>
                  </div>
                  <div class="integ-row-r">
                    <span class="field-pill" style="font-family: 'JetBrains Mono', monospace; font-size: 11.5px;">bfn.app/c8/intake</span>
                    <button class="btn">Copy</button>
                  </div>
                </div>
                <div class="integ-row">
                  <div class="integ-row-l">
                    <div class="integ-row-name">Reminder cadence</div>
                    <div class="integ-row-sub">Email reminders for incomplete applications</div>
                  </div>
                  <div class="integ-row-r">
                    <select class="sel">
                      <option>3, 7, and 14 days</option>
                      <option>Weekly</option>
                      <option>None</option>
                    </select>
                  </div>
                </div>
                <div class="integ-row">
                  <div class="integ-row-l">
                    <div class="integ-row-name">Submission deadline</div>
                    <div class="integ-row-sub">After this date, the form is closed</div>
                  </div>
                  <div class="integ-row-r">
                    <select class="sel"><option>June 15, 2026</option></select>
                  </div>
                </div>
                <div class="integ-row">
                  <div class="integ-row-l">
                    <div class="integ-row-name">Auto-create profile</div>
                    <div class="integ-row-sub">On submit, draft a founder profile from answers</div>
                  </div>
                  <div class="integ-row-r"><div class="toggle on" data-toggle></div></div>
                </div>
                <div class="integ-row">
                  <div class="integ-row-l">
                    <div class="integ-row-name">Notify operators</div>
                    <div class="integ-row-sub">Slack #intake on every submission</div>
                  </div>
                  <div class="integ-row-r"><div class="toggle on" data-toggle></div></div>
                </div>
              </div>
            </div>
          </div>

          <!-- TAB: RESPONSES -->
          <div class="builder-body narrow" id="tab-responses" style="display: none;">
            <div style="margin-bottom: 24px;">
              <h1 style="font-family: 'Source Serif 4', Georgia, serif; font-size: 24px; font-weight: 500; letter-spacing: -0.012em; margin: 0 0 6px;">Responses</h1>
              <p style="font-size: 13.5px; color: var(--ink-3); margin: 0;">28 responses · 4 in review · 24 auto-created profiles · 0 rejected.</p>
            </div>
            <div style="background: var(--surface); border: 0.5px solid var(--line); border-radius: var(--radius-lg); padding: 32px; text-align: center; color: var(--ink-3); font-size: 13px;">Response list view coming next.</div>
          </div>

        </div>

        <!-- INSPECTOR -->
        <aside class="insp">
          <div class="insp-h-row">
            <div>
              <div class="insp-h-name">Block: What's your name?</div>
              <div class="insp-h-sub">Short text · syncs to <code style="font-family: 'JetBrains Mono', monospace; font-size: 11px;">founder.name</code></div>
            </div>
          </div>
          <div class="insp-body">
            <div class="insp-section">
              <div class="insp-h">Settings</div>
              <div class="insp-row">
                <div>
                  <div class="insp-row-l">Required</div>
                  <div class="insp-row-sub">Must answer to submit</div>
                </div>
                <div class="toggle on" data-toggle></div>
              </div>
              <div class="insp-row">
                <div>
                  <div class="insp-row-l">Sync to Airtable</div>
                  <div class="insp-row-sub">Write back to "Full Name" column</div>
                </div>
                <div class="toggle on" data-toggle></div>
              </div>
              <div class="insp-row">
                <div>
                  <div class="insp-row-l">AI extract</div>
                  <div class="insp-row-sub">Parse first/last/co-founders</div>
                </div>
                <div class="toggle on" data-toggle></div>
              </div>
            </div>

            <div class="insp-section">
              <div class="insp-h">Field mapping</div>
              <div style="background: var(--surface); border: 0.5px solid var(--line); border-radius: var(--radius-md); padding: 10px 12px;">
                <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 6px;">
                  <span class="field-pill airtable" style="font-size: 11px;">Full Name</span>
                  <span style="color: var(--ink-3);">→</span>
                  <span class="field-pill bfn" style="font-size: 11px;">founder.name</span>
                </div>
                <div style="font-size: 11px; color: var(--ink-3); line-height: 1.5;">Bidirectional · last synced 4m ago.</div>
              </div>
            </div>

            <div class="insp-section">
              <div class="insp-h">Validation</div>
              <div class="insp-row">
                <span class="insp-row-l">Min length</span>
                <span style="font-size: 12px; color: var(--ink-2);">2 characters</span>
              </div>
              <div class="insp-row">
                <span class="insp-row-l">Max length</span>
                <span style="font-size: 12px; color: var(--ink-2);">80 characters</span>
              </div>
            </div>
          </div>
        </aside>
      </div>

      <!-- SAVEBAR -->
      <div class="savebar" id="savebar">
        <span class="summary"><b>Auto-saved</b> · 1 change since publish</span>
        <button>Discard</button>
        <button class="primary">Publish changes</button>
      </div>
    </div>
  </main>
</div>

<!-- Toast -->
<div class="toast" id="toast">
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M5 12l5 5L20 7"/></svg>
  <span id="toast-text">Saved</span>
</div>

<script>
const $ = (id) => document.getElementById(id);

/* Stage navigation */
$('open-intake').addEventListener('click', () => {
  $('stage-index').classList.remove('active');
  $('stage-intake').classList.add('active');
  window.scrollTo(0, 0);
});

$('back-to-index').addEventListener('click', () => {
  $('stage-intake').classList.remove('active');
  $('stage-index').classList.add('active');
  window.scrollTo(0, 0);
});

/* Tabs in builder */
document.querySelectorAll('.btab').forEach(t => {
  t.addEventListener('click', () => {
    document.querySelectorAll('.btab').forEach(x => x.classList.remove('active'));
    t.classList.add('active');
    const tab = t.dataset.btab;
    ['questions', 'airtable', 'distribution', 'responses'].forEach(id => {
      $('tab-' + id).style.display = id === tab ? 'block' : 'none';
    });
  });
});

/* Filter tabs on index */
document.querySelectorAll('.ftab').forEach(t => {
  t.addEventListener('click', () => {
    document.querySelectorAll('.ftab').forEach(x => x.classList.remove('active'));
    t.classList.add('active');
  });
});

/* Block selection */
document.querySelectorAll('.block').forEach(b => {
  b.addEventListener('click', () => {
    document.querySelectorAll('.block').forEach(x => x.classList.remove('selected'));
    b.classList.add('selected');
  });
});

/* Toggles */
document.querySelectorAll('[data-toggle]').forEach(t => {
  t.addEventListener('click', e => {
    e.stopPropagation();
    t.classList.toggle('on');
  });
});

/* Segmented control */
document.querySelectorAll('.seg button').forEach(b => {
  b.addEventListener('click', () => {
    b.parentElement.querySelectorAll('button').forEach(x => x.classList.remove('active'));
    b.classList.add('active');
  });
});

/* Edits show savebar */
['input', 'change'].forEach(ev => {
  document.addEventListener(ev, () => {
    $('savebar').classList.add('show');
    clearTimeout(showSavebar._t);
    showSavebar._t = setTimeout(() => $('savebar').classList.remove('show'), 4000);
  });
});
function showSavebar() { $('savebar').classList.add('show'); }

/* Toast */
function showToast(text) {
  $('toast-text').textContent = text;
  $('toast').classList.add('show');
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => $('toast').classList.remove('show'), 2400);
}

/* New questionnaire button */
$('new-q-btn').addEventListener('click', () => showToast('Choose a template to start'));
</script>

</body>
</html>
```
