export type AcceleratorDirectoryRouteSearchParams = {
  tenant?: string | string[];
  from?: string | string[];
  portal?: string | string[];
  token?: string | string[];
  invite?: string | string[];
  q?: string | string[];
  scope?: string | string[];
  mode?: string | string[];
};

export function readSearchValue(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] ?? null : value ?? null;
}
