import { MetricStripDefault } from "./default";
import { MetricStripDrilldown } from "./drilldown";
import { MetricStripDropdown } from "./dropdown";
import type { WidgetRegistryEntry } from "../types";

export const metricStripWidget = {
  id: "metric_strip",
  surfaces: {
    mobile: MetricStripDefault,
    default: MetricStripDefault,
    dropdown: MetricStripDropdown,
    drilldown: MetricStripDrilldown,
  },
} satisfies WidgetRegistryEntry<"metric_strip">;
