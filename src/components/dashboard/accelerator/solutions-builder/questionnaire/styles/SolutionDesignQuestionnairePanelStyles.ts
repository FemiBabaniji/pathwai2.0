export const portalBuilderQuestionnairePanelStyles = String.raw`
.bfnq-root .sources-table {
    min-height: 0;
    overflow: auto;
    border-top: 1px solid rgba(0,0,0,0.07);
  }

.bfnq-root .minimize-card {
    max-width: 720px;
    padding: 18px 0 0;
    border-top: 1px solid rgba(0,0,0,0.07);
  }

.bfnq-root .minimize-card h3 {
    margin: 0 0 4px;
    color: #1A1A19;
    font-size: 14px;
    font-weight: 600;
  }

.bfnq-root .minimize-card p {
    margin: 0 0 14px;
    color: #6B6A65;
    font-size: 12.5px;
  }

.bfnq-root .minimize-row {
    display: grid;
    grid-template-columns: 18px minmax(0,1fr) auto;
    align-items: center;
    gap: 10px;
    padding: 10px 0;
    border-top: 1px solid rgba(0,0,0,0.05);
    color: #1A1A19;
    font-size: 13px;
  }

.bfnq-root .min-check {
    width: 14px;
    height: 14px;
    border: 1px solid rgba(0,0,0,0.2);
    border-radius: 3px;
  }

.bfnq-root .min-check.checked {
    background: #1A1A19;
    border-color: #1A1A19;
  }
`;
