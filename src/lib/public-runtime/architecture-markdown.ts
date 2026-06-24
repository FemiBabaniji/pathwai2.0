import crypto from "node:crypto";
import {
  PUBLIC_RUNTIME_ARCHITECTURE_FAMILIES,
  PUBLIC_RUNTIME_ARCHITECTURE_TRACKED_FILES,
} from "@/lib/public-runtime/architecture-doc";

type PublicRuntimeArchitectureFingerprintInput = Record<string, string>;

export function renderPublicRuntimeArchitectureFingerprint(input: PublicRuntimeArchitectureFingerprintInput) {
  const hash = crypto.createHash("sha256");

  for (const file of PUBLIC_RUNTIME_ARCHITECTURE_TRACKED_FILES) {
    hash.update(file);
    hash.update("\n");
    hash.update(input[file] ?? "");
    hash.update("\n---\n");
  }

  return hash.digest("hex").slice(0, 16);
}

export function renderPublicRuntimeArchitectureMarkdown(fingerprint: string) {
  const lines: string[] = [];

  lines.push("# Public Portal Runtime Architecture");
  lines.push("");
  lines.push("This document is generated from the public runtime boundary contract in `src/lib/public-runtime/architecture-doc.ts`.");
  lines.push("Runtime family is resolved once at the edge and then passed through the request. Family-specific handlers do not rediscover runtime from `portal_state`, `vertical`, room fields, or snapshot shape.");
  lines.push("");
  lines.push(`Boundary fingerprint: \`${fingerprint}\``);
  lines.push("");
  lines.push("## Resolution");
  lines.push("");
  lines.push("- Tenant provisioning and productization resolve `runtimeFamily` in `src/lib/portal/runtime-family.ts`.");
  lines.push("- Slug lookup plus descriptor resolution happen once in `src/lib/portal/public-boundary.ts`.");
  lines.push("- `src/lib/portal/public-route-guard.ts` and `src/lib/public-runtime/shared/boundary.ts` only guard, redirect, reject, and pass the descriptor forward.");
  lines.push("");
  lines.push("## Namespaces");
  lines.push("");
  lines.push("| Family | Page base | API base | Code root |");
  lines.push("| --- | --- | --- | --- |");

  for (const family of PUBLIC_RUNTIME_ARCHITECTURE_FAMILIES) {
    lines.push(
      `| \`${family.runtimeFamily}\` | \`${family.canonicalPageBase}\` | \`${family.canonicalApiBase}\` | \`${family.namespaceRoot}\` |`,
    );
  }

  lines.push("");
  lines.push("## Ownership Rules");
  lines.push("");
  for (const family of PUBLIC_RUNTIME_ARCHITECTURE_FAMILIES) {
    const label = `${family.runtimeFamily[0]?.toUpperCase() ?? ""}${family.runtimeFamily.slice(1)}`;
    lines.push(`- ${label} runtime code lives only under \`${family.namespaceRoot}\`.`);
  }
  lines.push("- Shared boundary code may resolve family, build canonical URLs, log, redirect, reject, and expose the service-role bridge. It may not render, load, or mutate family-specific runtime state.");
  lines.push("- `src/app/...` route files stay thin and re-export the handler from the matching family namespace.");
  lines.push("");
  lines.push("## Boundary Files");
  lines.push("");

  for (const family of PUBLIC_RUNTIME_ARCHITECTURE_FAMILIES) {
    lines.push(`### ${family.runtimeFamily}`);
    lines.push("");
    lines.push(`- Page handlers: ${family.pageHandlers.map((file) => `\`${file}\``).join(", ")}`);
    lines.push(`- Access entry: \`${family.accessHandler}\``);
    lines.push(`- Read entry: \`${family.readHandler}\``);
    lines.push(`- Loader: ${family.loaderFiles.map((file) => `\`${file}\``).join(", ")}`);
    lines.push(`- Mutation index: \`${family.mutationIndexFile}\``);
    lines.push("");
  }

  return `${lines.join("\n")}\n`;
}
