import type { LoadedAcceleratorTemplate } from "@/lib/accelerator/repositories/template-repository.types";
import type { AcceleratorDataPack, AcceleratorPresentation } from "@/lib/accelerator/packet/types";
import type { ResolvedAcceleratorTenantProductConfig } from "@/lib/accelerator/productization";
import type { PortfolioStoredState } from "@/lib/accelerator/portfolio/provenance";
import type { DataPacket, WidgetInstance } from "@/lib/packets/types";
import type { BfnContactItem, BfnPortfolioViewModel } from "@/components/accelerator/shell/bfn-view-model";
import { buildBfnPortfolioViewModel } from "@/components/accelerator/shell/bfn-view-model";

export type BfnPortfolioPacketVisibleData = {
  founder: BfnPortfolioViewModel["founder"];
  metrics: BfnPortfolioViewModel["metrics"];
  snapshot: BfnPortfolioViewModel["snapshot"];
  venture: BfnPortfolioViewModel["venture"];
  meta?: BfnPortfolioViewModel["meta"];
  goals: BfnPortfolioViewModel["goals"];
  openTo: BfnPortfolioViewModel["openTo"];
  assets: BfnPortfolioViewModel["assets"];
  contact: BfnContactItem[];
  utility: {
    backLabel: string;
    backHref: string;
  };
};

export type BfnPortfolioPacketInternalData = {
  acceleratorDataPack: AcceleratorDataPack;
  acceleratorPresentation: AcceleratorPresentation;
  portfolioState?: PortfolioStoredState | null;
};

export type BfnPortfolioPacketSystemData = {
  tenantName: string | null;
  accentColor: string | null;
  currentStage: string | null;
  readinessScore: number;
  readinessLabel: string;
  productConfig: ResolvedAcceleratorTenantProductConfig | null;
};

function lower(value: string | null | undefined) {
  return (value ?? "").toLowerCase();
}

function buildContactItemsWithHref(
  items: BfnPortfolioViewModel["contact"],
  dataPack: AcceleratorDataPack,
) {
  const founder = dataPack.founder;
  const startup = dataPack.startup;
  const scheduleResource = dataPack.documents.resources.find((resource) => (
    resource.kind === "link"
    && Boolean(resource.href)
    && (
      lower(resource.href).includes("calendly.com")
      || lower(resource.href).includes("cal.com")
      || lower(resource.label).includes("schedule")
      || lower(resource.description).includes("schedule")
    )
  ));

  return items.map((item) => {
    if (item.kind === "email") {
      return {
        ...item,
        href: founder.email ? `mailto:${founder.email}` : null,
      };
    }

    if (item.kind === "phone") {
      const phone = founder.phone?.replace(/\s+/g, "");
      return {
        ...item,
        href: phone ? `tel:${phone}` : null,
      };
    }

    if (item.kind === "schedule" || item.kind === "website" || item.kind === "link" || item.kind === "linkedin") {
      return {
        ...item,
        href:
          item.kind === "schedule"
            ? scheduleResource?.href ?? startup.demoUrl ?? null
            : item.kind === "website"
              ? startup.website ?? null
              : founder.link ?? null,
      };
    }

    return item;
  });
}

