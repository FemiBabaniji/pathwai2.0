import type { AcceleratorRenderableSection } from "./types";
import {
  ContentBandSection,
  HeroSection,
  InsightStackSection,
  MetricsGridSection,
  ResourceShelfSection,
  TagGroupsSection,
  TeamGridSection,
  type AcceleratorSectionTheme,
} from "./AcceleratorSectionRendererLayouts";

export function AcceleratorSectionRenderer({
  section,
  theme,
}: {
  section: AcceleratorRenderableSection;
  theme: AcceleratorSectionTheme;
}) {
  switch (section.kind) {
    case "hero":
      return <HeroSection section={section} theme={theme} />;
    case "content_band":
      return <ContentBandSection section={section} theme={theme} />;
    case "metrics_grid":
      return <MetricsGridSection section={section} theme={theme} />;
    case "insight_stack":
      return <InsightStackSection section={section} theme={theme} />;
    case "tag_groups":
      return <TagGroupsSection section={section} theme={theme} />;
    case "team_grid":
      return <TeamGridSection section={section} theme={theme} />;
    case "resource_shelf":
    default:
      return <ResourceShelfSection section={section} theme={theme} />;
  }
}
