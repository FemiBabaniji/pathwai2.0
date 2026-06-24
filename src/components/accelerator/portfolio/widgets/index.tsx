export {
  ACCELERATOR_PORTFOLIO_WIDGET_UI_REGISTRY,
  BFN_PORTFOLIO_WIDGET_UI_REGISTRY as BFN_PORTFOLIO_WIDGET_COMPONENTS,
  ACCELERATOR_PORTFOLIO_WIDGET_UI_REGISTRY as ACCELERATOR_PORTFOLIO_WIDGET_COMPONENTS,
  getPortfolioWidgetUiRegistration as getPortfolioWidgetRegistration,
  getPortfolioWidgetSurfaceComponent,
  getPortfolioWidgetWorkspaceComponent,
  getPortfolioWidgetDataProjection,
  hasPortfolioWidgetWorkspace,
  listPortfolioWidgetUiProjectionBindings,
  auditPortfolioWidgetUiProjectionBindings,
  renderPortfolioWidgetSurface,
  renderPortfolioWidgetWorkspace,
} from "./registry";

export type {
  WidgetComponentRegistry,
  WidgetRegistryEntry,
  WidgetRegistrySurface,
  WidgetRendererProps,
  WidgetWorkspaceRendererProps,
} from "./registry";
