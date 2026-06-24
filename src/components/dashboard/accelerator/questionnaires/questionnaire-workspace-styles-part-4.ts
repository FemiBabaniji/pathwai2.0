export const questionnaireWorkspaceStylesPart4 = String.raw`        .bfnq-root .input-ghost.long {
          align-items: flex-start;
          min-height: 56px;
        }
        .bfnq-root .options-list {
          display: flex;
          flex-direction: column;
          gap: 6px;
        }
        .bfnq-root .option-row {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 8px 10px;
          font-size: 13px;
          color: var(--ink-2);
          cursor: pointer;
          border-radius: 10px;
          background: var(--bg-subtle);
          border: 1px solid transparent;
        }
        .bfnq-root .option-row:hover {
          border-color: var(--line);
          background: var(--surface);
        }
        .bfnq-root .option-marker {
          width: 14px;
          height: 14px;
          border-radius: 50%;
          border: 1px solid var(--line-3);
          background: var(--surface);
          flex-shrink: 0;
        }
        .bfnq-root .option-marker.square {
          border-radius: 3px;
        }
        .bfnq-root .add-block {
          display: flex;
          align-items: center;
          margin: 6px 0;
        }
        .bfnq-root .add-line {
          flex: 1;
          height: 0.5px;
          background: var(--line-2);
          opacity: 0.6;
        }
        .bfnq-root .add-pill-btn {
          margin: 0 12px;
          height: 22px;
          padding: 0 10px;
          border: 0.5px dashed var(--line-3);
          border-radius: 999px;
          background: var(--bg);
          color: var(--ink-3);
          font-size: 11.5px;
          display: inline-flex;
          align-items: center;
          gap: 5px;
          opacity: 0.72;
        }
        .bfnq-root .add-menu {
          position: relative;
        }
        .bfnq-root .add-menu > summary {
          list-style: none;
          cursor: pointer;
        }
        .bfnq-root .add-menu > summary::-webkit-details-marker {
          display: none;
        }
        .bfnq-root .add-menu[open] .add-pill-btn {
          border-style: solid;
          color: var(--ink);
          background: var(--surface);
          opacity: 1;
        }
        .bfnq-root .add-menu-popover {
          position: absolute;
          top: calc(100% + 8px);
          left: 50%;
          transform: translateX(-50%);
          min-width: 180px;
          padding: 6px;
          border-radius: 10px;
          background: #FFFFFF;
          border: 0.5px solid var(--line);
          box-shadow: 0 18px 40px rgba(14, 15, 13, 0.16), 0 1px 2px rgba(14, 15, 13, 0.08);
          opacity: 1;
          z-index: 20;
          display: grid;
          gap: 4px;
        }
        .bfnq-root .add-menu-item {
          width: 100%;
          padding: 8px 10px;
          border: none;
          border-radius: 8px;
          background: #FFFFFF;
          text-align: left;
          display: grid;
          gap: 2px;
        }
        .bfnq-root .add-menu-item:hover {
          background: var(--bg-subtle);
        }
        .bfnq-root .add-menu-label {
          font-size: 12px;
          font-weight: 500;
          color: var(--ink);
        }
        .bfnq-root .add-menu-description {
          font-size: 11px;
          color: var(--ink-3);
        }
        .bfnq-root .ai-slot {
          margin: 24px 0 12px;
          padding: 14px 16px;
          background: var(--magic-soft);
          border: 0.5px dashed var(--magic-border);
          border-radius: 8px;
          display: flex;
          align-items: center;
          gap: 10px;
          cursor: pointer;
        }
        .bfnq-root .ai-slot-icon {
          width: 28px;
          height: 28px;
          border-radius: 6px;
          background: var(--magic-soft);
          color: var(--magic);
          display: grid;
          place-items: center;
          flex-shrink: 0;
        }
        .bfnq-root .ai-slot-name {
          font-size: 13px;
          font-weight: 500;
          color: var(--ink);
          margin-bottom: 1px;
        }
        .bfnq-root .ai-slot-sub {
          font-size: 11.5px;
          color: var(--ink-3);
        }
        .bfnq-root .integ-card,
        .bfnq-root .mapping,
        .bfnq-root .response-list {
          background: var(--surface);
          border: 0.5px solid var(--line);
          border-radius: 10px;
          overflow: hidden;
        }
        .bfnq-root .integ-head {
          padding: 16px 18px;
          display: flex;
          align-items: center;
          gap: 12px;
          border-bottom: 0.5px solid var(--line);
        }
        .bfnq-root .integ-logo {
          width: 36px;
          height: 36px;
          border-radius: 8px;
          background: var(--airtable-soft);
          display: grid;
          place-items: center;
          flex-shrink: 0;
        }
        .bfnq-root .integ-info {
          flex: 1;
          min-width: 0;
        }
        .bfnq-root .integ-name {
          font-size: 14px;
          font-weight: 500;
          margin: 0 0 2px;
          display: flex;
          align-items: center;
          gap: 8px;
        }
        .bfnq-root .integ-sub {
          font-size: 12px;
          color: var(--ink-3);
        }
        .bfnq-root .integ-status {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          font-size: 11px;
          color: var(--ok);
          background: var(--ok-soft);
          padding: 1px 7px;
          border-radius: 999px;
          font-weight: 500;
        }
        .bfnq-root .integ-row {
          display: grid;
          grid-template-columns: 180px 1fr;
          gap: 16px;
          padding: 12px 18px;
          border-bottom: 0.5px solid var(--line);
          align-items: center;
        }
        .bfnq-root .integ-row:last-child {
          border-bottom: none;
        }
        .bfnq-root .integ-row-name {
          color: var(--ink);
          font-weight: 500;
        }
        .bfnq-root .integ-row-sub {
          font-size: 11.5px;
          color: var(--ink-3);
          margin-top: 1px;
        }
        .bfnq-root .integ-row-r {
          display: flex;
          align-items: center;
          gap: 8px;
          flex-wrap: wrap;
        }
        .bfnq-root .sel {
          height: 30px;
          padding: 0 28px 0 10px;
          background: var(--surface);
          border: 0.5px solid var(--line-2);
          border-radius: 6px;
          font-size: 13px;
          color: var(--ink);
        }
        .bfnq-root .toggle {
          position: relative;
          width: 28px;
          height: 16px;
          border-radius: 999px;
          background: #DBD9D2;
          flex-shrink: 0;
        }
        .bfnq-root .toggle.on {
          background: var(--ok);
        }
        .bfnq-root .toggle::after {
          content: "";
          position: absolute;
          top: 2px;
          left: 2px;
          width: 12px;
          height: 12px;
          border-radius: 50%;
          background: #fff;
          box-shadow: 0 1px 2px rgba(0,0,0,0.15);
          transition: transform 0.15s;
        }
        .bfnq-root .toggle.on::after {
          transform: translateX(12px);
        }
        .bfnq-root .seg {
          display: inline-flex;
          background: var(--surface-alt);
          border-radius: 6px;
          padding: 2px;
        }
        .bfnq-root .seg button {
          height: 24px;
          padding: 0 11px;
          font-size: 12px;
          font-weight: 450;
          background: transparent;
          border: none;
          border-radius: 4px;
          color: var(--ink-3);
        }
        .bfnq-root .seg button.active {
          background: var(--surface);
          color: var(--ink);
          font-weight: 500;
          box-shadow: 0 0 0 0.5px var(--line-2), 0 1px 2px rgba(27,27,24,0.04);
        }
        .bfnq-root .mapping-head,
        .bfnq-root .mapping-row,`;
