import { PUBLIC_PORTAL_ERROR_MATRIX } from "./error-matrix";

export function renderPublicRuntimeErrorMatrixMarkdown() {
  const lines: string[] = [];

  lines.push("# Public Runtime Error Matrix");
  lines.push("");
  lines.push("This document is generated from `src/lib/public-runtime/shared/error-matrix.ts`.");
  lines.push("It defines the canonical response class for wrong-family requests, missing portals, and retired public routes.");
  lines.push("");
  lines.push("## Matrix");
  lines.push("");
  lines.push("| Case | Surface | Behavior | Status | Rule |");
  lines.push("| --- | --- | --- | --- | --- |");

  for (const entry of PUBLIC_PORTAL_ERROR_MATRIX) {
    lines.push(
      `| \`${entry.id}\` | \`${entry.surface}\` | \`${entry.behavior}\` | \`${entry.statusCode}\` | ${entry.rule.replaceAll("|", "\\|")} |`,
    );
  }

  return `${lines.join("\n")}\n`;
}
