export const questionnaireWorkspaceStylesPart2 = String.raw`        .bfnq-root .grid {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 14px;
        }
        .bfnq-root .card,
        .bfnq-root .new-card {
          border-radius: 10px;
          min-height: 180px;
        }
        .bfnq-root .card {
          background: var(--surface);
          border: 0.5px solid var(--line);
          padding: 22px 24px;
          cursor: pointer;
          transition: border-color 0.12s, transform 0.12s, box-shadow 0.12s;
          position: relative;
          display: flex;
          flex-direction: column;
        }
        .bfnq-root .card:hover {
          border-color: var(--line-3);
          transform: translateY(-1px);
          box-shadow: 0 1px 2px rgba(27,27,24,0.04), 0 6px 18px rgba(27,27,24,0.05);
        }
        .bfnq-root .card.featured {
          grid-column: span 2;
          border-color: var(--line-2);
          padding: 24px 28px;
        }
        .bfnq-root .card.featured::before {
          content: "";
          position: absolute;
          left: 0;
          top: 0;
          bottom: 0;
          width: 3px;
          background: var(--ink);
          border-radius: 10px 0 0 10px;
        }
        .bfnq-root .card-eyebrow {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          font-size: 11px;
          color: var(--ink-3);
          letter-spacing: 0.04em;
          text-transform: uppercase;
          font-weight: 500;
          margin-bottom: 8px;
        }
        .bfnq-root .card-h-row {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 14px;
          margin-bottom: 4px;
        }
        .bfnq-root .card-name {
          font-size: 18px;
          font-weight: 500;
          letter-spacing: -0.012em;
          margin: 0;
          color: var(--ink);
        }
        .bfnq-root .card.featured .card-name {
          font-size: 22px;
        }
        .bfnq-root .card-arrow {
          width: 26px;
          height: 26px;
          border-radius: 50%;
          border: 0.5px solid var(--line-2);
          color: var(--ink-3);
          display: grid;
          place-items: center;
          flex-shrink: 0;
        }
        .bfnq-root .card-desc {
          font-size: 13px;
          color: var(--ink-3);
          margin: 0 0 auto;
          max-width: 60ch;
        }
        .bfnq-root .card-foot {
          display: flex;
          align-items: center;
          gap: 12px;
          margin-top: 18px;
          padding-top: 14px;
          border-top: 0.5px solid var(--line);
          font-size: 12px;
          color: var(--ink-3);
          flex-wrap: wrap;
        }
        .bfnq-root .card-foot .item {
          display: inline-flex;
          align-items: center;
          gap: 5px;
        }
        .bfnq-root .card-foot .sep {
          color: var(--ink-4);
        }
        .bfnq-root .integ-badge {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          padding: 2px 8px;
          background: var(--airtable-soft);
          border: 0.5px solid rgba(252, 180, 0, 0.3);
          border-radius: 999px;
          font-size: 11px;
          color: #6E5300;
          font-weight: 500;
        }
        .bfnq-root .activity-line {
          margin-top: 12px;
          padding: 8px 12px;
          background: var(--surface-alt);
          border-radius: 6px;
          font-size: 12px;
          color: var(--ink-2);
          display: flex;
          align-items: center;
          gap: 8px;
        }
        .bfnq-root .activity-line .ts {
          margin-left: auto;
          color: var(--ink-3);
          font-size: 11px;
        }
        .bfnq-root .new-card {
          background: var(--bg);
          border: 0.5px dashed var(--line-3);
          padding: 22px 24px;
          cursor: pointer;
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          justify-content: center;
        }
        .bfnq-root .new-card:hover {
          border-color: var(--ink-3);
          background: var(--surface);
        }
        .bfnq-root .new-card-icon {
          width: 32px;
          height: 32px;
          border-radius: 8px;
          background: var(--surface-alt);
          color: var(--ink-2);
          display: grid;
          place-items: center;
          margin-bottom: 12px;
        }
        .bfnq-root .new-card-name {
          font-size: 14px;
          font-weight: 500;
          margin-bottom: 2px;
        }
        .bfnq-root .new-card-sub {
          font-size: 12px;
          color: var(--ink-3);
        }
        .bfnq-root .builder {
          display: grid;
          grid-template-columns: minmax(0, 1fr);
          min-height: calc(100vh - 53px);
        }
        .bfnq-root .builder.inspector-open {
          grid-template-columns: minmax(0, 1fr) 320px;
        }
        .bfnq-root .builder-main {
          overflow-y: auto;
        }
        .bfnq-root .builder-tabs {
          position: sticky;
          top: 0;
          background: var(--bg);
          border-bottom: 0.5px solid var(--line);
          padding: 0 28px;
          display: flex;
          z-index: 9;
        }
        .bfnq-root .btab {
          padding: 12px 14px;
          background: transparent;
          border: none;
          font-size: 13px;
          font-weight: 450;
          color: var(--ink-3);
          border-bottom: 1.5px solid transparent;
          margin-bottom: -0.5px;
          display: inline-flex;
          align-items: center;
          gap: 6px;
        }
        .bfnq-root .btab.active {
          color: var(--ink);
          font-weight: 500;
          border-bottom-color: var(--ink);
        }`;
