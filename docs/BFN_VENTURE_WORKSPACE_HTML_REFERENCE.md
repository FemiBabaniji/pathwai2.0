# BFN Venture Workspace HTML Reference

Canonical visual reference for the BFN venture workspace surface. Use this alongside [BFN_UI_GUIDELINES.md](./BFN_UI_GUIDELINES.md) and the shared BFN settings tokens. The live workspace should preserve datapack-backed content and backend priority even when the visual shell follows this reference.

```html
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>BFN — Northline Carbon Labs</title>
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
    line-height: 1.55;
    letter-spacing: -0.005em;
  }
  .mono { font-family: 'JetBrains Mono', monospace; font-size: 12px; }
  button { font-family: inherit; font-size: inherit; cursor: pointer; }
  a { text-decoration: none; color: inherit; }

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
    font-size: 12px; color: var(--ink-2); font-weight: 500;
  }
  .partner .uoft { font-weight: 550; color: var(--ink); }
  .partner .div { width: 0.5px; height: 12px; background: var(--line-2); }
  .crumbs { display: flex; align-items: center; gap: 6px; font-size: 13px; color: var(--ink-3); }
  .crumbs .sep { color: var(--ink-4); }
  .crumbs .here { color: var(--ink); font-weight: 500; }
  .crumbs .back {
    display: inline-flex; align-items: center; gap: 4px;
    color: var(--ink-3);
    background: transparent; border: none;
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
  .btn-magic { color: var(--magic); }
  .btn-magic:hover { background: var(--magic-soft); border-color: rgba(91,63,204,0.25); color: var(--magic); }
  .icon { width: 14px; height: 14px; stroke-width: 1.5; }

  .page {
    max-width: 880px;
    margin: 0 auto;
    padding: 32px 32px 100px;
  }
  .v-hero {
    display: grid;
    grid-template-columns: 56px 1fr auto;
    gap: 18px;
    align-items: flex-start;
    margin-bottom: 24px;
  }
  .v-logo {
    width: 56px; height: 56px;
    border-radius: 12px;
    background: var(--surface);
    border: 0.5px solid var(--line-2);
    display: grid; place-items: center;
    font-size: 22px; font-weight: 550;
    color: #294166;
    letter-spacing: -0.02em;
  }
  .v-hero-text { min-width: 0; }
  .v-tag {
    display: inline-flex; align-items: center; gap: 5px;
    font-size: 11px;
    color: var(--ink-3);
    letter-spacing: 0.04em;
    text-transform: uppercase;
    font-weight: 500;
    margin-bottom: 6px;
  }
  .v-name {
    font-size: 22px;
    font-weight: 500;
    letter-spacing: -0.018em;
    margin: 0 0 4px;
    display: flex; align-items: center; gap: 10px;
    flex-wrap: wrap;
  }
  .v-byline {
    font-size: 13px;
    color: var(--ink-3);
    margin: 0;
  }
  .v-byline a { color: var(--ink-2); text-decoration: underline; text-decoration-color: var(--line-2); text-underline-offset: 2px; }
  .v-byline a:hover { color: var(--ink); text-decoration-color: var(--ink-3); }
  .stage-chip {
    display: inline-flex; align-items: center; gap: 5px;
    padding: 2px 8px;
    background: var(--warn-soft);
    border: 0.5px solid rgba(176,115,0,0.18);
    border-radius: 999px;
    font-size: 11px;
    font-weight: 500;
    color: #6E4900;
    letter-spacing: 0;
    text-transform: none;
  }
  .stage-chip .stage-dot {
    width: 5px; height: 5px;
    border-radius: 50%;
    background: var(--warn);
  }
  .v-hero-actions { display: flex; gap: 6px; flex-shrink: 0; }
  .summary {
    font-size: 14.5px;
    line-height: 1.65;
    color: var(--ink-2);
    margin: 0 0 18px;
    max-width: 60ch;
  }
  .markets {
    display: flex; flex-wrap: wrap; gap: 6px;
    margin-bottom: 24px;
  }
  .mkt {
    font-size: 12px;
    padding: 3px 10px;
    background: var(--surface-alt);
    border: 0.5px solid var(--line);
    border-radius: 4px;
    color: var(--ink-2);
    font-weight: 450;
  }
  .seeking {
    background: var(--magic-soft);
    border: 0.5px solid rgba(91,63,204,0.18);
    border-radius: var(--radius-md);
    padding: 14px 16px;
    margin-bottom: 36px;
    display: flex;
    gap: 12px;
    align-items: flex-start;
  }
  .seeking-icon {
    width: 22px; height: 22px;
    color: var(--magic);
    display: grid; place-items: center;
    flex-shrink: 0;
    margin-top: 1px;
  }
  .seeking-icon svg { width: 13px; height: 13px; stroke-width: 1.8; }
  .seeking-text { font-size: 13px; line-height: 1.55; color: var(--ink); min-width: 0; flex: 1; }
  .seeking-text b { color: var(--magic); font-weight: 500; display: block; font-size: 11px; letter-spacing: 0.04em; text-transform: uppercase; margin-bottom: 4px; }
  .sec { margin-bottom: 32px; }
  .sec-h {
    display: flex; align-items: baseline; justify-content: space-between;
    margin: 0 0 12px;
    padding-bottom: 8px;
    border-bottom: 0.5px solid var(--line);
  }
  .sec-h h2 {
    font-size: 14px; font-weight: 500; margin: 0; color: var(--ink);
  }
  .sec-h .sec-action {
    font-size: 12.5px;
    color: var(--ink-3);
    background: transparent; border: none; padding: 0;
  }
  .sec-h .sec-action:hover { color: var(--ink); }
  .kv-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 14px 32px;
  }
  .kv {
    display: flex;
    flex-direction: column;
    gap: 2px;
    padding: 4px 0;
  }
  .kv .k {
    font-size: 11.5px;
    color: var(--ink-3);
    font-weight: 450;
  }
  .kv .v {
    font-size: 13.5px;
    color: var(--ink);
  }
  .kv .v.long {
    font-size: 13px;
    line-height: 1.55;
    color: var(--ink-2);
    margin-top: 2px;
  }
  .kv.span-2 { grid-column: span 2; }
  .help-list {
    display: flex; flex-direction: column;
    gap: 0;
  }
  .help-row {
    display: grid;
    grid-template-columns: 36px 1fr auto;
    gap: 14px;
    padding: 14px 0;
    border-bottom: 0.5px solid var(--line);
    align-items: center;
  }
  .help-row:last-child { border-bottom: none; }
  .help-icon {
    width: 32px; height: 32px;
    border-radius: 8px;
    background: var(--surface-alt);
    color: var(--ink-2);
    display: grid; place-items: center;
    flex-shrink: 0;
  }
  .help-icon svg { width: 14px; height: 14px; stroke-width: 1.6; }
  .help-text { min-width: 0; }
  .help-name { font-size: 13.5px; font-weight: 500; color: var(--ink); }
  .help-desc { font-size: 12px; color: var(--ink-3); margin-top: 2px; line-height: 1.5; }
  .log {
    display: flex; flex-direction: column;
    gap: 0;
  }
  .log-row {
    display: grid;
    grid-template-columns: 80px 1fr auto;
    gap: 16px;
    padding: 10px 0;
    border-bottom: 0.5px solid var(--line);
    align-items: flex-start;
    font-size: 13px;
  }
  .log-row:last-child { border-bottom: none; }
  .log-date {
    font-size: 12px;
    color: var(--ink-3);
    font-variant-numeric: tabular-nums;
    padding-top: 1px;
  }
  .log-text { color: var(--ink); }
  .log-by { font-size: 11.5px; color: var(--ink-3); margin-top: 2px; }
  .log-magic {
    display: inline-flex; align-items: center; gap: 4px;
    font-size: 11px;
    color: var(--magic);
    background: var(--magic-soft);
    padding: 1px 6px;
    border-radius: 999px;
    font-weight: 500;
    margin-left: 6px;
  }
  .log-magic svg { width: 9px; height: 9px; }
  .links {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
  }
  .link-row {
    display: flex; align-items: center; gap: 10px;
    padding: 10px 12px;
    background: var(--surface);
    border: 0.5px solid var(--line);
    border-radius: var(--radius-md);
    font-size: 13px;
    transition: border-color 0.1s, background 0.1s;
  }
  .link-row:hover {
    border-color: var(--line-3);
    background: var(--surface-alt);
  }
  .link-icon {
    width: 26px; height: 26px;
    border-radius: 6px;
    background: var(--surface-alt);
    color: var(--ink-3);
    display: grid; place-items: center;
    flex-shrink: 0;
  }
  .link-icon svg { width: 12px; height: 12px; }
  .link-text { min-width: 0; flex: 1; }
  .link-name { color: var(--ink); }
  .link-url { font-size: 11.5px; color: var(--ink-3); font-family: 'JetBrains Mono', monospace; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .link-arrow { color: var(--ink-4); }
  @media (max-width: 720px) {
    .kv-grid { grid-template-columns: 1fr; }
    .links { grid-template-columns: 1fr; }
    .v-hero { grid-template-columns: 56px 1fr; }
    .v-hero-actions { grid-column: span 2; }
  }
</style>
</head>
<body>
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
      <span class="here">Venture</span>
    </div>
  </div>
  <div class="top-actions">
    <button class="btn btn-magic">Ask AI</button>
    <button class="btn btn-ghost">Share</button>
    <button class="btn btn-primary">Reach out</button>
  </div>
</div>
<div class="page">
  <div class="v-hero">
    <div class="v-logo">N</div>
    <div class="v-hero-text">
      <div class="v-tag">Venture brief</div>
      <h1 class="v-name">
        Northline Carbon Labs
        <span class="stage-chip">
          <span class="stage-dot"></span>
          Pilot stage
        </span>
      </h1>
      <p class="v-byline">Founded by <a>Amina Yusuf</a> · 2024 · <a>northlinecarbonlabs.com ↗</a></p>
    </div>
    <div class="v-hero-actions">
      <button class="btn btn-ghost">Edit</button>
      <button class="btn">Save</button>
    </div>
  </div>
  <p class="summary">Northline Carbon Labs helps manufacturers measure emissions across purchasing, production, and fulfillment, then translates that data into practical actions teams can take this quarter — combining supplier data collection, plant-level workflow tooling, and executive-ready reporting so climate action becomes part of day-to-day operations.</p>
  <div class="markets">
    <span class="mkt">Climate Tech</span>
    <span class="mkt">Industrial SaaS</span>
    <span class="mkt">Supply Chain Analytics</span>
  </div>
  <div class="seeking">
    <div class="seeking-icon">✦</div>
    <div class="seeking-text">
      <b>Currently seeking</b>
      Industrial SaaS pricing, climate-tech fundraising, B2B operations sales, and implementation design for manufacturing customers.
    </div>
  </div>
  <div class="sec">
    <div class="sec-h"><h2>About</h2></div>
    <div class="kv-grid">
      <div class="kv"><span class="k">Founder</span><span class="v">Amina Yusuf</span></div>
      <div class="kv"><span class="k">Revenue</span><span class="v">Pilot revenue</span></div>
      <div class="kv"><span class="k">Role</span><span class="v">Founder &amp; CEO</span></div>
      <div class="kv"><span class="k">Stage</span><span class="v">Pilot · 2 paid pilots</span></div>
      <div class="kv"><span class="k">Profile readiness</span><span class="v">Network-ready · 92 / 100</span></div>
      <div class="kv"><span class="k">Last raise</span><span class="v">Pre-seed · $750k · Aug 2025</span></div>
      <div class="kv span-2"><span class="k">Business model</span><span class="v long">Annual SaaS subscription priced by facility count and reporting complexity, with optional onboarding and supplier-data integration services.</span></div>
    </div>
  </div>
  <div class="sec">
    <div class="sec-h"><h2>Community help</h2></div>
    <div class="help-list">
      <div class="help-row"><div class="help-icon">◻</div><div class="help-text"><div class="help-name">Product &amp; tech strategy</div><div class="help-desc">Reviewing data ingestion architecture and roadmap for supplier-emissions onboarding workflow</div></div><button class="btn">Connect</button></div>
      <div class="help-row"><div class="help-icon">➤</div><div class="help-text"><div class="help-name">Go-to-market &amp; sales</div><div class="help-desc">Industrial buyer playbook and pilot-to-paid conversion at cement, steel, and chemicals manufacturers</div></div><button class="btn">Connect</button></div>
      <div class="help-row"><div class="help-icon">$</div><div class="help-text"><div class="help-name">Financial planning &amp; fundraising</div><div class="help-desc">Climate-tech fund landscape and structuring a $2.5M seed close for Q3 2026</div></div><button class="btn">Connect</button></div>
    </div>
  </div>
  <div class="sec">
    <div class="sec-h"><h2>Updates log</h2></div>
    <div class="log">
      <div class="log-row"><div class="log-date">May 4</div><div><div class="log-text">AI proposal accepted across 3 widgets</div><div class="log-by">Confirmed by Amina · enriched fields: Markets, Business model, Currently seeking</div></div><div></div></div>
      <div class="log-row"><div class="log-date">May 3</div><div><div class="log-text">Updated founder profile</div><div class="log-by">Amina · changed bio and currently-seeking statement</div></div><div></div></div>
      <div class="log-row"><div class="log-date">Apr 29</div><div><div class="log-text">Closed Hatch as paid contract</div><div class="log-by">12-month term · Goal 1 milestone</div></div><div></div></div>
      <div class="log-row"><div class="log-date">Apr 22</div><div><div class="log-text">Pitch deck v3.1 published</div><div class="log-by">Amina · public to BFN network</div></div><div></div></div>
    </div>
  </div>
  <div class="sec">
    <div class="sec-h"><h2>Links and media</h2></div>
    <div class="links">
      <a class="link-row"><div class="link-icon">🌐</div><div class="link-text"><div class="link-name">Website</div><div class="link-url">northlinecarbonlabs.com</div></div><span class="link-arrow">↗</span></a>
      <a class="link-row"><div class="link-icon">in</div><div class="link-text"><div class="link-name">LinkedIn</div><div class="link-url">/company/northline-carbon-labs</div></div><span class="link-arrow">↗</span></a>
      <a class="link-row"><div class="link-icon">PDF</div><div class="link-text"><div class="link-name">Pitch deck</div><div class="link-url">PDF · 4.2 MB</div></div><span class="link-arrow">↗</span></a>
      <a class="link-row"><div class="link-icon">▶</div><div class="link-text"><div class="link-name">Demo video · 2 min</div><div class="link-url">Industrial CO₂ workflow</div></div><span class="link-arrow">↗</span></a>
    </div>
  </div>
</div>
</body>
</html>
```
