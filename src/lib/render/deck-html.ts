import { buildPitchDeck } from "@/lib/render/deck";
import type { ComputedDeck, ComputedRender, DeckSlide } from "@/types/render";

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function renderList(items: string[], className: string, tag: "ul" | "ol" = "ul") {
  if (items.length === 0) return "";
  const body = items.map((item) => `<li>${escapeHtml(item)}</li>`).join("");
  return `<${tag} class="${className}">${body}</${tag}>`;
}

function renderSlide(slide: DeckSlide, index: number, total: number) {
  const evidence = slide.evidence.length
    ? `<div class="slide-panel">
        <div class="panel-label">Evidence</div>
        ${renderList(slide.evidence, "evidence-list")}
      </div>`
    : "";

  const bullets = slide.bullets.length
    ? `<div class="slide-panel">
        <div class="panel-label">Key points</div>
        ${renderList(slide.bullets, "bullet-list")}
      </div>`
    : "";

  const notes = slide.speakerNotes.length
    ? `<details class="speaker-notes">
        <summary>Speaker notes</summary>
        ${renderList(slide.speakerNotes, "notes-list")}
      </details>`
    : "";

  return `<section class="slide slide-${slide.layout}" data-kind="${slide.kind}">
    <div class="slide-meta">
      <span>${index + 1}</span>
      <span>${total}</span>
    </div>
    ${slide.kicker ? `<div class="slide-kicker">${escapeHtml(slide.kicker)}</div>` : ""}
    <h2 class="slide-title">${escapeHtml(slide.title)}</h2>
    ${slide.headline ? `<p class="slide-headline">${escapeHtml(slide.headline)}</p>` : ""}
    <div class="slide-body">
      ${bullets}
      ${evidence}
    </div>
    ${notes}
  </section>`;
}

export function renderPitchDeckHtml(deck: ComputedDeck) {
  const warningBanner = deck.quality.warnings.length
    ? `<aside class="warning-banner">${escapeHtml(`${deck.quality.warnings.length} deck QA warning(s) detected.`)}</aside>`
    : "";

  return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${escapeHtml(deck.title)}</title>
    <style>
      :root {
        color-scheme: light;
        --bg: #f3efe6;
        --paper: #fffdf8;
        --ink: #171717;
        --muted: #6b6a66;
        --edge: #d7cfbf;
        --accent: #8e5c2d;
        --accent-soft: #efe2d0;
      }
      * { box-sizing: border-box; }
      body {
        margin: 0;
        font-family: Georgia, "Times New Roman", serif;
        background:
          radial-gradient(circle at top left, rgba(142, 92, 45, 0.12), transparent 30%),
          linear-gradient(180deg, #f7f1e6 0%, var(--bg) 100%);
        color: var(--ink);
      }
      .deck-shell {
        max-width: 1440px;
        margin: 0 auto;
        padding: 32px 20px 56px;
      }
      .deck-header {
        margin-bottom: 24px;
        padding: 20px 24px;
        border: 1px solid var(--edge);
        background: rgba(255, 253, 248, 0.88);
        backdrop-filter: blur(8px);
      }
      .deck-header h1 {
        margin: 0;
        font-size: clamp(32px, 5vw, 56px);
        line-height: 0.95;
        letter-spacing: -0.03em;
      }
      .deck-header p {
        margin: 10px 0 0;
        color: var(--muted);
        font-size: 16px;
      }
      .warning-banner {
        margin: 16px 0 0;
        padding: 10px 12px;
        border-left: 3px solid #b74d1a;
        background: #fff1e8;
        color: #7c2d12;
        font-size: 13px;
      }
      .slide-grid {
        display: grid;
        gap: 24px;
      }
      .slide {
        min-height: 810px;
        padding: 32px;
        border: 1px solid var(--edge);
        background: var(--paper);
        box-shadow: 0 24px 60px rgba(57, 43, 24, 0.08);
        display: flex;
        flex-direction: column;
      }
      .slide-meta {
        display: flex;
        justify-content: space-between;
        color: var(--muted);
        font: 12px/1.2 ui-monospace, SFMono-Regular, Menlo, monospace;
        margin-bottom: 28px;
      }
      .slide-kicker {
        text-transform: uppercase;
        letter-spacing: 0.18em;
        font: 11px/1.2 ui-monospace, SFMono-Regular, Menlo, monospace;
        color: var(--accent);
        margin-bottom: 12px;
      }
      .slide-title {
        margin: 0;
        font-size: clamp(28px, 4vw, 54px);
        line-height: 0.98;
        max-width: 12ch;
      }
      .slide-headline {
        margin: 16px 0 0;
        max-width: 40rem;
        color: var(--muted);
        font-size: 19px;
        line-height: 1.5;
      }
      .slide-body {
        margin-top: 28px;
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 20px;
        flex: 1;
        align-items: start;
      }
      .slide-cover .slide-body,
      .slide-headline .slide-body {
        grid-template-columns: minmax(0, 1fr);
      }
      .slide-panel {
        padding: 18px;
        border: 1px solid var(--edge);
        background: linear-gradient(180deg, #fff 0%, var(--accent-soft) 140%);
      }
      .panel-label {
        margin-bottom: 10px;
        color: var(--muted);
        font: 11px/1.2 ui-monospace, SFMono-Regular, Menlo, monospace;
        letter-spacing: 0.14em;
        text-transform: uppercase;
      }
      .bullet-list, .evidence-list, .notes-list {
        margin: 0;
        padding-left: 18px;
      }
      .bullet-list li, .evidence-list li, .notes-list li {
        margin: 0 0 10px;
        line-height: 1.45;
      }
      .speaker-notes {
        margin-top: auto;
        padding-top: 16px;
        color: var(--muted);
        font-size: 13px;
      }
      .speaker-notes summary {
        cursor: pointer;
      }
      @media (max-width: 900px) {
        .deck-shell { padding: 16px 12px 36px; }
        .slide { min-height: auto; padding: 20px; }
        .slide-body { grid-template-columns: minmax(0, 1fr); }
      }
      @media print {
        body { background: #fff; }
        .deck-shell { max-width: none; padding: 0; }
        .deck-header { border: none; padding: 0 0 16px; }
        .slide {
          box-shadow: none;
          page-break-after: always;
          min-height: 100vh;
        }
      }
    </style>
  </head>
  <body>
    <main class="deck-shell">
      <header class="deck-header">
        <h1>${escapeHtml(deck.title)}</h1>
        ${deck.subtitle ? `<p>${escapeHtml(deck.subtitle)}</p>` : ""}
        <p>${escapeHtml(`Estimated read time: ${deck.quality.estimatedReadingMinutes} min`)}</p>
        ${warningBanner}
      </header>
      <div class="slide-grid">
        ${deck.slides.map((slide, index) => renderSlide(slide, index, deck.slides.length)).join("")}
      </div>
    </main>
  </body>
</html>`;
}

export function computePitchDeckArtifacts(render: ComputedRender) {
  const deck = render.deck ?? buildPitchDeck(render);
  return {
    deck,
    html: renderPitchDeckHtml(deck),
  };
}
