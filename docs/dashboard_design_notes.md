## Dashboard Sidebar Alignment Notes

1. **Icon treatment** – `designdashboard.png` uses a bespoke icon system with simplified glyphs (rounded strokes, monochrome, no emoji). Our implementation currently relies on emoji-like placeholders ("🏠", "👥", etc.) which are too heavy and inconsistent. Instead of inventing a custom glyph set, use a modern icon library such as `Lucide`, `Feather`, or `Radix Icons` that provides thin, 2026-friendly glyphs. These libraries keep stroke weights consistent, match the “high-design” tone, and can be sized to the compact circles shown in the mock.
2. **Tone & contrast** – The sidebar background is a flat grey strip that contrasts with the white page. There are no borders or rounded cards around it, so the icons and sections float on a matte surface. Our current component is pill-shaped with borders/shadows; it needs to become a rectangular grey panel with subtle grouped spacing to match.
3. **Spacing and rhythm** – The reference sidebar sits flush against the viewport with tight 10–12px gutters between icon buttons and clear separation for each section (Main/Apps/Preferences) without extra wrappers. Cards on the right align flush with the inner panel and use uniform gutters (roughly 16px) between both rows and columns; update our grid gaps, padding, and card heights accordingly.

2. **Layout spacing** – Sidebar is very compact vertically with light separators between sections. Ensure group headers (“Apps”, “Preferences”) and the floating action button spacing match that rhythm.

3. **Active state and card size** – Active item should appear with a pill background and icon-only silhouette, not the blocky boxes we currently render.

4. **Next step** – After we normalize the sidebar, document the cards/grid layout for the “All Cases” section before building actual dashboards.
