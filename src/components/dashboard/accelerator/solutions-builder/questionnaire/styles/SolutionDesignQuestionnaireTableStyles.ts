export const portalBuilderQuestionnaireTableStyles = String.raw`
.bfnq-root .sec-head {
    display: flex;
    align-items: center;
    gap: 12px;
    flex: 0 0 auto;
    margin: 0 0 12px;
    padding-bottom: 9px;
  }

.bfnq-root .sec-head h2 {
    font-size: 13px;
    font-weight: 500;
  }

.bfnq-root .sec-head .meta {
    margin-left: auto;
    font-size: 12px;
    color: #9A9893;
  }

.bfnq-root .question-search {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    height: 30px;
    min-width: 240px;
    padding: 0 10px;
    border: 1px solid rgba(0,0,0,0.07);
    border-radius: 7px;
    background: #FFFFFF;
    color: #9A9893;
    font-family: -apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", sans-serif;
  }

.bfnq-root .question-search input {
    width: 100%;
    border: 0;
    outline: 0;
    background: transparent;
    color: #1A1A19;
    font-size: 12.5px;
  }

.bfnq-root .question-meta-search .question-search {
    width: 280px;
  }

.bfnq-root .questionnaire-workspace {
    display: grid;
    flex: 1 1 auto;
    grid-template-columns: minmax(0, 1fr);
    gap: 24px;
    min-height: 0;
  }

.bfnq-root .questionnaire-workspace.has-inspector {
    grid-template-columns: minmax(0, 1fr) 360px;
  }

.bfnq-root .questionnaire-workspace.has-inspector .question-meta-search {
    order: 3;
    flex-basis: 100%;
    margin-left: 0;
  }

.bfnq-root .questionnaire-workspace.has-inspector .question-meta-search .question-search {
    width: min(100%, 320px);
  }

.bfnq-root .questionnaire-workspace.has-inspector .question-meta-search + .ready {
    margin-left: auto;
  }

.bfnq-root .questionnaire-table-column {
    display: flex;
    min-width: 0;
    min-height: 0;
    flex-direction: column;
  }

.bfnq-root .questionnaire-groups {
    flex: 1 1 auto;
    min-height: 0;
    overflow-x: hidden;
    overflow-y: auto;
    overscroll-behavior: contain;
    border-top: 1px solid rgba(0,0,0,0.07);
  }

.bfnq-root .questionnaire-group {
    border-bottom: 1px solid rgba(0,0,0,0.07);
  }

.bfnq-root .questionnaire-group-row {
    display: grid;
    grid-template-columns: 18px 30px minmax(0,1fr) auto auto auto auto;
    align-items: center;
    gap: 14px;
    padding: 14px 8px 14px 4px;
  }

.bfnq-root .questionnaire-group-row.no-icon {
    grid-template-columns: 18px minmax(0,1fr) auto auto auto auto;
  }

.bfnq-root .questionnaire-group-row:hover,
  .bfnq-root .questionnaire-group.open .questionnaire-group-row {
    background: #FFFFFF;
  }

.bfnq-root .questionnaire-group.open > .questionnaire-group-row > .q-caret {
    transform: rotate(90deg);
    color: #1A1A19;
  }

.bfnq-root .q-caret {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    padding: 0;
    border: 0;
    background: transparent;
    color: #9A9893;
    transition: transform 120ms ease;
  }

.bfnq-root .questionnaire-group-main {
    min-width: 0;
    padding: 0;
    border: 0;
    background: transparent;
    text-align: left;


  }

.bfnq-root .questionnaire-group-name {
    display: block;
    color: #1A1A19;
    font-size: 13.5px;
    font-weight: 600;
  }

.bfnq-root .questionnaire-group-sub {
    display: block;
    margin-top: 1px;
    overflow: hidden;
    color: #9A9893;
    font-size: 12px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

.bfnq-root .group-count,
  .bfnq-root .source-badge,
  .bfnq-root .status-chip {
    white-space: nowrap;
  }

.bfnq-root .group-count {
    color: #6B6A65;
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    font-size: 11.5px;
  }

.bfnq-root .source-badge,
  .bfnq-root .status-chip {
    padding: 2px 8px;
    border: 1px solid rgba(0,0,0,0.07);
    border-radius: 999px;
    background: #F2F1ED;
    color: #6B6A65;
    font-size: 11px;
    font-weight: 600;
  }

.bfnq-root .source-badge.airtable { background: #FAEEDA; color: #BA7517; }

.bfnq-root .source-badge.upload { background: #EEF2F7; color: #314A6D; }

.bfnq-root .source-badge.form { background: #EEEDFE; color: #534AB7; }

.bfnq-root .status-chip {
    background: #E1F5EE;
    color: #1D9E75;
  }

.bfnq-root .status-chip.warn {
    background: #FAEEDA;
    color: #BA7517;
  }

.bfnq-root .questionnaire-group-body {
    padding: 0 0 14px 62px;
  }

.bfnq-root .questionnaire-group-row.no-icon + .questionnaire-group-body {
    padding-left: 40px;
  }

.bfnq-root .question-list-header,
  .bfnq-root .question-row {
    display: grid;
    grid-template-columns: 34px minmax(0,1fr) 132px minmax(160px,220px) 92px 24px;
    align-items: center;
    gap: 12px;
  }

.bfnq-root .question-list-header {
    padding: 8px 8px 8px 0;
    border-bottom: 1px solid rgba(0,0,0,0.07);
    color: #9A9893;
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    font-size: 10.5px;
    font-weight: 600;
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }

.bfnq-root .question-row {
    width: 100%;
    padding: 10px 8px 10px 0;
    border: 0;
    border-bottom: 1px solid rgba(0,0,0,0.04);
    background: transparent;
    text-align: left;
  }

.bfnq-root .question-row:hover,
  .bfnq-root .question-item.open .question-row {
    background: #FFFFFF;
  }

.bfnq-root .question-row.selected {
    box-shadow: inset 2px 0 0 #1A1A19;
  }

.bfnq-root .q-index,
  .bfnq-root .q-type,
  .bfnq-root .q-map {
    overflow: hidden;
    color: #6B6A65;
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    font-size: 11.5px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

.bfnq-root .q-name {
    overflow: hidden;
    color: #1A1A19;
    font-size: 13px;
    font-weight: 500;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

.bfnq-root .q-required {
    color: #9A9893;
    font-size: 11.5px;
  }

.bfnq-root .q-required.req {
    color: #BA7517;
    font-weight: 600;
  }

.bfnq-root .question-item.open .question-row .q-caret {
    transform: rotate(90deg);
  }

.bfnq-root .empty-question-row {
    padding: 18px 0;
    color: #9A9893;
    font-size: 13px;
  }
`;
