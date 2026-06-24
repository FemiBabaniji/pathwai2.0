export const portalBuilderQuestionnaireInspectorStyles = String.raw`
.bfnq-root .portal-builder-preview-pane {
    display: none;
  }

.bfnq-root .portal-builder-frame.is-collapsed .portal-builder-preview-pane {
    display: block;
    min-width: 0;
    overflow: auto;
  }

.bfnq-root .portal-builder-preview-pane > aside {
    padding: 28px 0;
  }

.bfnq-root .portal-builder-empty-preview-head {
    display: flex;
    align-items: center;
    justify-content: flex-start;
    gap: 16px;
    margin-bottom: 0;
  }

.bfnq-root .question-contract {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    gap: 10px 18px;
    margin: 6px 0 10px;
    padding: 12px 14px;
    border: 1px solid rgba(0,0,0,0.06);
    border-radius: 8px;
    background: #FFFFFF;
  }

.bfnq-root .question-contract > div {
    min-width: 0;
  }

.bfnq-root .question-contract-label {
    display: block;
    margin-bottom: 2px;
    color: #9A9893;
    font-size: 10.5px;
    font-weight: 500;
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }

.bfnq-root .question-contract strong {
    display: block;
    font-size: 12.5px;
    font-weight: 500;
  }

.bfnq-root .question-contract code {
    display: inline-block;
    max-width: 100%;
    overflow: hidden;
    color: #6B6A65;
    font-size: 11px;
    text-overflow: ellipsis;
    white-space: nowrap;


  }

.bfnq-root .portal-builder-preview-pane [data-portal-instantiation-primitive] {
    background: transparent;
  }

.bfnq-root .portal-builder-preview-pane .font-mono {
    letter-spacing: 0;
  }

.bfnq-root .question-detail {
    margin: 0 0 8px;
    padding: 14px 18px 16px;
    border-left: 2px solid #1A1A19;
    background: #FFFFFF;
  }

.bfnq-root .question-inspector-panel {
    position: sticky;
    top: 0;
    align-self: start;
    display: flex;
    width: 100%;
    height: auto;
    max-height: min(680px, calc(100vh - 160px));
    min-height: 0;
    flex-direction: column;
    overflow: hidden;
    border: 1px solid rgba(0,0,0,0.10);
    border-radius: 12px;
    background: #FFFFFF;
    box-shadow: 0 14px 36px rgba(0,0,0,0.10), 0 2px 8px rgba(0,0,0,0.05);
  }

.bfnq-root .question-inspector-head {
    display: flex;
    align-items: flex-start;
    gap: 12px;
    padding: 14px 14px 12px;
    border-bottom: 1px solid rgba(0,0,0,0.07);
  }

.bfnq-root .question-inspector-titleblock {
    min-width: 0;
    flex: 1;
  }

.bfnq-root .question-inspector-eyebrow {
    overflow: hidden;
    color: #9A9893;
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    font-size: 10.5px;
    font-weight: 600;
    letter-spacing: 0.05em;
    text-overflow: ellipsis;
    text-transform: uppercase;
    white-space: nowrap;
  }

.bfnq-root .question-inspector-title {
    margin-top: 4px;
    color: #1A1A19;
    font-size: 15px;
    font-weight: 600;
    line-height: 1.35;
  }

.bfnq-root .question-inspector-subtitle {
    margin-top: 2px;
    overflow: hidden;
    color: #6B6A65;
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    font-size: 11.5px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

.bfnq-root .question-inspector-close {
    display: grid;
    width: 28px;
    height: 28px;
    flex: 0 0 auto;
    place-items: center;
    border: 0;
    border-radius: 6px;
    background: transparent;
    color: #6B6A65;
  }

.bfnq-root .question-inspector-close:hover {
    background: #F2F1ED;
    color: #1A1A19;
  }

.bfnq-root .question-inspector-body {
    min-height: 0;
    overflow: auto;
    padding: 14px;
  }

.bfnq-root .question-copy-actions {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
    padding: 0 0 12px;
    border-bottom: 0.5px solid #E6E4DF;
    margin-bottom: 12px;
  }

.bfnq-root .question-inspector-panel .question-detail {
    margin: 0;
    padding: 0;
    border-left: 0;
    background: transparent;
  }

.bfnq-root .question-inspector-panel .member-question-preview {
    max-width: none;
  }

.bfnq-root .question-inspector-panel .question-contract {
    grid-template-columns: minmax(0, 1fr);
  }

.bfnq-root .member-question-preview {
    max-width: 620px;
  }

.bfnq-root .preview-eyebrow {
    margin-bottom: 10px;
    color: #9A9893;
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    font-size: 10.5px;
    font-weight: 600;
    letter-spacing: 0.06em;
    text-transform: uppercase;
  }

.bfnq-root .preview-prompt {
    color: #1A1A19;
    font-size: 15px;
    font-weight: 600;
  }

.bfnq-root .preview-prompt-input,
  .bfnq-root .preview-helper-input {
    width: 100%;
    border: 1px solid transparent;
    border-radius: 6px;
    background: transparent;
    color: inherit;
    font-family: inherit;
    outline: none;
    resize: vertical;
    transition: background 120ms ease, border-color 120ms ease, box-shadow 120ms ease;
  }

.bfnq-root .preview-prompt-input {
    min-height: 38px;
    margin: -4px 0 0;
    padding: 4px 6px;
    font-size: 15px;


    font-weight: 600;
    line-height: 1.35;
  }

.bfnq-root .preview-helper {
    margin: 4px 0 12px;
    color: #6B6A65;
    font-size: 12.5px;
    line-height: 1.5;
  }

.bfnq-root .preview-helper-input {
    min-height: 60px;
    margin: 0;
    padding: 4px 6px;
    color: #6B6A65;
    font-size: 12.5px;
    line-height: 1.5;
  }

.bfnq-root .preview-prompt-input:hover,
  .bfnq-root .preview-helper-input:hover {
    border-color: rgba(0,0,0,0.08);
    background: #FCFCFB;
  }

.bfnq-root .preview-prompt-input:focus,
  .bfnq-root .preview-helper-input:focus {
    border-color: #185FA5;
    background: #FFFFFF;
    box-shadow: 0 0 0 3px #E6F1FB;
  }

.bfnq-root .answer-mock {
    display: flex;
    align-items: center;
    min-height: 42px;
    gap: 8px;
    padding: 10px 12px;
    border: 1px solid rgba(0,0,0,0.07);
    border-radius: 7px;
    background: #FCFCFB;
    color: #9A9893;
    font-size: 12.5px;
  }

.bfnq-root .answer-mock.long-text {
    align-items: flex-start;
    min-height: 84px;
  }

.bfnq-root .answer-mock.repeating,
  .bfnq-root .answer-mock.time-series {
    align-items: stretch;
  }

.bfnq-root .repeat-row,
  .bfnq-root .answer-mock.time-series span {
    padding: 5px 8px;
    border: 1px dashed rgba(0,0,0,0.1);
    border-radius: 5px;
    background: #FFFFFF;
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    font-size: 11.5px;
  }

.bfnq-root .preview-meta {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-top: 10px;
    color: #6B6A65;
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    font-size: 11px;
  }

.bfnq-root .question-wiring {
    max-width: 720px;
    margin-top: 14px;
  }

.bfnq-root .question-wiring summary {
    color: #6B6A65;
    cursor: pointer;
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }
`;
