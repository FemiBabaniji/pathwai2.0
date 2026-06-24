# BFN Documents Widget HTML Reference

This file preserves the user-provided HTML reference for the compact documents card shown on the BFN founder portal page.

Implementation note: use this as the visual and interaction reference for the inline portal widget while keeping the existing documents workspace, drilldown, uploads, and packet-backed data model unchanged.

```html
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>BFN — Documents widget</title>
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
    min-height: 100vh;
    display: grid; place-items: center;
    padding: 40px 24px;
  }

  .stage {
    width: 100%;
    max-width: 360px;
  }

  .w {
    background: var(--surface);
    border: 0.5px solid var(--line);
    border-radius: var(--radius-lg);
    padding: 14px 16px;
    transition: border-color 0.12s, box-shadow 0.12s;
  }
  .w:hover {
    border-color: var(--line-2);
    box-shadow: 0 1px 2px rgba(27,27,24,0.04);
  }

  .w-head {
    display: flex; align-items: center; justify-content: space-between;
    margin-bottom: 10px;
  }
  .w-head-l {
    display: flex; align-items: center; gap: 8px;
    min-width: 0;
  }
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

  .w-docs {
    display: flex; flex-direction: column;
    margin: 0 -8px;
  }
  .w-doc {
    display: flex; align-items: center; gap: 10px;
    padding: 8px;
    margin: 0;
    border-radius: var(--radius);
    font-size: 12.5px;
    color: var(--ink);
    cursor: pointer;
    transition: background 0.1s;
    text-decoration: none;
    position: relative;
  }
  .w-doc:not(:last-child)::after {
    content: '';
    position: absolute;
    left: 8px; right: 8px; bottom: 0;
    height: 0.5px;
    background: var(--line);
  }
  .w-doc:hover {
    background: var(--surface-alt);
  }
  .w-doc:hover::after {
    opacity: 0;
  }
  .w-doc:hover .w-doc-arrow {
    opacity: 1;
    transform: translateX(0);
  }

  .w-doc-icon {
    width: 22px; height: 22px;
    border-radius: 5px;
    background: var(--surface-alt);
    color: var(--ink-3);
    display: grid; place-items: center;
    flex-shrink: 0;
  }
  .w-doc:hover .w-doc-icon {
    background: var(--surface);
    color: var(--ink-2);
  }
  .w-doc-icon svg { width: 11px; height: 11px; stroke-width: 1.6; }

  .w-doc-name {
    flex: 1; min-width: 0;
    color: var(--ink);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .w-doc-meta {
    font-size: 11px;
    color: var(--ink-3);
    font-weight: 450;
  }
  .w-doc-arrow {
    width: 14px; height: 14px;
    color: var(--ink-3);
    opacity: 0;
    transform: translateX(-4px);
    transition: opacity 0.1s, transform 0.15s;
  }
  .w-doc-arrow svg { width: 12px; height: 12px; stroke-width: 1.8; }
</style>
</head>
<body>

<div class="stage">
  <div class="w">
    <div class="w-head">
      <div class="w-head-l">
        <span class="w-icon">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
            <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/>
            <path d="M14 2v6h6"/>
          </svg>
        </span>
        <span class="w-title">Documents</span>
      </div>
    </div>

    <div class="w-docs">
      <a class="w-doc" href="#" target="_blank" rel="noopener">
        <div class="w-doc-icon">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
            <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/>
            <path d="M14 2v6h6"/>
          </svg>
        </div>
        <span class="w-doc-name">Pitch deck Q1 2026</span>
        <span class="w-doc-meta">PDF</span>
        <span class="w-doc-arrow">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M7 17l10-10M7 7h10v10"/></svg>
        </span>
      </a>

      <a class="w-doc" href="#" target="_blank" rel="noopener">
        <div class="w-doc-icon">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
            <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/>
          </svg>
        </div>
        <span class="w-doc-name">One-pager · CO₂ measurement</span>
        <span class="w-doc-meta">PDF</span>
        <span class="w-doc-arrow">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M7 17l10-10M7 7h10v10"/></svg>
        </span>
      </a>

      <a class="w-doc" href="#" target="_blank" rel="noopener">
        <div class="w-doc-icon">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
            <rect x="3" y="3" width="18" height="18" rx="2"/>
            <path d="M3 9h18M9 21V9"/>
          </svg>
        </div>
        <span class="w-doc-name">Pilot results · Hatch &amp; ARC</span>
        <span class="w-doc-meta">Sheet</span>
        <span class="w-doc-arrow">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M7 17l10-10M7 7h10v10"/></svg>
        </span>
      </a>
    </div>
  </div>
</div>

</body>
</html>
```
