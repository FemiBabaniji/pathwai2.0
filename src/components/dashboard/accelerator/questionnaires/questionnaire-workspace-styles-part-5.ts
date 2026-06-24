export const questionnaireWorkspaceStylesPart5 = String.raw`        .bfnq-root .map-add {
          display: grid;
          grid-template-columns: 1fr 22px 1fr 80px 24px;
          gap: 12px;
          align-items: center;
        }
        .bfnq-root .mapping-head {
          padding: 9px 14px;
          background: var(--surface-alt);
          border-bottom: 0.5px solid var(--line);
          font-size: 11px;
          color: var(--ink-3);
          font-weight: 500;
          letter-spacing: 0.04em;
          text-transform: uppercase;
        }
        .bfnq-root .mapping-row {
          padding: 10px 14px;
          border-bottom: 0.5px solid var(--line);
          font-size: 12.5px;
        }
        .bfnq-root .map-add {
          padding: 8px 14px;
          background: var(--bg);
        }
        .bfnq-root .field-pill {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          padding: 3px 8px;
          background: var(--surface-alt);
          border: 0.5px solid var(--line);
          border-radius: 4px;
          font-size: 11.5px;
          color: var(--ink);
          font-family: "JetBrains Mono", monospace;
        }
        .bfnq-root .field-pill.airtable {
          background: var(--airtable-soft);
          border-color: rgba(252,180,0,0.25);
          color: #6E5300;
        }
        .bfnq-root .field-pill.bfn {
          background: var(--magic-soft);
          border-color: var(--magic-border);
          color: var(--magic);
        }
        .bfnq-root .map-type {
          font-size: 11px;
          color: var(--ink-3);
          background: var(--surface-alt);
          padding: 1px 6px;
          border-radius: 4px;
          text-align: center;
          font-family: "JetBrains Mono", monospace;
        }
        .bfnq-root .response-list {
          display: flex;
          flex-direction: column;
        }
        .bfnq-root .response-row {
          display: grid;
          grid-template-columns: minmax(0, 1.2fr) minmax(0, 0.9fr) auto;
          gap: 12px;
          padding: 14px 16px;
          border-bottom: 0.5px solid var(--line);
          align-items: center;
        }
        .bfnq-root .response-row:last-child {
          border-bottom: none;
        }
        .bfnq-root .response-title {
          font-size: 13px;
          font-weight: 500;
          color: var(--ink);
          margin-bottom: 2px;
        }
        .bfnq-root .response-sub,
        .bfnq-root .response-meta {
          font-size: 11.5px;
          color: var(--ink-3);
        }
        .bfnq-root .response-badge {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          border-radius: 999px;
          padding: 2px 8px;
          font-size: 11px;
          font-weight: 500;
        }
        .bfnq-root .response-badge.ok {
          background: var(--ok-soft);
          color: var(--ok);
        }
        .bfnq-root .response-badge.warn {
          background: var(--warn-soft);
          color: var(--warn);
        }
        .bfnq-root .response-badge.neutral {
          background: var(--surface-alt);
          color: var(--ink-2);
        }
        .bfnq-root .automation-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 14px;
        }
        .bfnq-root .automation-card {
          background: var(--surface);
          border: 0.5px solid var(--line);
          border-radius: 10px;
          padding: 16px 18px;
        }
        .bfnq-root .automation-card.active {
          border-color: var(--line-3);
          box-shadow: 0 0 0 1px var(--line-2);
        }
        .bfnq-root .automation-card-top {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 12px;
        }
        .bfnq-root .automation-card-eyebrow {
          font-size: 10.5px;
          color: var(--ink-3);
          text-transform: uppercase;
          letter-spacing: 0.04em;
          font-weight: 500;
          margin-bottom: 4px;
        }
        .bfnq-root .automation-card-name {
          font-size: 14px;
          font-weight: 500;
          color: var(--ink);
        }
        .bfnq-root .automation-card-desc {
          margin: 10px 0 0;
          font-size: 12.5px;
          color: var(--ink-2);
          line-height: 1.55;
        }
        .bfnq-root .automation-card-meta {
          margin-top: 10px;
          font-size: 11.5px;
          color: var(--ink-3);
        }
        .bfnq-root .automation-badge {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          border-radius: 999px;
          padding: 2px 8px;
          background: var(--magic-soft);
          color: var(--magic);
          font-size: 11px;
          font-weight: 500;
          white-space: nowrap;
        }
        .bfnq-root .automation-actions {
          margin-top: 14px;
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
        }
        .bfnq-root .automation-note {
          margin-bottom: 14px;
          padding: 12px 14px;
          border-radius: 8px;
          background: var(--surface-alt);
          color: var(--ink-2);
          font-size: 12.5px;
          line-height: 1.55;
        }
        .bfnq-root .insp {
          border-left: 0.5px solid var(--line);
          background: var(--bg);
          overflow-y: auto;
          height: 100vh;
          position: sticky;
          top: 0;
        }
        .bfnq-root .insp-h-row {
          padding: 14px 18px;
          border-bottom: 0.5px solid var(--line);
        }
        .bfnq-root .insp-h-name {
          font-size: 13px;
          font-weight: 500;
        }
        .bfnq-root .insp-h-sub {
          font-size: 11px;
          color: var(--ink-3);
        }
        .bfnq-root .insp-body {
          padding: 18px 20px;
        }
        .bfnq-root .insp-section {
          margin-bottom: 24px;
        }
        .bfnq-root .insp-h {
          margin-bottom: 10px;
        }
        .bfnq-root .insp-row {
          display: grid;
          grid-template-columns: 1fr auto;
          gap: 10px;
          align-items: center;
          padding: 8px 0;
          border-bottom: 0.5px solid var(--line);
        }
        .bfnq-root .insp-row:last-child {
          border-bottom: none;
        }
        .bfnq-root .insp-row-l {
          font-size: 12.5px;
          color: var(--ink);
        }
        .bfnq-root .insp-row-sub {`;
