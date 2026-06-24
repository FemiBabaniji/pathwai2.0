import { PUBLIC_PORTAL_OBSERVABILITY_DIMENSIONS } from "./observability";
import { PUBLIC_PORTAL_SUPPORT_DASHBOARDS } from "./support-dashboards";

export function renderPublicRuntimeSupportDashboardsMarkdown() {
  const lines: string[] = [];

  lines.push("# Public Runtime Support Dashboards");
  lines.push("");
  lines.push("This document is generated from `src/lib/public-runtime/shared/support-dashboards.ts`.");
  lines.push("It defines the canonical support dashboards and queries for wrong-family hits, legacy seam hits, redirect counts, descriptor mismatches, and immigration document diagnostics.");
  lines.push("");
  lines.push("## Standard Event Fields");
  lines.push("");
  lines.push(
    `Every public portal support event must carry: ${PUBLIC_PORTAL_OBSERVABILITY_DIMENSIONS.map((field) => `\`${field}\``).join(", ")}.`,
  );
  lines.push("");
  lines.push("## Dashboard Registry");
  lines.push("");

  for (const [index, dashboard] of PUBLIC_PORTAL_SUPPORT_DASHBOARDS.entries()) {
    lines.push(`### ${dashboard.title}`);
    lines.push("");
    lines.push(`Dashboard id: \`${dashboard.id}\``);
    lines.push("");
    lines.push(`Goal: ${dashboard.goal}`);
    lines.push("");
    lines.push(`Default window: \`${dashboard.defaultWindow}\``);
    lines.push("");
    lines.push(`Event filter: ${dashboard.eventFilter.map((event) => `\`${event}\``).join(", ")}`);
    lines.push("");
    lines.push(`Primary group-by: ${dashboard.groupBy.map((field) => `\`${field}\``).join(", ")}`);
    lines.push("");
    lines.push(`Example query: \`${dashboard.query}\``);
    lines.push("");
    lines.push("| Panel | Visualization | Event filter | Breakdown | Goal |");
    lines.push("| --- | --- | --- | --- | --- |");

    for (const panel of dashboard.panels) {
      lines.push(
        `| ${panel.title.replaceAll("|", "\\|")} | \`${panel.visualization}\` | ${panel.eventFilter.map((event) => `\`${event}\``).join(", ")} | ${panel.breakdown.map((field) => `\`${field}\``).join(", ")} | ${panel.goal.replaceAll("|", "\\|")} |`,
      );
    }

    if (index < PUBLIC_PORTAL_SUPPORT_DASHBOARDS.length - 1) {
      lines.push("");
    }
  }

  return `${lines.join("\n")}\n`;
}
