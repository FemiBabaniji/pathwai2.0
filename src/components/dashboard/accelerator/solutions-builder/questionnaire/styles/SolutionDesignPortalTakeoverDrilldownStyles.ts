export const solutionDesignPortalTakeoverDrilldownStyles = String.raw`
.bfnq-root .portal-takeover.has-widget-detail {
    grid-template-columns: 236px minmax(0, 1fr);
  }

.bfnq-root .portal-takeover-widget-nav {
    display: grid;
    gap: 6px;
    margin-top: 24px;
    border-top: 1px solid rgba(0,0,0,0.07);
    padding-top: 18px;
  }

.bfnq-root .portal-takeover-widget-nav > div,
.bfnq-root .portal-takeover-detail-label {
    color: #8E8B83;
    font-size: 10.5px;
    font-weight: 650;
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }

.bfnq-root .portal-takeover-widget-nav button {
    display: grid;
    gap: 2px;
    border: 0;
    border-radius: 8px;
    background: transparent;
    padding: 8px 10px;
    color: #46443E;
    text-align: left;
  }

.bfnq-root .portal-takeover-widget-nav button.active,
.bfnq-root .portal-takeover-widget-nav button:hover {
    background: #F2F1ED;
    color: #1A1A19;
  }

.bfnq-root .portal-takeover-widget-nav button span {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: 12.5px;
    font-weight: 600;
  }

.bfnq-root .portal-takeover-card {
    cursor: pointer;
    outline: none;
    transition: border-color 120ms ease, box-shadow 120ms ease, transform 120ms ease;
  }

.bfnq-root .portal-takeover-card:hover,
.bfnq-root .portal-takeover-card:focus-visible {
    border-color: rgba(26,26,25,0.16);
    box-shadow: 0 10px 28px rgba(0,0,0,0.06);
    transform: translateY(-1px);
  }

.bfnq-root .portal-takeover-card.selected {
    border-color: rgba(134,126,108,0.34);
    box-shadow: inset 0 0 0 1px rgba(134,126,108,0.16), 0 8px 22px rgba(0,0,0,0.05);
  }

.bfnq-root .portal-takeover-detail {
    width: 100%;
    min-width: 0;
    margin: 0;
    border: 0;
    border-radius: 0;
    background: transparent;
    box-shadow: none;
  }

.bfnq-root .portal-takeover-detail-body {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(220px, 276px);
    align-items: start;
    gap: clamp(28px, 4vw, 56px);
    width: 100%;
  }

.bfnq-root .portal-takeover-detail-primary {
    display: grid;
    min-width: 0;
    gap: 34px;
  }

.bfnq-root .portal-takeover-workspace-hero {
    display: grid;
    gap: 12px;
    border-bottom: 1px solid rgba(0,0,0,0.08);
    padding-bottom: 28px;
  }

.bfnq-root .portal-takeover-workspace-hero h3 {
    margin: 0;
    color: #1A1A19;
    font-size: clamp(28px, 3vw, 40px);
    font-weight: 650;
    letter-spacing: -0.025em;
    line-height: 1.08;
  }

.bfnq-root .portal-takeover-workspace-hero p,
.bfnq-root .portal-takeover-detail-section p {
    max-width: 68ch;
    margin: 0;
    color: #6B6A65;
    font-size: 14px;
    line-height: 1.65;
  }

.bfnq-root .portal-takeover-detail-section-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 32px 48px;
  }

.bfnq-root .portal-takeover-detail-section {
    display: grid;
    gap: 16px;
    border-top: 1px solid rgba(0,0,0,0.08);
    padding-top: 22px;
  }

.bfnq-root .portal-takeover-detail-section.is-files {
    grid-column: 1 / -1;
  }

.bfnq-root .portal-takeover-detail.is-documents .portal-takeover-detail-body {
    grid-template-columns: minmax(0, 1fr);
  }

.bfnq-root .portal-takeover-detail.is-documents .portal-takeover-mapping-panel {
    position: static;
    max-width: 760px;
    border-top: 1px solid rgba(0,0,0,0.08);
    border-left: 0;
    padding: 22px 0 0;
  }

.bfnq-root .portal-takeover-mapping-panel {
    position: sticky;
    top: 32px;
    display: grid;
    align-self: start;
    gap: 14px;
    border-left: 1px solid rgba(0,0,0,0.10);
    background: transparent;
    padding: 2px 0 4px 22px;
    opacity: 0.82;
  }

.bfnq-root .portal-takeover-mapping-summary {
    display: grid;
    gap: 6px;
    border: 0;
    background: transparent;
    padding: 0;
  }

.bfnq-root .portal-takeover-mapping-summary strong {
    color: #6B6A65;
    font-size: 12px;
    font-weight: 600;
  }

.bfnq-root .portal-takeover-mapping-fields {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }

.bfnq-root .portal-takeover-mapping-fields span {
    border-radius: 999px;
    border: 1px solid rgba(0,0,0,0.07);
    background: transparent;
    padding: 4px 8px;
    color: #6B6A65;
    font-size: 11px;
    font-weight: 600;
  }

.bfnq-root .portal-takeover-workspace-callout {
    display: grid;
    gap: 5px;
    max-width: 720px;
    margin-top: 8px;
    border-left: 2px solid #1A1A19;
    background: rgba(255,255,255,0.48);
    padding: 12px 0 12px 14px;
  }

.bfnq-root .portal-takeover-workspace-callout span {
    color: #8E8B83;
    font-size: 10.5px;
    font-weight: 650;
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }

.bfnq-root .portal-takeover-workspace-callout strong {
    color: #1A1A19;
    font-size: 15px;
    font-weight: 650;
  }

.bfnq-root .portal-takeover-detail-highlights {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }

.bfnq-root .portal-takeover-detail-highlights span {
    border-radius: 999px;
    background: #F2F1ED;
    padding: 5px 9px;
    color: #46443E;
    font-size: 12px;
    font-weight: 600;
  }

.bfnq-root .portal-takeover-detail-line span {
    color: #8E8B83;
  }

.bfnq-root .portal-takeover-detail-list {
    display: grid;
    gap: 8px;
  }

.bfnq-root .portal-takeover-detail-list.is-pills {
    display: flex;
    flex-wrap: wrap;
  }

.bfnq-root .portal-takeover-detail-line {
    display: grid;
    grid-template-columns: minmax(88px, 0.7fr) minmax(0, 1fr);
    gap: 12px;
    font-size: 12px;
  }

.bfnq-root .portal-takeover-detail-line strong {
    min-width: 0;
    overflow: hidden;
    color: #1A1A19;
    font-weight: 600;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

@media (max-width: 920px) {
    .bfnq-root .portal-takeover-detail-body,
    .bfnq-root .portal-takeover-detail-section-grid {
      grid-template-columns: minmax(0, 1fr);
    }

    .bfnq-root .portal-takeover-mapping-panel {
      position: static;
      border-top: 1px solid rgba(0,0,0,0.07);
      border-left: 0;
      padding: 22px 0 0;
    }
  }

`;
