import type { AcceleratorWorkspaceRouteSearchParams } from "@/lib/accelerator/workspace-page";

export function readFirstStringParam(value: string | string[] | undefined) {
  if (typeof value === "string" && value.trim().length > 0) {
    return value.trim();
  }

  if (Array.isArray(value)) {
    const entry = value.find((item) => typeof item === "string" && item.trim().length > 0);
    return entry?.trim() ?? null;
  }

  return null;
}

export function appendSearchParam(params: URLSearchParams, key: string, value: string | string[] | undefined) {
  if (typeof value === "string") {
    params.append(key, value);
    return;
  }

  if (Array.isArray(value)) {
    for (const entry of value) {
      params.append(key, entry);
    }
  }
}

export function buildWorkspaceSearchParams(query: AcceleratorWorkspaceRouteSearchParams) {
  const search = new URLSearchParams();

  for (const [key, value] of Object.entries(query)) {
    appendSearchParam(search, key, value);
  }

  return search;
}
