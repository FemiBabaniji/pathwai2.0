import {
  workspacePreviewClassNames,
  workspaceWidgetToneClassNames,
  type WorkspacePreviewViewport,
  type WorkspaceWidgetSize,
  type WorkspaceWidgetTone,
} from "./AcceleratorWorkspaceBuilderTokens";

export type WorkspaceWidgetStyleRecipe = {
  interactive?: boolean;
  selected?: boolean;
  size: WorkspaceWidgetSize;
  viewport: WorkspacePreviewViewport;
};

export function workspacePortalViewportShellClassName(viewport: WorkspacePreviewViewport) {
  if (viewport === "mobile") return workspacePreviewClassNames.shellMobile;
  if (viewport === "tablet") return workspacePreviewClassNames.shellTablet;
  return workspacePreviewClassNames.shellDesktop;
}

export function workspaceWidgetCardClassName(recipe: WorkspaceWidgetStyleRecipe) {
  return [
    workspacePreviewClassNames.card,
    workspaceWidgetSizeClassName(recipe.size, recipe.viewport),
    recipe.interactive ? workspacePreviewClassNames.cardButton : "",
    recipe.selected ? workspacePreviewClassNames.cardSelected : "",
  ].filter(Boolean).join(" ");
}

export function workspaceWidgetIconClassName(tone: WorkspaceWidgetTone) {
  return `${workspacePreviewClassNames.icon} ${workspaceWidgetToneClassNames[tone]}`;
}

function workspaceWidgetSizeClassName(
  size: WorkspaceWidgetSize,
  viewport: WorkspacePreviewViewport,
) {
  if (size === "chart") {
    if (viewport === "mobile") return workspacePreviewClassNames.cardChartMobile;
    if (viewport === "tablet") return workspacePreviewClassNames.cardChartTablet;
    return workspacePreviewClassNames.cardChartDesktop;
  }

  if (size === "full") {
    if (viewport === "mobile") return workspacePreviewClassNames.cardFullMobile;
    if (viewport === "tablet") return workspacePreviewClassNames.cardFullTablet;
    return workspacePreviewClassNames.cardFullDesktop;
  }

  if (size === "wide") {
    if (viewport === "mobile") return workspacePreviewClassNames.cardWideMobile;
    if (viewport === "tablet") return workspacePreviewClassNames.cardWideTablet;
    return workspacePreviewClassNames.cardWideDesktop;
  }

  if (viewport === "mobile") return workspacePreviewClassNames.cardMetricMobile;
  if (viewport === "tablet") return workspacePreviewClassNames.cardMetricTablet;
  return workspacePreviewClassNames.cardMetricDesktop;
}
