export const questionnaireWorkspaceStylesPart6 = String.raw`          font-size: 11px;
          color: var(--ink-3);
          margin-top: 1px;
        }
        .bfnq-root .savebar {
          position: fixed;
          bottom: 24px;
          left: 50%;
          transform: translateX(-50%) translateY(100px);
          background: var(--ink);
          color: #fff;
          border-radius: 10px;
          padding: 6px 6px 6px 16px;
          display: flex;
          align-items: center;
          gap: 12px;
          font-size: 13px;
          box-shadow: 0 8px 24px rgba(0,0,0,0.18);
          z-index: 50;
          transition: transform 0.22s cubic-bezier(0.2, 0.8, 0.2, 1);
        }
        .bfnq-root .savebar.show {
          transform: translateX(-50%) translateY(0);
        }
        .bfnq-root .savebar .summary {
          color: rgba(255,255,255,0.78);
        }
        .bfnq-root .savebar .summary b {
          color: #fff;
        }
        .bfnq-root .toast {
          position: fixed;
          bottom: 100px;
          left: 50%;
          transform: translateX(-50%) translateY(40px);
          background: var(--ink);
          color: #fff;
          padding: 10px 16px;
          border-radius: 8px;
          font-size: 13px;
          box-shadow: 0 8px 24px rgba(0,0,0,0.18);
          opacity: 0;
          transition: opacity 0.2s, transform 0.2s;
          z-index: 80;
          display: flex;
          align-items: center;
          gap: 8px;
        }
        .bfnq-root .toast.show {
          opacity: 1;
          transform: translateX(-50%) translateY(0);
        }
        @media (max-width: 1100px) {
          .bfnq-root .builder {
            grid-template-columns: 1fr;
          }
          .bfnq-root .insp {
            display: none;
          }
          .bfnq-root .pipeline {
            grid-template-columns: 1fr;
          }
          .bfnq-root .pipe-stage {
            border-right: none;
            border-bottom: 0.5px solid var(--line);
          }
          .bfnq-root .pipe-stage:last-child {
            border-bottom: none;
          }
        }
        @media (max-width: 720px) {
          .bfnq-root .grid {
            grid-template-columns: 1fr;
          }
          .bfnq-root .automation-grid {
            grid-template-columns: 1fr;
          }
          .bfnq-root .card.featured {
            grid-column: span 1;
          }
          .bfnq-root .response-row {
            grid-template-columns: 1fr;
          }
        }
      `;
