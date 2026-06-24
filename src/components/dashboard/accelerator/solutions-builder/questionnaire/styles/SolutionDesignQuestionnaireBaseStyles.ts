export const portalBuilderQuestionnaireBaseStyles = String.raw`
.bfnq-root.portal-builder-questionnaire {
    --bg: #FCFCFB;
    background: #FCFCFB;
    font-size: 13px;
    line-height: 1.5;
    overflow: hidden;
  }

.bfnq-root .block {
    border-radius: 8px;
    border: 1px solid rgba(0,0,0,0.07);
    padding: 14px 16px;
    margin-bottom: 8px;
    box-shadow: none;
  }

.bfnq-root .block:hover,
  .bfnq-root .block.selected {
    border-color: rgba(0,0,0,0.14);
    background: #FFFFFF;
    box-shadow: none;
  }

.bfnq-root .block-head {
    grid-template-columns: 30px minmax(0, 1fr) auto;
    gap: 12px;
  }

.bfnq-root .block-type-icon {
    width: 30px;
    height: 30px;
    border-radius: 7px;
  }

.bfnq-root .block-label {
    font-size: 13px;
    font-weight: 500;
    line-height: 1.45;
  }

.bfnq-root .block-help {
    margin-top: 2px;
    font-size: 12px;
    line-height: 1.45;
    color: #9A9893;
  }

.bfnq-root .block-meta-row {
    gap: 6px;
    margin-top: 7px;
  }

.bfnq-root .sync-pill {
    padding: 2px 7px;
    border-color: rgba(0,0,0,0.07);
    background: #F2F1ED;
    font-size: 10.5px;
    font-weight: 500;
    color: #6B6A65;
  }

.bfnq-root .block-input {
    margin-left: 42px;
    margin-top: 10px;
  }

.bfnq-root .options-list {
    display: grid;
    gap: 4px;
  }

.bfnq-root .question-field {
    border-radius: 7px;
  }

.bfnq-root .question-field summary {
    list-style: none;
    cursor: pointer;
  }

.bfnq-root .question-field summary::-webkit-details-marker {
    display: none;
  }

.bfnq-root .question-field[open] summary {
    border-color: rgba(0,0,0,0.12);
    background: #FFFFFF;
  }

.bfnq-root .option-row {
    display: flex;
    align-items: center;
    gap: 9px;
    border-radius: 6px;
    padding: 7px 9px;
    font-size: 12.5px;
    background: #FCFCFB;
  }

.bfnq-root .questionnaire-tabs {
    display: flex;
    align-items: center;
    justify-content: space-between;
    border-bottom: 1px solid rgba(0,0,0,0.07);
  }

.bfnq-root .tabs-left {
    display: flex;
    align-items: center;
    gap: 4px;
  }

.bfnq-root .panel-title {
    margin: 12px 0 4px;
    color: #1A1A19;
    font-size: 17px;
    font-weight: 600;
    letter-spacing: -0.005em;
  }

.bfnq-root .panel-desc {
    max-width: 640px;
    margin: 0;
    color: #6B6A65;
    font-size: 13px;
    line-height: 1.55;
  }

.bfnq-root .question-meta-search {
    margin-left: auto;
  }

.bfnq-root .question-meta-search + .ready {
    margin-left: 16px;
  }

.bfnq-root .mock-tag {
    padding: 3px 9px;
    border: 1px solid rgba(0,0,0,0.07);
    border-radius: 999px;
    background: #FFFFFF;
  }

.bfnq-root .muted {
    color: #9A9893;
  }

.bfnq-root .pm-pill {
    padding: 2px 7px;
    border: 1px solid rgba(0,0,0,0.07);
    border-radius: 4px;
    background: #F2F1ED;
  }

.bfnq-root .pm-pill.req {
    background: #FAEEDA;
    color: #BA7517;
  }

.bfnq-root .builder-panel {
    flex: 1 1 auto;
    min-height: 0;
    overflow: auto;
  }

.bfnq-root .source-table-head,
  .bfnq-root .source-table-row {
    display: grid;
    grid-template-columns: minmax(0,1fr) 120px 120px 130px;
    align-items: center;
    gap: 18px;
    padding: 11px 8px;
    border-bottom: 1px solid rgba(0,0,0,0.07);
  }

.bfnq-root .source-table-head {
    color: #9A9893;
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    font-size: 10.5px;
    font-weight: 600;
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }

.bfnq-root .source-table-row {
    width: 100%;
    border-left: 0;
    border-right: 0;
    border-top: 0;
    background: transparent;
    text-align: left;
  }

.bfnq-root .source-table-row:hover,
  .bfnq-root .source-table-row.selected {
    background: #FFFFFF;
  }

.bfnq-root .source-table-row strong {
    display: block;
    color: #1A1A19;
    font-size: 13px;
  }

.bfnq-root .source-table-row small {
    display: block;
    color: #9A9893;
    font-size: 12px;
  }
`;
