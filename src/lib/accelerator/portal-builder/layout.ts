import type {
  PortalBlockInstance,
  PortalBlueprint,
  PortalGridBreakpoint,
  PortalGridLayoutV1,
  PortalLayoutCell,
  PortalWidgetSizePreset,
} from "./blueprints";

export const PORTAL_GRID_ROW_HEIGHT = 88;
export const PORTAL_GRID_BREAKPOINT_COLUMNS: Record<PortalGridBreakpoint, number> = {
  desktop: 12,
  tablet: 6,
  mobile: 1,
};

const SIZE_PRESETS: Record<PortalWidgetSizePreset, Omit<PortalLayoutCell, "instanceId" | "x" | "y" | "sizePreset">> = {
  small: { w: 3, h: 2, minW: 2, minH: 2 },
  medium: { w: 4, h: 3, minW: 3, minH: 2 },
  wide: { w: 6, h: 3, minW: 4, minH: 2 },
  large: { w: 6, h: 5, minW: 4, minH: 3 },
  hero: { w: 12, h: 5, minW: 6, minH: 3 },
};

export function buildPortalGridLayout(
  instances: readonly PortalBlockInstance[],
): PortalGridLayoutV1 {
  return {
    kind: "grid_v1",
    columns: 12,
    rowHeight: PORTAL_GRID_ROW_HEIGHT,
    breakpoints: {
      desktop: packPortalGridCells(instances, "desktop"),
      tablet: packPortalGridCells(instances, "tablet"),
      mobile: packPortalGridCells(instances, "mobile"),
    },
  };
}

export function ensurePortalGridBlueprint(blueprint: PortalBlueprint): PortalBlueprint {
  const page = blueprint.pages[0];
  if (!page) return blueprint;

  const layout = page.layout.kind === "grid_v1"
    ? normalizePortalGridLayout(page.layout, blueprint.blockInstances)
    : buildPortalGridLayout(blueprint.blockInstances);

  return {
    ...blueprint,
    pages: blueprint.pages.map((candidate) => (
      candidate.pageId === page.pageId ? { ...candidate, layout } : candidate
    )),
  };
}

export function normalizePortalGridLayout(
  layout: PortalGridLayoutV1,
  instances: readonly PortalBlockInstance[],
): PortalGridLayoutV1 {
  return {
    ...layout,
    columns: 12,
    breakpoints: {
      desktop: normalizeCells(layout.breakpoints.desktop, instances, "desktop"),
      tablet: normalizeCells(layout.breakpoints.tablet, instances, "tablet"),
      mobile: normalizeCells(layout.breakpoints.mobile, instances, "mobile"),
    },
  };
}

export function updatePortalGridLayout(
  blueprint: PortalBlueprint,
  layout: PortalGridLayoutV1,
): PortalBlueprint {
  const page = blueprint.pages[0];
  if (!page) return blueprint;
  return {
    ...blueprint,
    pages: blueprint.pages.map((candidate) => (
      candidate.pageId === page.pageId ? { ...candidate, layout } : candidate
    )),
  };
}

export function getPortalGridLayout(blueprint: PortalBlueprint): PortalGridLayoutV1 {
  const grid = ensurePortalGridBlueprint(blueprint).pages[0]?.layout;
  if (!grid || grid.kind !== "grid_v1") {
    throw new Error("Portal blueprint is missing grid_v1 layout.");
  }
  return grid;
}

export function resizePortalGridCell(
  layout: PortalGridLayoutV1,
  breakpoint: PortalGridBreakpoint,
  instanceId: string,
  sizePreset: PortalWidgetSizePreset,
): PortalGridLayoutV1 {
  const nextCells = layout.breakpoints[breakpoint].map((cell) => (
    cell.instanceId === instanceId
      ? { ...cell, ...cellSizeForPreset(sizePreset, breakpoint), sizePreset }
      : cell
  ));

  return {
    ...layout,
    breakpoints: {
      ...layout.breakpoints,
      [breakpoint]: reflowPortalGridCells(nextCells, breakpoint),
    },
  };
}

export function replacePortalGridCells(
  layout: PortalGridLayoutV1,
  breakpoint: PortalGridBreakpoint,
  cells: readonly PortalLayoutCell[],
): PortalGridLayoutV1 {
  return {
    ...layout,
    breakpoints: {
      ...layout.breakpoints,
      [breakpoint]: reflowPortalGridCells(cells, breakpoint),
    },
  };
}

export function reflowPortalGridCells(
  cells: readonly PortalLayoutCell[],
  breakpoint: PortalGridBreakpoint,
): readonly PortalLayoutCell[] {
  let cursorX = 0;
  let cursorY = 0;
  let rowH = 0;
  const columns = PORTAL_GRID_BREAKPOINT_COLUMNS[breakpoint];

  return cells.map((cell) => {
    const width = Math.min(Math.max(cell.w, 1), columns);
    if (cursorX + width > columns) {
      cursorX = 0;
      cursorY += rowH;
      rowH = 0;
    }
    const next = { ...cell, x: cursorX, y: cursorY, w: width };
    cursorX += width;
    rowH = Math.max(rowH, cell.h);
    return next;
  });
}

function packPortalGridCells(
  instances: readonly PortalBlockInstance[],
  breakpoint: PortalGridBreakpoint,
) {
  const cells = instances.map((instance) => {
    const sizePreset = instance.style?.sizePreset ?? "medium";
    return {
      instanceId: instance.instanceId,
      x: 0,
      y: 0,
      ...cellSizeForPreset(sizePreset, breakpoint),
      sizePreset,
    };
  });
  return reflowPortalGridCells(cells, breakpoint);
}

function normalizeCells(
  cells: readonly PortalLayoutCell[],
  instances: readonly PortalBlockInstance[],
  breakpoint: PortalGridBreakpoint,
) {
  const existing = new Map(cells.map((cell) => [cell.instanceId, cell]));
  return reflowPortalGridCells(instances.map((instance) => {
    const current = existing.get(instance.instanceId);
    if (current) return current;
    const sizePreset = instance.style?.sizePreset ?? "medium";
    return {
      instanceId: instance.instanceId,
      x: 0,
      y: 0,
      ...cellSizeForPreset(sizePreset, breakpoint),
      sizePreset,
    };
  }), breakpoint);
}

function cellSizeForPreset(
  preset: PortalWidgetSizePreset,
  breakpoint: PortalGridBreakpoint,
) {
  if (breakpoint === "mobile") return { w: 1, h: SIZE_PRESETS[preset].h, minW: 1, minH: SIZE_PRESETS[preset].minH };
  if (breakpoint === "tablet") {
    const base = SIZE_PRESETS[preset];
    return { ...base, w: Math.min(base.w, 6), minW: Math.min(base.minW, 3) };
  }
  return SIZE_PRESETS[preset];
}
