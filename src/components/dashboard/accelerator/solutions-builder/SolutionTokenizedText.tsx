import type { MouseEvent, ReactNode } from "react";
import { workspaceTokenEditorClassNames } from "@/components/dashboard/accelerator/ui/AcceleratorWorkspaceBuilderTokens";

const TOKEN_PATTERN = /\{([^{}]+)\}/g;

export function extractTokenPaths(value?: string | null): string[] {
  if (!value) return [];
  const tokens = new Set<string>();
  for (const match of value.matchAll(TOKEN_PATTERN)) {
    if (match[1]) tokens.add(match[1]);
  }
  return [...tokens];
}

export function tokenizedValues(values: readonly (string | null | undefined)[]) {
  const tokens = new Set<string>();
  for (const value of values) {
    extractTokenPaths(value).forEach((token) => tokens.add(token));
  }
  return [...tokens];
}

export function SolutionTokenizedText({
  activeToken,
  children,
  onTokenClick,
  widgetId,
}: {
  activeToken?: string | null;
  children: ReactNode;
  onTokenClick?: (widgetId: string, token: string) => void;
  widgetId?: string;
}): ReactNode {
  const text = normalizeTokenText(children);
  const parts: ReactNode[] = [];
  let lastIndex = 0;

  for (const match of text.matchAll(TOKEN_PATTERN)) {
    const token = match[1];
    if (!token || match.index === undefined) continue;
    if (match.index > lastIndex) parts.push(text.slice(lastIndex, match.index));
    parts.push(
      <span
        className={[
          workspaceTokenEditorClassNames.token,
          activeToken === token ? workspaceTokenEditorClassNames.tokenActive : "",
        ].filter(Boolean).join(" ")}
        data-token={token}
        data-token-editable=""
        key={`${token}.${match.index}`}
        onClick={(event: MouseEvent<HTMLSpanElement>) => {
          if (!widgetId || !onTokenClick) return;
          event.stopPropagation();
          onTokenClick(widgetId, token);
        }}
      >
        {`{${token}}`}
      </span>,
    );
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < text.length) parts.push(text.slice(lastIndex));
  return parts.length ? parts : text;
}

function normalizeTokenText(children: ReactNode): string {
  if (children === null || children === undefined || typeof children === "boolean") return "";
  if (typeof children === "string" || typeof children === "number") return String(children);
  if (Array.isArray(children)) return children.map(normalizeTokenText).join("");
  return "";
}
