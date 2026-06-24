export const questionnaireWorkspaceStylesPart3 = String.raw`        .bfnq-root .btab .ct {
          font-size: 11px;
          color: var(--ink-4);
          background: var(--surface-alt);
          padding: 1px 6px;
          border-radius: 8px;
        }
        .bfnq-root .builder-body {
          padding: 32px 28px 80px;
        }
        .bfnq-root .builder-body.narrow {
          max-width: 720px;
          margin: 0 auto;
        }
        .bfnq-root .intake-eyebrow,
        .bfnq-root .insp-h,
        .bfnq-root .mono-eyebrow {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          font-size: 11px;
          color: var(--ink-3);
          letter-spacing: 0.04em;
          text-transform: uppercase;
          font-weight: 500;
        }
        .bfnq-root .intake-title {
          width: 100%;
          border: none;
          background: transparent;
          margin: 10px 0 6px;
          font-family: "Source Serif 4", Georgia, serif;
          font-size: 28px;
          font-weight: 500;
          letter-spacing: -0.012em;
          color: var(--ink);
        }
        .bfnq-root .intake-desc {
          width: 100%;
          border: none;
          background: transparent;
          resize: none;
          font-size: 14px;
          color: var(--ink-2);
          line-height: 1.6;
          margin: 0 0 18px;
        }
        .bfnq-root .intake-meta {
          display: flex;
          align-items: center;
          gap: 12px;
          flex-wrap: wrap;
          font-size: 12.5px;
          color: var(--ink-3);
        }
        .bfnq-root .pipeline {
          display: grid;
          grid-template-columns: 1fr 1fr 1fr;
          background: var(--surface);
          border: 0.5px solid var(--line);
          border-radius: 10px;
          overflow: hidden;
          margin: 0 0 32px;
        }
        .bfnq-root .pipe-stage {
          padding: 16px 20px;
          border-right: 0.5px solid var(--line);
        }
        .bfnq-root .pipe-stage:last-child {
          border-right: none;
        }
        .bfnq-root .pipe-stage-head {
          display: flex;
          align-items: center;
          gap: 8px;
          margin-bottom: 10px;
        }
        .bfnq-root .pipe-stage-icon {
          width: 22px;
          height: 22px;
          border-radius: 6px;
          background: var(--surface-alt);
          color: var(--ink-2);
          display: grid;
          place-items: center;
          flex-shrink: 0;
        }
        .bfnq-root .pipe-stage-icon.airtable {
          background: var(--airtable-soft);
          color: #6E5300;
        }
        .bfnq-root .pipe-stage-icon.bfn {
          background: var(--ink);
          color: #fff;
        }
        .bfnq-root .pipe-stage-name {
          font-size: 12px;
          font-weight: 500;
          color: var(--ink-2);
        }
        .bfnq-root .pipe-stage-val {
          font-size: 22px;
          font-weight: 500;
          margin: 0 0 2px;
        }
        .bfnq-root .pipe-stage-sub {
          font-size: 11.5px;
          color: var(--ink-3);
        }
        .bfnq-root .sec-head {
          display: flex;
          align-items: baseline;
          justify-content: space-between;
          margin: 0 0 14px;
          padding-bottom: 10px;
          border-bottom: 0.5px solid var(--line);
        }
        .bfnq-root .sec-head h2 {
          font-size: 14px;
          font-weight: 500;
          margin: 0;
        }
        .bfnq-root .sec-head .meta {
          font-size: 12px;
          color: var(--ink-3);
        }
        .bfnq-root .block {
          position: relative;
          padding: 16px 18px;
          border-radius: 16px;
          border: 1px solid var(--line);
          background: var(--surface);
          margin-bottom: 8px;
          cursor: pointer;
          transition: border-color 0.12s, background 0.12s, box-shadow 0.12s, transform 0.12s;
        }
        .bfnq-root .block:hover,
        .bfnq-root .block.selected {
          border-color: rgba(91,63,204,0.18);
          box-shadow: 0 1px 2px rgba(27,27,24,0.04), 0 10px 24px rgba(27,27,24,0.05);
        }
        .bfnq-root .block-head {
          display: grid;
          grid-template-columns: 34px minmax(0, 1fr) auto;
          gap: 12px;
          align-items: flex-start;
          margin-bottom: 2px;
        }
        .bfnq-root .block-head-content {
          min-width: 0;
        }
        .bfnq-root .block-type-icon {
          width: 34px;
          height: 34px;
          display: grid;
          place-items: center;
          color: var(--ink-2);
          background: var(--surface-alt);
          border: 1px solid var(--line);
          border-radius: 10px;
        }
        .bfnq-root .block-type-icon.bfn {
          color: var(--magic);
        }
        .bfnq-root .block-type-icon.airtable {
          color: #6E5300;
        }
        .bfnq-root .block-label {
          font-size: 15px;
          color: var(--ink);
          font-weight: 600;
          line-height: 1.35;
          margin: 0;
          display: flex;
          align-items: flex-start;
          gap: 8px;
          flex-wrap: wrap;
          min-width: 0;
        }
        .bfnq-root .block-label-main {
          flex: 1 1 auto;
          min-width: 0;
        }
        .bfnq-root .block-help {
          margin-top: 4px;
          font-size: 12.5px;
          color: var(--ink-3);
          line-height: 1.5;
        }
        .bfnq-root .block-meta-row {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 8px;
          margin-top: 8px;
          min-width: 0;
        }
        .bfnq-root .block-actions {
          display: flex;
          align-items: center;
          gap: 2px;
          opacity: 0.72;
        }
        .bfnq-root .block-act {
          width: 24px;
          height: 24px;
          background: transparent;
          border: none;
          color: var(--ink-3);
          border-radius: 6px;
          display: grid;
          place-items: center;
        }
        .bfnq-root .block-act:hover {
          background: var(--surface-alt);
          color: var(--ink);
        }
        .bfnq-root .sync-pill {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          padding: 4px 8px;
          background: var(--surface-alt);
          border: 1px solid var(--line);
          border-radius: 999px;
          font-size: 10.5px;
          color: var(--ink-3);
          font-weight: 600;
          margin-left: 0;
        }
        .bfnq-root .block-input {
          margin-left: 46px;
          margin-top: 12px;
        }
        .bfnq-root .input-ghost {
          min-height: 32px;
          background: var(--bg-subtle);
          border: 1px solid var(--line);
          border-radius: 10px;
          padding: 10px 12px;
          display: flex;
          align-items: center;
          font-size: 13px;
          color: var(--ink-4);
        }`;
