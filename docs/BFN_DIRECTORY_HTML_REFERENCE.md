# BFN Directory HTML Reference

This file preserves the user-provided directory redesign reference for implementation work.

Implementation note: use this as the structural and visual reference while keeping the existing live member directory systems working, including inference-backed search, exports, profile selection, and tenant-aware routing.

## Canonical Source

The full HTML reference is mirrored in [BFN_DIRECTORY_HTML_REFERENCE_SOURCE.html](/Users/femiade/CoArray/docs/BFN_DIRECTORY_HTML_REFERENCE_SOURCE.html).

## Reference Summary

- Shared accelerator shell with a compact, minimal left sidebar
- Thin sticky top bar with breadcrumb and small utility actions
- Editorial page intro with one title and one quiet subtitle
- AI-first search surface with:
  - AI / keyword mode toggle
  - suggestion chips
  - active query strip
- Quiet scope bar with:
  - all members
  - smart matches
  - pilot-ready
  - recently active
- Single table-first result view
- Right-side profile drawer instead of inline detail rail
- Near-white surfaces, ink text, subtle lines, and a restrained blue-violet accent

## Key Reference Excerpts

### Scope Tabs

```css
.scope-tab { padding: 5px 11px; font-size: 12.5px; color: var(--ink-2); background: transparent; border: none; border-radius: 4px; font-weight: 450; display: inline-flex; align-items: center; gap: 6px; }
.scope-tab.active { background: var(--surface); color: var(--ink); font-weight: 500; box-shadow: 0 0 0 0.5px var(--line-2); }
.scope-tab .ct { font-size: 11px; color: var(--ink-3); font-variant-numeric: tabular-nums; }
.scope-tab.active .ct { color: var(--ink-2); }
```

### Smart Match Row Highlight

```css
.match-why {
  display: inline-flex; align-items: center; gap: 6px;
  margin-top: 6px; font-size: 11.5px; color: var(--magic);
  background: var(--magic-soft); padding: 3px 8px;
  border-radius: 4px; max-width: 100%;
}
.match-why svg { width: 10px; height: 10px; flex-shrink: 0; }
.match-why .why-text { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
```

```js
const whyRow = (aiActive && m.why)
  ? `<div class="match-why">
       <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3l1.5 4.5L18 9l-4.5 1.5L12 15l-1.5-4.5L6 9l4.5-1.5L12 3z"/></svg>
       <span class="why-text">${m.why}</span>
     </div>`
  : '';
```

### Smart Match Score Column

```js
if (aiActive) {
  rankCol.innerHTML = `<span style="display:inline-flex;align-items:center;gap:4px;color:var(--magic);"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:10px;height:10px;"><path d="M12 3l1.5 4.5L18 9l-4.5 1.5L12 15l-1.5-4.5L6 9l4.5-1.5L12 3z"/></svg>Match</span>`;
}
```

## Visual Direction

- Background: `#FBFBFA`
- Surface: `#FFFFFF`
- Surface alt: `#F6F5F2`
- Hover: `#F1F0EC`
- Primary text: `#1B1B18`
- Secondary text: `#46443E`
- Tertiary text: `#87857C`
- Divider: `rgba(27, 27, 24, 0.08)`
- Accent: `#5B3FCC`
