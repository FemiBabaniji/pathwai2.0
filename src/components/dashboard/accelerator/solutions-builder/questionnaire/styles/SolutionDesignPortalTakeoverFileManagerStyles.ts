export const solutionDesignPortalTakeoverFileManagerStyles = String.raw`
.bfnq-root .portal-takeover-documents-layout {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    align-items: start;
    gap: 32px;
    width: 100%;
  }

.bfnq-root .portal-takeover-documents-surface {
    min-width: 0;
  }

.bfnq-root .portal-takeover-documents-header {
    display: grid;
    gap: 8px;
    border-bottom: 1px solid rgba(0,0,0,0.08);
    padding-bottom: 18px;
  }

.bfnq-root .portal-takeover-documents-header h2 {
    margin: 0;
    color: #1A1A19;
    font-size: clamp(24px, 2.4vw, 34px);
    font-weight: 650;
    letter-spacing: -0.025em;
    line-height: 1.08;
  }

.bfnq-root .portal-takeover-documents-header p {
    margin: 0;
    color: #6B6A65;
    font-size: 13px;
    line-height: 1.55;
  }

.bfnq-root .portal-takeover-documents-surface [style*="max-width: 720"] {
    max-width: none !important;
    justify-content: start !important;
    grid-template-columns: repeat(auto-fit, minmax(190px, 216px)) !important;
  }

.bfnq-root .portal-takeover-documents-surface [class*="rounded-[22px]"] {
    max-width: 720px;
  }

.bfnq-root .portal-takeover-detail.is-documents .portal-takeover-mapping-panel {
    position: static;
    max-width: 760px;
    border-top: 1px solid rgba(0,0,0,0.08);
    border-left: 0;
    padding: 22px 0 0;
  }

.bfnq-root .portal-takeover-file-manager {
    display: grid;
    gap: 14px;
  }

.bfnq-root .portal-takeover-file-toolbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    border: 1px solid rgba(0,0,0,0.08);
    border-radius: 999px;
    padding: 9px 12px;
    color: #8E8B83;
    font-size: 12px;
  }

.bfnq-root .portal-takeover-file-toolbar label {
    min-width: 0;
    flex: 1;
  }

.bfnq-root .portal-takeover-file-toolbar strong {
    color: #46443E;
    font-weight: 600;
  }

.bfnq-root .portal-takeover-file-toolbar input {
    min-width: 0;
    flex: 1;
    border: 0;
    background: transparent;
    color: #1A1A19;
    font: inherit;
    outline: none;
  }

.bfnq-root .portal-takeover-file-toolbar input::placeholder {
    color: #8E8B83;
  }

.bfnq-root .portal-takeover-file-tabs {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }

.bfnq-root .portal-takeover-file-tabs button {
    border: 1px solid rgba(0,0,0,0.08);
    border-radius: 999px;
    background: transparent;
    padding: 5px 9px;
    color: #6B6A65;
    font-size: 11.5px;
    font-weight: 600;
  }

.bfnq-root .portal-takeover-file-tabs button[aria-pressed="true"] {
    background: #F2F1ED;
    color: #1A1A19;
  }

.bfnq-root .portal-takeover-file-tabs span {
    margin-left: 4px;
    color: #8E8B83;
  }

.bfnq-root .portal-takeover-file-shell {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(190px, 230px);
    gap: 26px;
    align-items: start;
  }

.bfnq-root .portal-takeover-file-list {
    display: grid;
    border-top: 1px solid rgba(0,0,0,0.08);
  }

.bfnq-root .portal-takeover-file-head,
.bfnq-root .portal-takeover-file-row {
    display: grid;
    grid-template-columns: 2px 32px minmax(0, 1fr) 100px 72px 74px 54px;
    gap: 12px;
    align-items: center;
  }

.bfnq-root .portal-takeover-file-head {
    padding: 0 0 9px;
    color: #8E8B83;
    font-size: 10.5px;
    font-weight: 650;
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }

.bfnq-root .portal-takeover-file-head span:first-child {
    grid-column: 3;
  }

.bfnq-root .portal-takeover-file-row {
    border-bottom: 1px solid rgba(0,0,0,0.06);
    padding: 10px 0;
    color: #1A1A19;
    font-size: 12.5px;
    cursor: pointer;
  }

.bfnq-root .portal-takeover-file-row.selected {
    background: linear-gradient(90deg, rgba(242,241,237,0.86), rgba(242,241,237,0));
  }

.bfnq-root .portal-takeover-file-row.selected::before {
    content: "";
    width: 2px;
    height: 28px;
    border-radius: 999px;
    background: #1A1A19;
  }

.bfnq-root .portal-takeover-file-row:not(.selected)::before {
    content: "";
    width: 2px;
  }

.bfnq-root .portal-takeover-file-icon {
    display: grid;
    width: 28px;
    height: 28px;
    place-items: center;
    border-radius: 7px;
    background: #F2F1ED;
    color: #6B6A65;
    font-size: 10.5px;
    font-weight: 650;
  }

.bfnq-root .portal-takeover-file-name {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

.bfnq-root .portal-takeover-file-row small,
.bfnq-root .portal-takeover-file-row em {
    color: #8E8B83;
    font-size: 11.5px;
    font-style: normal;
  }

.bfnq-root .portal-takeover-file-row button,
.bfnq-root .portal-takeover-file-inspector button {
    border: 1px solid rgba(0,0,0,0.08);
    border-radius: 999px;
    background: #FFFFFF;
    padding: 4px 0;
    color: #46443E;
    font-size: 11.5px;
    font-weight: 600;
  }

.bfnq-root .portal-takeover-file-empty {
    border-bottom: 1px solid rgba(0,0,0,0.06);
    padding: 18px 0;
    color: #8E8B83;
    font-size: 12.5px;
  }

.bfnq-root .portal-takeover-file-inspector {
    display: grid;
    align-self: start;
    gap: 12px;
    border-left: 1px solid rgba(0,0,0,0.08);
    padding-left: 22px;
  }

.bfnq-root .portal-takeover-file-inspector > strong {
    color: #1A1A19;
    font-size: 15px;
    line-height: 1.3;
  }

.bfnq-root .portal-takeover-file-inspector dl {
    display: grid;
    gap: 8px;
    margin: 0;
  }

.bfnq-root .portal-takeover-file-inspector dl div {
    display: grid;
    grid-template-columns: 62px minmax(0, 1fr);
    gap: 10px;
    color: #6B6A65;
    font-size: 12px;
  }

.bfnq-root .portal-takeover-file-inspector dt,
.bfnq-root .portal-takeover-file-inspector dd {
    margin: 0;
  }

.bfnq-root .portal-takeover-file-inspector dd {
    color: #1A1A19;
    font-weight: 600;
  }

.bfnq-root .portal-takeover-file-lower {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 28px;
    border-top: 1px solid rgba(0,0,0,0.08);
    padding-top: 20px;
  }

.bfnq-root .portal-takeover-file-lower section {
    display: grid;
    gap: 8px;
  }

.bfnq-root .portal-takeover-file-folder,
.bfnq-root .portal-takeover-file-activity {
    display: flex;
    justify-content: space-between;
    gap: 16px;
    border-bottom: 1px solid rgba(0,0,0,0.06);
    padding: 8px 0;
    color: #6B6A65;
    font-size: 12px;
  }

.bfnq-root .portal-takeover-file-folder strong,
.bfnq-root .portal-takeover-file-activity strong {
    color: #1A1A19;
    font-weight: 600;
  }

@media (max-width: 920px) {
    .bfnq-root .portal-takeover-documents-layout {
      grid-template-columns: minmax(0, 1fr);
    }

    .bfnq-root .portal-takeover-file-shell,
    .bfnq-root .portal-takeover-file-lower {
      grid-template-columns: minmax(0, 1fr);
    }

    .bfnq-root .portal-takeover-file-inspector {
      border-top: 1px solid rgba(0,0,0,0.08);
      border-left: 0;
      padding: 18px 0 0;
    }
  }
`;
