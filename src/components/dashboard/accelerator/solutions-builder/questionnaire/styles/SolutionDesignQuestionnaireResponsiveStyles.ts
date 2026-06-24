export const portalBuilderQuestionnaireResponsiveStyles = String.raw`
@media (max-width: 1100px) {
    .bfnq-root .portal-builder-frame {
      grid-template-columns: minmax(0, 1fr);
      max-width: 100%;
      padding: 0 28px;
    }
    .bfnq-root .portal-builder-questionnaire-pane {
      border-right: none;
    }
    .bfnq-root .portal-builder-preview-pane {
      border-top: 0.5px solid var(--line);
    }
  }

@media (max-width: 720px) {
    .bfnq-root .portal-builder-frame {
      padding: 0 20px;
    }
  }
`;
