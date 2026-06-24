import type { AcceleratorWidgetSetKey } from "@/lib/accelerator/productization";
import type { PortfolioWidgetId } from "./schema";

export const DEFAULT_WIDGET_SET_KEY: AcceleratorWidgetSetKey = "accelerator_portfolio_v1";

export type PortfolioComposerWidgetId = Exclude<
  PortfolioWidgetId,
  "founder_identity" | "latest_activity"
>;

export type PortfolioWidgetModuleCategory = "content" | "business" | "utility";
export type PortfolioWidgetShellDesktopBand =
  | "hero"
  | "masonry_column"
  | "masonry_full_width";

export type PortfolioMasonryShellColumn = "left" | "right";
export type PortfolioMasonryShellFullWidthWidget = {
  ownerColumn: PortfolioMasonryShellColumn;
  widgetId: PortfolioComposerWidgetId;
};
export type PortfolioMasonryShellLayout = {
  kind: "masonry";
  columns: Record<PortfolioMasonryShellColumn, readonly PortfolioComposerWidgetId[]>;
  fullWidth: readonly PortfolioMasonryShellFullWidthWidget[];
};

export type PortfolioWidgetModuleDefinition = {
  id: PortfolioWidgetId;
  name: string;
  category: PortfolioWidgetModuleCategory;
  shell: {
    desktopBand: PortfolioWidgetShellDesktopBand;
  };
  composer: {
    enabled: boolean;
    startsPlaced?: boolean;
    defaultColumn?: "left" | "right";
  };
  mobile: {
    priority: number | null;
    columnSpan: 1 | 2;
  };
};

export const PORTFOLIO_WIDGET_CATEGORY_LABELS = {
  content: { label: "Content" },
  business: { label: "Business" },
  utility: { label: "Utility" },
} as const satisfies Record<PortfolioWidgetModuleCategory, { label: string }>;

export const PORTFOLIO_WIDGET_MODULES = {
  founder_identity: {
    id: "founder_identity",
    name: "Founder Identity",
    category: "content",
    shell: {
      desktopBand: "hero",
    },
    composer: {
      enabled: false,
    },
    mobile: {
      priority: null,
      columnSpan: 2,
    },
  },
  metric_strip: {
    id: "metric_strip",
    name: "Portfolio Metrics",
    category: "business",
    shell: {
      desktopBand: "masonry_column",
    },
    composer: {
      enabled: true,
      startsPlaced: true,
      defaultColumn: "right",
    },
    mobile: {
      priority: 1,
      columnSpan: 2,
    },
  },
  founder_snapshot: {
    id: "founder_snapshot",
    name: "Founder Snapshot",
    category: "content",
    shell: {
      desktopBand: "masonry_column",
    },
    composer: {
      enabled: true,
      startsPlaced: true,
      defaultColumn: "left",
    },
    mobile: {
      priority: 2,
      columnSpan: 1,
    },
  },
  venture_summary: {
    id: "venture_summary",
    name: "Venture Summary",
    category: "business",
    shell: {
      desktopBand: "masonry_column",
    },
    composer: {
      enabled: true,
      startsPlaced: true,
      defaultColumn: "right",
    },
    mobile: {
      priority: 3,
      columnSpan: 1,
    },
  },
  program_goals: {
    id: "program_goals",
    name: "Program Goals",
    category: "business",
    shell: {
      desktopBand: "masonry_column",
    },
    composer: {
      enabled: true,
      startsPlaced: true,
      defaultColumn: "left",
    },
    mobile: {
      priority: 4,
      columnSpan: 2,
    },
  },
  open_to: {
    id: "open_to",
    name: "Open To",
    category: "utility",
    shell: {
      desktopBand: "masonry_full_width",
    },
    composer: {
      enabled: true,
      startsPlaced: true,
      defaultColumn: "right",
    },
    mobile: {
      priority: 5,
      columnSpan: 2,
    },
  },
  readiness_scorecard: {
    id: "readiness_scorecard",
    name: "Readiness Scorecard",
    category: "business",
    shell: {
      desktopBand: "masonry_column",
    },
    composer: {
      enabled: true,
      startsPlaced: false,
      defaultColumn: "left",
    },
    mobile: {
      priority: 6,
      columnSpan: 2,
    },
  },
  media_kit: {
    id: "media_kit",
    name: "Media Kit",
    category: "content",
    shell: {
      desktopBand: "masonry_column",
    },
    composer: {
      enabled: true,
      startsPlaced: false,
      defaultColumn: "right",
    },
    mobile: {
      priority: 7,
      columnSpan: 2,
    },
  },
  tasks_list: {
    id: "tasks_list",
    name: "My Tasks",
    category: "utility",
    shell: {
      desktopBand: "masonry_column",
    },
    composer: {
      enabled: true,
      startsPlaced: false,
      defaultColumn: "left",
    },
    mobile: {
      priority: 8,
      columnSpan: 2,
    },
  },
  announcements_feed: {
    id: "announcements_feed",
    name: "Announcements Feed",
    category: "utility",
    shell: {
      desktopBand: "masonry_column",
    },
    composer: {
      enabled: true,
      startsPlaced: false,
      defaultColumn: "left",
    },
    mobile: {
      priority: 9,
      columnSpan: 2,
    },
  },
  latest_activity: {
    id: "latest_activity",
    name: "Latest Activity",
    category: "utility",
    shell: {
      desktopBand: "masonry_column",
    },
    composer: {
      enabled: false,
    },
    mobile: {
      priority: null,
      columnSpan: 2,
    },
  },
  contact: {
    id: "contact",
    name: "Contact",
    category: "utility",
    shell: {
      desktopBand: "masonry_column",
    },
    composer: {
      enabled: true,
      startsPlaced: false,
      defaultColumn: "right",
    },
    mobile: {
      priority: 8,
      columnSpan: 2,
    },
  },
  venture_website: {
    id: "venture_website",
    name: "Website Embed",
    category: "content",
    shell: {
      desktopBand: "masonry_column",
    },
    composer: {
      enabled: true,
      startsPlaced: false,
      defaultColumn: "left",
    },
    mobile: {
      priority: 7,
      columnSpan: 2,
    },
  },
  documents: {
    id: "documents",
    name: "Documents",
    category: "business",
    shell: {
      desktopBand: "masonry_column",
    },
    composer: {
      enabled: true,
      startsPlaced: true,
      defaultColumn: "right",
    },
    mobile: {
      priority: 6,
      columnSpan: 2,
    },
  },
  intro_video: {
    id: "intro_video",
    name: "Video Embed",
    category: "content",
    shell: {
      desktopBand: "masonry_column",
    },
    composer: {
      enabled: true,
      startsPlaced: false,
      defaultColumn: "left",
    },
    mobile: {
      priority: 9,
      columnSpan: 2,
    },
  },
} as const satisfies Record<PortfolioWidgetId, PortfolioWidgetModuleDefinition>;