export const questionnaireWorkspaceSourceLogicStyles = String.raw`
        .bfnq-root .builder-body.narrow:has(.inst-subway) {
          max-width: 1040px;
        }
        .bfnq-root .inst-subway {
          border: 1px solid var(--line);
          background: var(--surface);
          border-radius: 16px;
          padding: 18px;
          margin: 0 0 28px;
          box-shadow: 0 1px 2px rgba(27,27,24,0.035);
        }
        .bfnq-root .inst-subway-head {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 16px;
          padding-bottom: 14px;
          border-bottom: 1px solid var(--line);
        }
        .bfnq-root .inst-subway-eyebrow {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          margin: 0 0 6px;
          color: var(--ink-3);
          font-size: 11px;
          font-weight: 700;
          letter-spacing: 0.055em;
          text-transform: uppercase;
        }
        .bfnq-root .inst-subway-head h2 {
          margin: 0;
          color: var(--ink);
          font-size: 17px;
          font-weight: 650;
          letter-spacing: -0.01em;
        }
        .bfnq-root .inst-subway-stats {
          display: flex;
          flex-wrap: wrap;
          justify-content: flex-end;
          gap: 6px;
          max-width: 420px;
        }
        .bfnq-root .inst-subway-stats span,
        .bfnq-root .inst-chain-step span,
        .bfnq-root .inst-field-chips span {
          display: inline-flex;
          align-items: center;
          border: 1px solid var(--line);
          border-radius: 999px;
          background: var(--bg-subtle);
          color: var(--ink-2);
          font-size: 11px;
          font-weight: 650;
          padding: 4px 8px;
        }
        .bfnq-root .inst-chain {
          display: flex;
          align-items: center;
          gap: 6px;
          flex-wrap: wrap;
          padding: 14px 0 16px;
        }
        .bfnq-root .inst-chain-step {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          color: var(--magic);
        }
        .bfnq-root .inst-chain-step span {
          border-radius: 8px;
          background: rgba(91,63,204,0.06);
          color: var(--ink);
        }
        .bfnq-root .inst-subway-grid {
          display: grid;
          grid-template-columns: minmax(0, 0.92fr) minmax(0, 1.08fr);
          gap: 18px;
        }
        .bfnq-root .inst-track,
        .bfnq-root .inst-targets {
          display: grid;
          gap: 10px;
          align-content: start;
        }
        .bfnq-root .inst-track {
          position: relative;
        }
        .bfnq-root .inst-track::before {
          content: "";
          position: absolute;
          top: 38px;
          bottom: 18px;
          left: 13px;
          width: 2px;
          border-radius: 999px;
          background: linear-gradient(180deg, rgba(91,63,204,0.68), rgba(91,63,204,0.05));
        }
        .bfnq-root .inst-track-label {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          color: var(--ink-3);
          font-size: 11px;
          font-weight: 700;
          letter-spacing: 0.055em;
          text-transform: uppercase;
          margin-bottom: 2px;
        }
        .bfnq-root .inst-stop {
          position: relative;
          display: grid;
          grid-template-columns: 28px minmax(0, 1fr);
          gap: 10px;
        }
        .bfnq-root .inst-stop-dot {
          position: relative;
          z-index: 1;
          display: grid;
          place-items: center;
          width: 28px;
          height: 28px;
          border-radius: 9px;
          background: var(--ink);
          color: #fff;
          font-size: 11px;
          font-weight: 750;
          box-shadow: 0 1px 2px rgba(27,27,24,0.16);
        }
        .bfnq-root .inst-stop-body,
        .bfnq-root .inst-target {
          border: 1px solid var(--line);
          border-radius: 14px;
          background: var(--bg-subtle);
          padding: 12px;
        }
        .bfnq-root .inst-stop-top,
        .bfnq-root .inst-target-head {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          min-width: 0;
        }
        .bfnq-root .inst-stop h3,
        .bfnq-root .inst-target h3 {
          margin: 0;
          min-width: 0;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
          color: var(--ink);
          font-size: 13px;
          font-weight: 700;
        }
        .bfnq-root .inst-stop code,
        .bfnq-root .inst-target-head span {
          flex-shrink: 0;
          color: var(--ink-3);
          font-size: 10.5px;
          font-weight: 650;
        }
        .bfnq-root .inst-stop p,
        .bfnq-root .inst-target p {
          margin: 5px 0 0;
          color: var(--ink-3);
          font-size: 11.5px;
          line-height: 1.45;
        }
        .bfnq-root .inst-field-chips {
          display: flex;
          flex-wrap: wrap;
          gap: 5px;
          margin-top: 10px;
        }
        .bfnq-root .inst-field-chips span {
          padding: 3px 7px;
          background: var(--surface);
          font-size: 10.5px;
        }
        .bfnq-root .inst-field-chips span.required {
          color: var(--magic);
          border-color: rgba(91,63,204,0.18);
          background: rgba(91,63,204,0.06);
        }
        .bfnq-root .inst-target {
          background: var(--surface);
        }
        .bfnq-root .inst-target.muted {
          background: var(--bg-subtle);
        }
        .bfnq-root .inst-target-head span {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          border: 1px solid var(--line);
          border-radius: 999px;
          padding: 3px 7px;
          background: var(--bg-subtle);
        }
        .bfnq-root .inst-field-routes {
          display: grid;
          gap: 6px;
          margin-top: 10px;
        }
        .bfnq-root .inst-field-route {
          display: grid;
          grid-template-columns: minmax(0, 1fr) 14px minmax(0, 1fr);
          align-items: center;
          gap: 6px;
          color: var(--magic);
        }
        .bfnq-root .inst-field-route code {
          min-width: 0;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
          border: 1px solid var(--line);
          border-radius: 7px;
          background: var(--bg-subtle);
          color: var(--ink-2);
          font-size: 10.5px;
          padding: 5px 7px;
        }
        @media (max-width: 900px) {
          .bfnq-root .inst-subway-head,
          .bfnq-root .inst-subway-grid {
            grid-template-columns: 1fr;
            display: grid;
          }
          .bfnq-root .inst-subway-stats {
            justify-content: flex-start;
            max-width: none;
          }
        }
        .bfnq-root .source-logic-card {
          border: 1px solid var(--line);
          background: var(--bg-subtle);
          border-radius: 12px;
          padding: 12px;
        }
        .bfnq-root .source-logic-head {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          margin-bottom: 10px;
          color: var(--ink-3);
          font-size: 11px;
          text-transform: uppercase;
          letter-spacing: 0.04em;
          font-weight: 600;
        }
        .bfnq-root .source-logic-head span {
          display: inline-flex;
          align-items: center;
          gap: 6px;
        }
        .bfnq-root .source-logic-head code {
          text-transform: none;
          letter-spacing: 0;
          color: var(--ink-2);
        }
        .bfnq-root .source-logic-rows {
          display: grid;
          gap: 7px;
        }
        .bfnq-root .source-logic-row {
          display: grid;
          grid-template-columns: minmax(0, 1fr) 18px minmax(0, 1fr);
          align-items: center;
          gap: 8px;
          padding: 8px 10px;
          border: 1px solid var(--line);
          border-radius: 10px;
          background: var(--surface);
        }
        .bfnq-root .source-logic-from,
        .bfnq-root .source-logic-to {
          min-width: 0;
          display: grid;
          gap: 2px;
        }
        .bfnq-root .source-logic-label,
        .bfnq-root .source-logic-to span {
          color: var(--ink);
          font-size: 12.5px;
          font-weight: 550;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        .bfnq-root .source-logic-from code,
        .bfnq-root .source-logic-to code {
          color: var(--ink-3);
          font-size: 10.5px;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        .bfnq-root .source-logic-arrow {
          color: var(--magic);
        }`;
