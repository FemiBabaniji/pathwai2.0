import { LEGACY_DEPRECATION_REGISTER } from "@/lib/portal/legacy-deprecation-register";

export function renderLegacyDeprecationRegisterMarkdown() {
  const lines: string[] = [];

  lines.push("# Legacy Deprecation Register");
  lines.push("");
  lines.push("This document is generated from the canonical register in `src/lib/portal/legacy-deprecation-register.ts`.");
  lines.push("Every legacy public-runtime seam must have telemetry, an owner, a current phase, and an explicit deletion condition.");
  lines.push("");
  lines.push("Telemetry event: `legacy_seam_hit`.");
  lines.push("Use `telemetryKey` to segment route redirects, fallbacks, and adapters in logs or dashboards.");
  lines.push("");
  lines.push("## Phase Guide");
  lines.push("");
  lines.push("- `observe`: telemetry is live and the seam is still needed while backfill or migration work drains usage.");
  lines.push("- `drain`: the canonical replacement is live; no new callers allowed; remove after a zero-hit window.");
  lines.push("- `delete`: there should be no live callers left; remove in the next scheduled cleanup change.");
  lines.push("");
  lines.push("## Register");
  lines.push("");

  if (LEGACY_DEPRECATION_REGISTER.length === 0) {
    lines.push("No active legacy seams remain.");
    return `${lines.join("\n")}\n`;
  }

  lines.push("| Seam | Kind | Phase | Owner | Telemetry | Files | Replacement | Delete when |");
  lines.push("| --- | --- | --- | --- | --- | --- | --- | --- |");

  for (const entry of LEGACY_DEPRECATION_REGISTER) {
    const files = entry.files.map((file) => `\`${file}\``).join("<br />");
    const notes = "notes" in entry ? entry.notes : undefined;
    const replacement = `${entry.summary} Replacement: ${entry.replacement}${notes ? ` ${notes}` : ""}`.replaceAll("|", "\\|");
    const deleteWhen = entry.deleteWhen.replaceAll("|", "\\|");
    lines.push(
      `| \`${entry.id}\` | \`${entry.kind}\` | \`${entry.phase}\` | \`${entry.owner}\` | \`${entry.telemetryKey}\` | ${files} | ${replacement} | ${deleteWhen} |`,
    );
  }

  return `${lines.join("\n")}\n`;
}
