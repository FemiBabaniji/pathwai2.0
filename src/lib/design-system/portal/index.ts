import type { CSSProperties } from "react";

export type PortalDesignSystemCssValue = string | number;

export type PortalDesignSystemCssVariables = CSSProperties & Record<`--${string}`, PortalDesignSystemCssValue>;

export type PortalDesignSystemVariableMap = Record<string, PortalDesignSystemCssValue>;

export type PortalDesignSystemCompatibilityAliases = Record<string, string>;

export type PortalDesignSystemSurfaceValues = {
  radius: {
    pageShell: number;
    card: number;
    innerCard: number;
    buttons: number;
    avatar: number;
    pills: number;
  };
  padding: {
    largeCard: number;
    mediumCard: number;
    compactCard: number;
    innerBlock: number;
  };
  cardShell: {
    border: string;
    background: string;
    shadow: string;
  };
};

export type PortalDesignSystemTokens = {
  id: string;
  label: string;
  namespace?: string;
  variables: PortalDesignSystemVariableMap;
  compatibilityAliases?: PortalDesignSystemCompatibilityAliases;
  surfaceValues: PortalDesignSystemSurfaceValues;
};

export type PortalDesignSystemCssVariableOptions = {
  namespace?: string;
  includeCompatibilityAliases?: boolean;
  aliasMode?: "reference" | "value";
};

export function createPortalDesignSystemCompatibilityAliases<T extends string>(
  tokenNames: readonly T[],
): Record<T, T> {
  return Object.fromEntries(tokenNames.map((tokenName) => [tokenName, tokenName])) as Record<T, T>;
}

function normalizeTokenName(name: string) {
  return name.startsWith("--") ? name.slice(2) : name;
}

function buildCssVariableName(namespace: string, tokenName: string) {
  return `--${namespace}-${normalizeTokenName(tokenName)}` as const;
}

function buildCompatibilityVariableName(aliasName: string) {
  return `--${normalizeTokenName(aliasName)}` as const;
}

export function createPortalDesignSystemCssVariables(
  tokens: PortalDesignSystemTokens,
  options: PortalDesignSystemCssVariableOptions = {},
): PortalDesignSystemCssVariables {
  const namespace = options.namespace ?? tokens.namespace ?? "portal";
  const includeCompatibilityAliases = options.includeCompatibilityAliases ?? true;
  const aliasMode = options.aliasMode ?? "reference";
  const cssVariables: Record<`--${string}`, PortalDesignSystemCssValue> = {};
  const normalizedVariables = Object.fromEntries(
    Object.entries(tokens.variables).map(([tokenName, value]) => [normalizeTokenName(tokenName), value]),
  );

  for (const [tokenName, value] of Object.entries(normalizedVariables)) {
    cssVariables[buildCssVariableName(namespace, tokenName)] = value;
  }

  if (includeCompatibilityAliases) {
    const aliases = tokens.compatibilityAliases
      ?? Object.fromEntries(Object.keys(normalizedVariables).map((tokenName) => [tokenName, tokenName]));

    for (const [aliasName, tokenName] of Object.entries(aliases)) {
      const normalizedTokenName = normalizeTokenName(tokenName);
      const value = normalizedVariables[normalizedTokenName];
      if (value === undefined) continue;

      cssVariables[buildCompatibilityVariableName(aliasName)] = aliasMode === "reference"
        ? `var(${buildCssVariableName(namespace, normalizedTokenName)})`
        : value;
    }
  }

  return cssVariables as PortalDesignSystemCssVariables;
}
