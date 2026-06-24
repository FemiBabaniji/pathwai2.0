import type { CSSProperties, HTMLAttributes, ReactNode } from "react";
import {
  createPortalDesignSystemCssVariables,
  type PortalDesignSystemCssVariables,
  type PortalDesignSystemTokens,
} from "@/lib/design-system/portal";

type PortalDesignSystemScopeElement = "div" | "main" | "section";

export type PortalDesignSystemScopeProps = Omit<HTMLAttributes<HTMLElement>, "children" | "style"> & {
  as?: PortalDesignSystemScopeElement;
  children: ReactNode;
  cssVariables?: PortalDesignSystemCssVariables;
  designSystem: PortalDesignSystemTokens;
  includeCompatibilityAliases?: boolean;
  style?: CSSProperties;
};

export function PortalDesignSystemScope({
  as: Component = "div",
  children,
  cssVariables,
  designSystem,
  includeCompatibilityAliases = true,
  style,
  ...domProps
}: PortalDesignSystemScopeProps) {
  const resolvedCssVariables = cssVariables
    ?? createPortalDesignSystemCssVariables(designSystem, { includeCompatibilityAliases });

  return (
    <Component
      {...domProps}
      data-portal-design-system={designSystem.id}
      style={{
        ...resolvedCssVariables,
        ...style,
      }}
    >
      {children}
    </Component>
  );
}
