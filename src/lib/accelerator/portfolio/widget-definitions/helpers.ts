import type { PacketViewerRole } from "@/lib/packets/types";
import type {
  PortfolioImplementationPhase,
  PortfolioWidgetDefinition,
  PortfolioWidgetId,
} from "../schema";
import { getAcceleratorWidgetAppManifest } from "../widget-app-manifest";

export const FOUNDER_VIEWERS: readonly PacketViewerRole[] = [
  "client",
  "founder",
  "mentor",
  "investor",
  "operator",
  "admin",
];

export type LegacyPortfolioWidgetDefinition = Omit<
  PortfolioWidgetDefinition,
  "appManifest" | "tenantRecordPaths" | "portalDataPackPaths" | "portalPublishedPaths"
>;

export function byPhase<T extends PortfolioWidgetDefinition>(
  definitions: Record<string, T>,
  phase: PortfolioImplementationPhase,
) {
  return Object.values(definitions)
    .filter((definition) => definition.phase === phase)
    .sort((left, right) => left.layoutSlot.localeCompare(right.layoutSlot) || left.id.localeCompare(right.id));
}

function definePortfolioWidgetDefinition(
  definition: LegacyPortfolioWidgetDefinition,
): PortfolioWidgetDefinition {
  return {
    ...definition,
    appManifest: getAcceleratorWidgetAppManifest(definition.id),
    tenantRecordPaths: definition.canonicalPaths,
    portalDataPackPaths: definition.acceleratorPaths,
    portalPublishedPaths: definition.publishedPaths,
  };
}

export function buildPortfolioWidgetDefinitions(
  definitions: Record<PortfolioWidgetId, LegacyPortfolioWidgetDefinition>,
) {
  return Object.fromEntries(
    (Object.entries(definitions) as Array<[PortfolioWidgetId, LegacyPortfolioWidgetDefinition]>).map(([widgetId, definition]) => (
      [widgetId, definePortfolioWidgetDefinition(definition)]
    )),
  ) as Record<PortfolioWidgetId, PortfolioWidgetDefinition>;
}
