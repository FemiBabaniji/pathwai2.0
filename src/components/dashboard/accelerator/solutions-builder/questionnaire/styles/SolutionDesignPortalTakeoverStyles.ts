export const solutionDesignPortalTakeoverStyles = String.raw`
.bfnq-root.is-previewing {
    min-height: 100vh;
    background: #F7F7F4;
  }

.bfnq-root .portal-takeover {
    position: fixed;
    inset: 0;
    z-index: 60;
    display: grid;
    grid-template-columns: 236px minmax(0, 1fr);
    width: 100vw;
    height: 100vh;
    overflow: hidden;
    background: #F7F7F4;
    color: #1A1A19;
  }

.bfnq-root .portal-takeover-sidebar {
    display: flex;
    height: 100vh;
    min-height: 0;
    flex-direction: column;
    overflow: auto;
    border-right: 1px solid rgba(0,0,0,0.07);
    background: #FFFFFF;
    padding: 24px 18px 78px;
  }

.bfnq-root .portal-takeover-brand {
    min-height: 34px;
    border-bottom: 1px solid rgba(0,0,0,0.07);
    font-size: 15px;
    font-weight: 650;
  }

.bfnq-root .portal-takeover-nav {
    display: grid;
    gap: 6px;
    margin-top: 24px;
    color: #6B6A65;
    font-size: 13px;
  }

.bfnq-root .portal-takeover-nav button {
    border-radius: 8px;
    border: 0;
    background: transparent;
    padding: 9px 10px;
    color: inherit;
    text-align: left;
  }

.bfnq-root .portal-takeover-nav .active {
    background: #F2F1ED;
    color: #1A1A19;
    font-weight: 600;
  }

.bfnq-root .portal-takeover-nav button:disabled {
    cursor: default;
    opacity: 0.42;
  }

.bfnq-root .portal-takeover-profile {
    display: grid;
    gap: 2px;
    margin-top: auto;
    padding-top: 16px;
    color: #1A1A19;
    font-size: 13px;
  }

.bfnq-root .portal-takeover-profile span:not(.portal-takeover-avatar) {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

.bfnq-root .portal-takeover-profile small {
    color: #6B6A65;
    font-size: 12px;
  }

.bfnq-root .portal-takeover-avatar {
    display: grid;
    width: 38px;
    height: 38px;
    margin-bottom: 8px;
    place-items: center;
    border-radius: 999px;
    background: #F2F1ED;
    color: #1A1A19;
    font-size: 12px;
    font-weight: 650;
  }

.bfnq-root .portal-takeover-main {
    min-width: 0;
    height: 100vh;
    overflow: auto;
    padding: 34px clamp(24px, 4vw, 56px) 72px;
    background: #F7F7F4;
  }

.bfnq-root .portal-takeover.has-widget-detail .portal-takeover-main {
    padding-right: clamp(26px, 3vw, 40px);
    padding-left: clamp(26px, 3vw, 40px);
  }

.bfnq-root .portal-takeover-topbar {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 24px;
  }

.bfnq-root .portal-takeover-kicker {
    margin-bottom: 8px;
    color: #8E8B83;
    font-size: 12px;
    font-weight: 600;
    letter-spacing: 0.06em;
    text-transform: uppercase;
  }

.bfnq-root .portal-takeover h1 {
    max-width: 900px;
    margin: 0;
    font-size: clamp(30px, 4vw, 48px);
    font-weight: 650;
    letter-spacing: -0.025em;
    line-height: 1.05;
  }

.bfnq-root .portal-takeover-route-back {
    display: inline-flex;
    margin: 0 0 10px;
    border: 0;
    background: transparent;
    padding: 0;
    color: #6B6A65;
    font-size: 13px;
    font-weight: 600;
  }

.bfnq-root .portal-takeover-route-back:hover {
    color: #1A1A19;
  }

.bfnq-root .portal-takeover-route-subtitle {
    max-width: 680px;
    margin: 14px 0 34px;
    color: #6B6A65;
    font-size: 15px;
    line-height: 1.6;
  }

.bfnq-root .portal-takeover-subtitle {
    margin: 14px 0 32px;
    color: #6B6A65;
    font-size: 15px;
    line-height: 1.6;
  }

.bfnq-root .portal-takeover-back {
    position: fixed;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip: rect(0 0 0 0);
    white-space: nowrap;
  }

.bfnq-root .portal-takeover-grid {
    display: grid;
    grid-template-columns: repeat(12, minmax(0, 1fr));
    gap: 16px;
    min-width: 0;
  }

.bfnq-root .portal-takeover-workspace-shell {
    display: grid;
    width: 100%;
    max-width: none;
    margin: 0;
  }

.bfnq-root .portal-takeover-card {
    display: flex;
    min-height: 168px;
    min-width: 0;
    flex-direction: column;
    border: 1px solid rgba(0,0,0,0.06);
    border-radius: 14px;
    background: #FFFFFF;
    padding: 18px;
    box-shadow: 0 1px 1px rgba(0,0,0,0.03);
  }

.bfnq-root .portal-takeover-card.is-feature {
    display: grid;
    grid-template-columns: 72px minmax(0, 1fr);
    gap: 22px;
    min-height: 188px;
  }

.bfnq-root .portal-takeover-card.span-12 {
    grid-column: span 12;
  }

.bfnq-root .portal-takeover-card.span-6 {
    grid-column: span 6;
  }

.bfnq-root .portal-takeover-card.span-4 {
    grid-column: span 4;
  }

.bfnq-root .portal-takeover-card-icon {
    display: grid;
    width: 36px;
    height: 36px;
    margin-bottom: 16px;
    place-items: center;
    border-radius: 11px;
    background: #F2F1ED;
    color: #46443E;
  }

.bfnq-root .portal-takeover-feature-avatar {
    display: grid;
    width: 72px;
    height: 72px;
    place-items: center;
    border-radius: 999px;
    background: #F2F1ED;
    color: #1A1A19;
    font-size: 18px;
    font-weight: 700;
  }

.bfnq-root .portal-takeover-card-label {
    margin-bottom: 10px;
    color: #8E8B83;
    font-size: 11px;
    font-weight: 650;
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }

.bfnq-root .portal-takeover-card h2 {
    margin: 0;
    color: #1A1A19;
    font-size: 20px;
    font-weight: 650;
    letter-spacing: -0.01em;
    line-height: 1.2;
  }

.bfnq-root .portal-takeover-card p {
    max-width: 64ch;
    margin: 10px 0 0;
    color: #6B6A65;
    font-size: 13.5px;
    line-height: 1.55;
  }

.bfnq-root .portal-takeover-chip-row {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-top: 18px;
  }

.bfnq-root .portal-takeover-chip {
    border-radius: 999px;
    background: #F2F1ED;
    padding: 6px 10px;
    color: #46443E;
    font-size: 12px;
    font-weight: 600;
  }

.bfnq-root .portal-takeover-row-list {
    display: grid;
    gap: 10px;
    margin-top: auto;
    padding-top: 22px;
  }

.bfnq-root .portal-takeover-data-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    border-top: 1px solid rgba(0,0,0,0.06);
    padding-top: 10px;
    color: #8E8B83;
    font-size: 12.5px;
  }

.bfnq-root .portal-takeover-data-row strong {
    min-width: 0;
    color: #1A1A19;
    font-weight: 600;
    text-align: right;
  }

.bfnq-root .portal-takeover-empty {
    border: 1px dashed rgba(0,0,0,0.14);
    border-radius: 16px;
    background: #FFFFFF;
    padding: 32px;
    color: #6B6A65;
  }

@media (max-width: 560px) {
    .bfnq-root .portal-takeover {
      grid-template-columns: minmax(0, 1fr);
    }
    .bfnq-root .portal-takeover-sidebar {
      min-height: auto;
      border-right: 0;
      border-bottom: 1px solid rgba(0,0,0,0.07);
    }
    .bfnq-root .portal-takeover-nav {
      grid-template-columns: repeat(4, minmax(0, 1fr));
    }
    .bfnq-root .portal-takeover-profile {
      display: none;
    }
    .bfnq-root .portal-takeover-card.span-4,
    .bfnq-root .portal-takeover-card.span-6 {
      grid-column: span 12;
    }
  }

`;