export function buildBfnPortfolioPacket(args: {
  packetId: string;
  engagementId: string;
  template: LoadedAcceleratorTemplate;
  dataPack: AcceleratorDataPack;
  presentation: AcceleratorPresentation;
  portfolioState?: PortfolioStoredState | null;
  createdAt?: string | null;
  updatedAt?: string | null;
}) {
  const viewModel = buildBfnPortfolioViewModel(args.dataPack, args.presentation);
  const createdAt = args.createdAt ?? new Date().toISOString();
  const updatedAt = args.updatedAt ?? createdAt;
  const visible: BfnPortfolioPacketVisibleData = {
    founder: viewModel.founder,
    metrics: viewModel.metrics,
    snapshot: viewModel.snapshot,
    venture: viewModel.venture,
    meta: viewModel.meta,
    goals: viewModel.goals,
    openTo: viewModel.openTo,
    assets: viewModel.assets,
    contact: buildContactItemsWithHref(viewModel.contact, args.dataPack),
    utility: {
      backLabel: "Back to directory",
      backHref: args.template.productConfig?.paths.directory ?? "/directory",
    },
  };
  const internal: BfnPortfolioPacketInternalData = {
    acceleratorDataPack: args.dataPack,
    acceleratorPresentation: args.presentation,
    portfolioState: args.portfolioState ?? null,
  };
  const system: BfnPortfolioPacketSystemData = {
    tenantName: args.dataPack.branding.tenantName,
    accentColor: args.dataPack.branding.accentColor,
    currentStage: args.dataPack.startup.stage,
    readinessScore: args.presentation.readinessScore,
    readinessLabel: args.presentation.readinessLabel,
    productConfig: args.template.productConfig ?? null,
  };

  const packet: DataPacket = {
    id: args.packetId,
    engagementId: args.engagementId,
    packetType: "founder_portfolio",
    schemaVersion: "founder_portfolio.v1",
    version: args.template.version ?? 1,
    status: "published",
    visibility: "client_visible",
    data: {
      visible: visible as unknown as Record<string, unknown>,
      internal: internal as unknown as Record<string, unknown>,
      system: system as unknown as Record<string, unknown>,
    },
    meta: {
      createdAt,
      updatedAt,
      sourceSummary: [
        "accelerator_data_pack",
        "accelerator_presentation",
        "bfn_founder_profile_projection",
      ],
      completeness: {
        score: args.presentation.readinessScore,
        label: args.presentation.readinessLabel,
        missingFields: [],
      },
    },
  };

  return packet;
}

export function buildBfnPortfolioWidgetInstances(packetId: string): WidgetInstance[] {
  return [
    {
      id: "bfn-top-utility",
      packetId,
      widgetType: "bfn_top_utility",
      shellRegion: "utility",
      orderIndex: 0,
      binding: {
        mode: "direct",
        paths: ["visible.utility", "visible.founder", "visible.venture"],
        resolver: "bfnTopUtility",
      },
      visibility: "client_visible",
      editable: false,
    },
    {
      id: "bfn-founder-identity",
      packetId,
      widgetType: "founder_identity",
      shellRegion: "hero",
      orderIndex: 1,
      binding: {
        mode: "direct",
        paths: ["visible.founder"],
        resolver: "founderIdentity",
      },
      visibility: "client_visible",
      editable: true,
    },
    {
      id: "bfn-metric-strip",
      packetId,
      widgetType: "metric_strip",
      shellRegion: "metrics",
      orderIndex: 2,
      binding: {
        mode: "direct",
        paths: ["visible.metrics"],
        resolver: "metricStrip",
      },
      visibility: "client_visible",
      editable: true,
    },
    {
      id: "bfn-founder-snapshot",
      packetId,
      widgetType: "founder_snapshot",
      shellRegion: "main_left",
      orderIndex: 3,
      binding: {
        mode: "direct",
        paths: ["visible.snapshot"],
        resolver: "founderSnapshot",
      },
      visibility: "client_visible",
      editable: true,
    },
    {
      id: "bfn-venture-summary",
      packetId,
      widgetType: "venture_summary",
      shellRegion: "main_right",
      orderIndex: 4,
      binding: {
        mode: "direct",
        paths: ["visible.venture"],
        resolver: "ventureSummary",
      },
      visibility: "client_visible",
      editable: true,
    },
    {
      id: "bfn-program-goals",
      packetId,
      widgetType: "program_goals",
      shellRegion: "main_right",
      orderIndex: 5,
      binding: {
        mode: "derived",
        paths: ["visible.goals", "system.readinessScore"],
        resolver: "programGoals",
      },
      visibility: "client_visible",
      editable: true,
    },
    {
      id: "bfn-open-to",
      packetId,
      widgetType: "open_to",
      shellRegion: "network",
      orderIndex: 6,
      binding: {
        mode: "direct",
        paths: ["visible.openTo"],
        resolver: "openTo",
      },
      visibility: "client_visible",
      editable: true,
    },
    {
      id: "bfn-latest-activity",
      packetId,
      widgetType: "latest_activity",
      shellRegion: "main_left",
      orderIndex: 7,
      binding: {
        mode: "derived",
        paths: ["visible.meta", "system.readinessLabel"],
        resolver: "latestActivity",
      },
      visibility: "client_visible",
      editable: false,
    },
    {
      id: "bfn-contact",
      packetId,
      widgetType: "contact",
      shellRegion: "footer",
      orderIndex: 8,
      binding: {
        mode: "direct",
        paths: ["visible.contact"],
        resolver: "contact",
      },
      visibility: "client_visible",
      editable: true,
    },
  ];
}
