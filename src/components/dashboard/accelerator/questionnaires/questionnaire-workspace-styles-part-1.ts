export const questionnaireWorkspaceStylesPart1 = String.raw`
        .bfnq-root {
          --bg: #FBFBFA;
          --surface: #FFFFFF;
          --surface-alt: #F6F5F2;
          --surface-hover: #F1F0EC;
          --ink: #1B1B18;
          --ink-2: #46443E;
          --ink-3: #87857C;
          --ink-4: #B6B3A8;
          --line: rgba(27, 27, 24, 0.08);
          --line-2: rgba(27, 27, 24, 0.14);
          --line-3: rgba(27, 27, 24, 0.22);
          --ok: #1F7A4D;
          --ok-soft: #E5F1EA;
          --warn: #B07300;
          --warn-soft: #FBF3DF;
          --magic: var(--color-ai-highlight-accent, #5B3FCC);
          --magic-soft: var(--color-ai-highlight-soft, rgba(91,63,204,0.09));
          --magic-border: var(--color-ai-highlight-border, rgba(91,63,204,0.18));
          --airtable: #FCB400;
          --airtable-soft: #FEF3D2;
          font-family: "Inter", -apple-system, system-ui, sans-serif;
          font-feature-settings: "cv11", "ss01", "ss03";
          -webkit-font-smoothing: antialiased;
          background: var(--bg);
          color: var(--ink);
          font-size: 13.5px;
          line-height: 1.55;
          letter-spacing: -0.005em;
          min-height: 100vh;
        }
        .bfnq-root * {
          box-sizing: border-box;
        }
        .bfnq-root button,
        .bfnq-root a,
        .bfnq-root input,
        .bfnq-root textarea,
        .bfnq-root select {
          font: inherit;
        }
        .bfnq-root a {
          color: inherit;
          text-decoration: none;
        }
        .bfnq-root button {
          cursor: pointer;
        }
        .bfnq-root input:focus,
        .bfnq-root textarea:focus,
        .bfnq-root select:focus {
          outline: none;
        }
        .bfnq-root .top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 12px 28px;
          border-bottom: 0.5px solid var(--line);
          background: var(--bg);
          position: sticky;
          top: 0;
          z-index: 10;
        }
        .bfnq-root .top-l {
          display: flex;
          align-items: center;
          gap: 14px;
          min-width: 0;
          flex: 1;
        }
        .bfnq-root .partner {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 4px 10px;
          background: var(--surface);
          border: 0.5px solid var(--line);
          border-radius: 8px;
          font-size: 12px;
          color: var(--ink-2);
          font-weight: 500;
        }
        .bfnq-root .partner .uoft {
          font-weight: 550;
          color: var(--ink);
        }
        .bfnq-root .partner .div {
          width: 0.5px;
          height: 12px;
          background: var(--line-2);
        }
        .bfnq-root .crumbs {
          display: flex;
          align-items: center;
          gap: 6px;
          font-size: 13px;
          color: var(--ink-3);
        }
        .bfnq-root .crumbs .sep {
          color: var(--ink-4);
        }
        .bfnq-root .crumbs .here {
          color: var(--ink);
          font-weight: 500;
        }
        .bfnq-root .back {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          color: var(--ink-3);
          background: transparent;
          border: none;
          padding: 2px 6px;
          border-radius: 4px;
        }
        .bfnq-root .back:hover {
          background: var(--surface-hover);
          color: var(--ink);
        }
        .bfnq-root .top-actions {
          display: flex;
          align-items: center;
          gap: 6px;
        }
        .bfnq-root .btn {
          height: 30px;
          padding: 0 12px;
          font-size: 13px;
          font-weight: 450;
          color: var(--ink-2);
          background: var(--surface);
          border: 0.5px solid var(--line-2);
          border-radius: 6px;
          display: inline-flex;
          align-items: center;
          gap: 6px;
          box-shadow: 0 1px 0 rgba(27,27,24,0.02);
        }
        .bfnq-root .btn:hover {
          background: var(--surface-hover);
          border-color: var(--line-3);
          color: var(--ink);
        }
        .bfnq-root .btn:disabled {
          opacity: 0.45;
          cursor: progress;
        }
        .bfnq-root .btn-ghost {
          background: transparent;
          border-color: transparent;
          box-shadow: none;
        }
        .bfnq-root .btn-primary {
          background: var(--ink);
          border-color: var(--ink);
          color: #fff;
        }
        .bfnq-root .status-pill {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          padding: 2px 8px;
          border-radius: 999px;
          font-size: 11px;
          font-weight: 500;
          margin-left: 6px;
        }
        .bfnq-root .status-pill.draft {
          background: var(--warn-soft);
          color: var(--warn);
        }
        .bfnq-root .status-pill.archived {
          background: var(--surface-alt);
          color: var(--ink-3);
        }
        .bfnq-root .status-pill[role="button"] {
          cursor: pointer;
        }
        .bfnq-root .status-pill.live {
          background: var(--ok-soft);
          color: var(--ok);
        }
        .bfnq-root .status-pill .dot {
          width: 5px;
          height: 5px;
          border-radius: 50%;
          background: currentColor;
        }
        .bfnq-root .index-page {
          max-width: 1100px;
          margin: 0 auto;
          padding: 32px 28px 80px;
        }
        .bfnq-root .page-h {
          font-size: 22px;
          font-weight: 500;
          letter-spacing: -0.018em;
          margin: 0 0 4px;
        }
        .bfnq-root .page-sub {
          font-size: 13px;
          color: var(--ink-3);
          margin: 0 0 28px;
          max-width: 56ch;
        }
        .bfnq-root .filter-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 24px;
          gap: 12px;
        }
`;
