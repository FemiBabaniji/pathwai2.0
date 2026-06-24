import {
  getPortfolioWidgetModuleDefinition,
  type PortfolioMasonryShellColumn,
} from "../module-registry";
import type { PortfolioWidgetId } from "../schema";
import { getPortfolioWidgetDefinition } from "../widget-definitions";

export type PortfolioWidgetLedgerStoreKey =
  | "provenance"
  | "latestActivity"
  | "contextSubmissions"
  | "proposals"
  | "matchFeedback"
  | "documentProcessing";

type PortfolioWidgetPathBinding = {
  paths: readonly string[];
};

type PortfolioWidgetLedgerBinding = {
  reads: readonly PortfolioWidgetLedgerStoreKey[];
  writes: readonly PortfolioWidgetLedgerStoreKey[];
  emits: readonly string[];
};

export type PortfolioWidgetSystemWiring = {
  admin: {
    canAddToMasonry: boolean;
    defaultDesktopBand: ReturnType<typeof getPortfolioWidgetModuleDefinition>["shell"]["desktopBand"];
    defaultColumn: PortfolioMasonryShellColumn | null;
    startsPlaced: boolean;
  };
  portalDataPack: PortfolioWidgetPathBinding;
  tenantRecords: PortfolioWidgetPathBinding;
  portalPublished: PortfolioWidgetPathBinding;
  draft: {
    keys: readonly string[];
  };
  controller: {
    editablePaths: readonly string[];
  };
  portalLedger: PortfolioWidgetLedgerBinding;
  dataPacket: PortfolioWidgetPathBinding;
  records: PortfolioWidgetPathBinding;
  published: PortfolioWidgetPathBinding;
  ledger: PortfolioWidgetLedgerBinding;
};

const PORTFOLIO_WIDGET_LEDGER_WIRING: Record<PortfolioWidgetId, Omit<PortfolioWidgetSystemWiring["ledger"], "emits">> = {
  founder_identity: {
    reads: ["provenance", "contextSubmissions", "proposals"],
    writes: ["provenance", "contextSubmissions", "proposals"],
  },
  metric_strip: {
    reads: ["provenance", "proposals"],
    writes: ["provenance", "proposals"],
  },
  founder_snapshot: {
    reads: ["provenance", "latestActivity", "contextSubmissions", "proposals"],
    writes: ["provenance", "latestActivity", "contextSubmissions", "proposals"],
  },
  venture_summary: {
    reads: ["provenance", "latestActivity", "contextSubmissions", "proposals"],
    writes: ["provenance", "latestActivity", "contextSubmissions", "proposals"],
  },
  program_goals: {
    reads: ["provenance", "proposals"],
    writes: ["provenance", "proposals"],
  },
  open_to: {
    reads: ["provenance", "matchFeedback", "proposals"],
    writes: ["provenance", "matchFeedback", "proposals"],
  },
  readiness_scorecard: {
    reads: ["provenance", "latestActivity", "contextSubmissions", "documentProcessing"],
    writes: ["provenance", "latestActivity", "contextSubmissions", "documentProcessing"],
  },
  media_kit: {
    reads: ["provenance", "latestActivity", "contextSubmissions", "documentProcessing"],
    writes: ["provenance", "latestActivity", "contextSubmissions", "documentProcessing"],
  },
  tasks_list: {
    reads: ["provenance", "latestActivity", "contextSubmissions", "documentProcessing"],
    writes: ["provenance", "latestActivity", "contextSubmissions", "documentProcessing"],
  },
  announcements_feed: {
    reads: ["provenance", "latestActivity", "contextSubmissions", "documentProcessing"],
    writes: ["provenance", "latestActivity", "contextSubmissions", "documentProcessing"],
  },
  latest_activity: {
    reads: ["latestActivity", "contextSubmissions", "proposals", "matchFeedback", "documentProcessing"],
    writes: ["latestActivity"],
  },
  contact: {
    reads: ["provenance", "contextSubmissions", "proposals"],
    writes: ["provenance", "contextSubmissions", "proposals"],
  },
  venture_website: {
    reads: ["provenance", "contextSubmissions"],
    writes: ["provenance", "contextSubmissions"],
  },
  documents: {
    reads: ["provenance", "latestActivity", "contextSubmissions", "documentProcessing"],
    writes: ["provenance", "latestActivity", "contextSubmissions", "documentProcessing"],
  },
  intro_video: {
    reads: ["provenance", "contextSubmissions"],
    writes: ["provenance", "contextSubmissions"],
  },
};

export function getPortfolioWidgetSystemWiring(widgetId: PortfolioWidgetId): PortfolioWidgetSystemWiring {
  const definition = getPortfolioWidgetDefinition(widgetId);
  const module = getPortfolioWidgetModuleDefinition(widgetId);
  const ledger = PORTFOLIO_WIDGET_LEDGER_WIRING[widgetId];
  const composer = module.composer.enabled ? module.composer : null;
  const portalDataPack = {
    paths: definition.portalDataPackPaths,
  };
  const tenantRecords = {
    paths: definition.tenantRecordPaths,
  };
  const portalPublished = {
    paths: definition.portalPublishedPaths,
  };
  const portalLedger = {
    reads: ledger.reads,
    writes: ledger.writes,
    emits: definition.emittedEvents,
  };

  return {
    admin: {
      canAddToMasonry: module.composer.enabled,
      defaultDesktopBand: module.shell.desktopBand,
      defaultColumn: composer?.defaultColumn ?? null,
      startsPlaced: composer?.startsPlaced !== false,
    },
    portalDataPack,
    tenantRecords,
    portalPublished,
    draft: {
      keys: definition.draftKeys,
    },
    controller: {
      editablePaths: definition.controllerEditablePaths,
    },
    portalLedger,
    dataPacket: portalDataPack,
    records: tenantRecords,
    published: portalPublished,
    ledger: portalLedger,
  };
}
