export const portalBuilderQuestionnaireLayoutStyles = String.raw`
.bfnq-root .portal-builder-frame {
    display: block;
    width: 100%;
    max-width: 1100px;
    margin: 0 auto;
    padding: 0 28px;
    height: calc(100vh - 56px);
    min-height: 0;
    overflow: hidden;
    background: #FCFCFB;
  }

.bfnq-root .portal-builder-frame.is-collapsed {
    display: grid;
    grid-template-columns: 76px minmax(0, 1fr);
    max-width: 1320px;
  }

.bfnq-root .portal-builder-questionnaire-pane {
    display: flex;
    flex-direction: column;
    height: 100%;
    min-height: 0;
    min-width: 0;
    width: 100%;
    max-width: none;
    border-right: 0;
    background: #FCFCFB;
  }

.bfnq-root .portal-builder-empty-preview {
    margin: 0;
    min-height: auto;
    border: 0;
    border-radius: 0;
    background: #FCFCFB;
    padding: 8px 0 0;
  }

.bfnq-root .builder-tabs {
    flex: 0 0 auto;
    background: #FCFCFB;
    padding: 0;
  }

.bfnq-root .builder-main {
    display: flex;
    flex: 1 1 auto;
    flex-direction: column;
    min-height: 0;
  }

.bfnq-root .btab {
    height: 40px;
    padding: 0 12px;
    font-size: 12.5px;
  }

.bfnq-root .builder-body {
    display: flex;
    flex: 1 1 auto;
    flex-direction: column;
    min-height: 0;
    overflow: hidden;
    padding: 32px 0 18px;
  }

.bfnq-root .builder-body.narrow {
    width: 100%;
    max-width: none;
    margin: 0;
  }

.bfnq-root .intake-eyebrow,
  .bfnq-root .mono-eyebrow {
    font-size: 11px;
    font-weight: 500;
    letter-spacing: 0.04em;
    color: #9A9893;
  }

.bfnq-root .intake-hero {
    flex: 0 0 auto;
  }

.bfnq-root .intake-title {
    margin: 12px 0 4px;
    font-family: inherit;
    font-size: 18px;
    font-weight: 500;
    letter-spacing: 0;
    line-height: 1.55;
  }

.bfnq-root .intake-desc {
    margin: 0 0 16px;
    max-width: 680px;
    font-size: 12.5px;
    line-height: 1.6;
    color: #6B6A65;
  }

.bfnq-root .intake-meta {
    gap: 8px;
    font-size: 12px;
    color: #6B6A65;
  }

.bfnq-root .portal-builder-blank-sheet {
    margin-top: 52px;
  }

.bfnq-root .portal-builder-blank-sheet h1 {
    font-family: inherit;
    font-size: 18px;
    font-weight: 500;
    letter-spacing: 0;
    line-height: 1.55;
  }

.bfnq-root .portal-builder-blank-sheet p {
    font-size: 12.5px;
    line-height: 1.6;
    color: #6B6A65;
  }

.bfnq-root .portal-builder-empty-preview h2 {
    margin: 6px 0 0;
    font-size: 20px;
    font-weight: 600;
    letter-spacing: -0.01em;
  }

.bfnq-root .portal-builder-empty-preview p {
    max-width: 48ch;
    margin: 0;
    color: var(--ink-3);
    font-size: 13px;
    line-height: 1.55;
  }

.bfnq-root .portal-builder-blank-sheet {
    max-width: 680px;
    margin: 84px auto 0;
    padding: 0 24px;
  }

.bfnq-root .portal-builder-blank-eyebrow {
    color: var(--muted-text);
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.12em;
    text-transform: uppercase;
  }

.bfnq-root .portal-builder-blank-sheet h1 {
    margin: 18px 0 8px;
    color: var(--ink);
    font-family: var(--serif);
    font-size: clamp(34px, 5vw, 52px);
    font-weight: 400;
    letter-spacing: -0.035em;
    line-height: 1;
  }

.bfnq-root .portal-builder-blank-sheet p {
    max-width: 520px;
    margin: 0;
    color: var(--muted-text);
    font-size: 16px;
    line-height: 1.55;
  }

.bfnq-root .portal-builder-blank-add {
    display: grid;
    grid-template-columns: 1fr auto 1fr;
    align-items: center;
    gap: 12px;
    margin-top: 40px;
    max-width: 560px;
  }

.bfnq-root .portal-builder-blank-add .add-line {
    height: 1px;
    background: var(--line);
  }

.bfnq-root .portal-builder-blank-add [class*="widgetLibrary"] {
    z-index: 5;
  }

.bfnq-root .portal-builder-empty-preview [aria-label="Add widget from library"],
  .bfnq-root .portal-builder-blank-add [aria-label="Add widget from library"] {
    min-width: 142px;
    white-space: nowrap;
  }

.bfnq-root .portal-builder-empty-preview [aria-label="Add widget from library"] span,
  .bfnq-root .portal-builder-blank-add [aria-label="Add widget from library"] span {
    white-space: nowrap;
  }

.bfnq-root .btab.active {
    color: #1A1A19;
    border-bottom-color: #1A1A19;
  }

.bfnq-root .btab-quiet {
    color: #9A9893;
  }

.bfnq-root .intake-meta {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 12px 0;
    border-top: 1px solid rgba(0,0,0,0.07);
    border-bottom: 1px solid rgba(0,0,0,0.07);
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  }

.bfnq-root .intake-meta .ready {
    color: #1D7F5E;
    font-weight: 600;
  }

.bfnq-root .intake-meta .ready.warn {
    color: #BA7517;
  }

.bfnq-root .questionnaire-workspace.has-inspector .intake-meta {
    flex-wrap: wrap;
  }
`;
