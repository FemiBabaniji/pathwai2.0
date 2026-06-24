"use client";

import * as React from "react";
import { CheckIcon, ChevronDownIcon } from "lucide-react";
import { Select as SelectPrimitive } from "radix-ui";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

type PortalTone = "neutral" | "success" | "magic";

const PORTAL_DROPDOWN_VARS = {
  surface: "var(--color-bfn-surface, #FFFFFF)",
  surfaceAlt: "var(--color-bfn-surface-alt, #F6F5F2)",
  ink: "var(--color-bfn-ink, #1B1B18)",
  ink2: "var(--color-bfn-ink-2, #46443E)",
  ink3: "var(--color-bfn-ink-3, #87857C)",
  ink4: "var(--color-bfn-ink-4, #B6B3A8)",
  line: "var(--color-bfn-line, rgba(27, 27, 24, 0.08))",
  line2: "var(--color-bfn-line-2, rgba(27, 27, 24, 0.14))",
  ok: "var(--color-bfn-ok, #1F7A4D)",
  okSoft: "var(--color-bfn-ok-soft, #EAF5EE)",
  magic: "var(--color-bfn-magic, #5B3FCC)",
  magicSoft: "var(--color-bfn-magic-soft, #F2EEFC)",
  popShadow: "var(--color-bfn-pop-shadow, 0 1px 2px rgba(10,10,8,0.04), 0 10px 24px rgba(10,10,8,0.08))",
} as const;

function portalToneStyles(tone: PortalTone) {
  if (tone === "success") {
    return {
      background: PORTAL_DROPDOWN_VARS.ok,
      halo: "rgba(31, 122, 77, 0.12)",
    };
  }

  if (tone === "magic") {
    return {
      background: PORTAL_DROPDOWN_VARS.magic,
      halo: "rgba(91, 63, 204, 0.12)",
    };
  }

  return {
    background: PORTAL_DROPDOWN_VARS.ink4,
    halo: "transparent",
  };
}

const PORTAL_FONT_STYLE = {
  fontFamily: "Inter, -apple-system, system-ui, sans-serif",
  fontFeatureSettings: '"cv11", "ss01", "ss03"',
  WebkitFontSmoothing: "antialiased",
} as const;

const PORTAL_MONO_FONT_STYLE = {
  fontFamily: '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace',
  WebkitFontSmoothing: "antialiased",
} as const;

export function PortalStatusDot({
  tone = "neutral",
  className,
}: {
  tone?: PortalTone;
  className?: string;
}) {
  const styles = portalToneStyles(tone);
  return (
    <span
      aria-hidden="true"
      className={cn("inline-block h-[6px] w-[6px] shrink-0 rounded-full", className)}
      style={{
        background: styles.background,
        boxShadow: styles.halo === "transparent" ? "none" : `0 0 0 4px ${styles.halo}`,
      }}
    />
  );
}

export function PortalDropdown(
  props: React.ComponentProps<typeof DropdownMenu>,
) {
  return <DropdownMenu {...props} />;
}

export function PortalDropdownTrigger({
  children,
  className,
  icon,
  trailing,
  showChevron = true,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  icon?: React.ReactNode;
  trailing?: React.ReactNode;
  showChevron?: boolean;
}) {
  return (
    <DropdownMenuTrigger asChild>
      <button
        type="button"
        className={cn(
          "inline-flex h-[30px] items-center gap-2 rounded-[8px] border px-3 text-[12px] font-medium",
          className,
        )}
        style={{
          borderColor: PORTAL_DROPDOWN_VARS.line,
          background: PORTAL_DROPDOWN_VARS.surface,
          color: PORTAL_DROPDOWN_VARS.ink2,
          boxShadow: "0 1px 0 rgba(27,27,24,0.02)",
          letterSpacing: "-0.005em",
          ...PORTAL_FONT_STYLE,
        }}
        {...props}
      >
        {icon ?? null}
        <span className="truncate">{children}</span>
        {trailing ?? null}
        {showChevron ? <ChevronDownIcon className="ml-auto h-[14px] w-[14px] shrink-0" style={{ color: PORTAL_DROPDOWN_VARS.ink4 }} strokeWidth={1.8} /> : null}
      </button>
    </DropdownMenuTrigger>
  );
}

export function PortalDropdownContent({
  className,
  sideOffset = 6,
  ...props
}: React.ComponentProps<typeof DropdownMenuContent>) {
  return (
    <DropdownMenuContent
      sideOffset={sideOffset}
      className={cn(
        "z-[130] overflow-hidden rounded-[12px] border bg-white p-0 shadow-none",
        className,
      )}
      style={{
        borderColor: PORTAL_DROPDOWN_VARS.line,
        boxShadow: PORTAL_DROPDOWN_VARS.popShadow,
        ...PORTAL_FONT_STYLE,
      }}
      {...props}
    />
  );
}

export function PortalDropdownSection({
  children,
  className,
  divided = false,
  padded = true,
}: {
  children: React.ReactNode;
  className?: string;
  divided?: boolean;
  padded?: boolean;
}) {
  return (
    <div
      className={cn(
        "grid gap-2",
        padded ? "px-[14px] py-[14px]" : "",
        divided ? "border-t" : "",
        className,
      )}
      style={divided ? { borderColor: "rgba(27,27,24,0.05)" } : undefined}
    >
      {children}
    </div>
  );
}

export function PortalDropdownActionRow({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex items-center gap-1.5", className)}>
      {children}
    </div>
  );
}

export function PortalDropdownTitle({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn("text-[13px]", className)}
      style={{
        color: PORTAL_DROPDOWN_VARS.ink,
        fontWeight: 550,
        letterSpacing: "-0.008em",
        ...PORTAL_FONT_STYLE,
      }}
    >
      {children}
    </div>
  );
}

export function PortalDropdownSubtext({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn("text-[11.5px]", className)}
      style={{
        color: PORTAL_DROPDOWN_VARS.ink3,
        ...PORTAL_FONT_STYLE,
      }}
    >
      {children}
    </div>
  );
}

export function PortalDropdownMetaText({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn("text-[11px]", className)}
      style={{
        color: PORTAL_DROPDOWN_VARS.ink4,
        ...PORTAL_FONT_STYLE,
      }}
    >
      {children}
    </div>
  );
}

export function PortalDropdownMonoText({
  children,
  className,
  uppercase = false,
  size = "value",
}: {
  children: React.ReactNode;
  className?: string;
  uppercase?: boolean;
  size?: "label" | "value" | "inline";
}) {
  const styles = size === "label"
    ? {
      fontSize: "9.5px",
      letterSpacing: "0.1em",
      textTransform: "uppercase" as const,
      color: PORTAL_DROPDOWN_VARS.ink3,
    }
    : size === "inline"
      ? {
        fontSize: "11.5px",
        letterSpacing: "0.02em",
        color: PORTAL_DROPDOWN_VARS.ink,
      }
      : {
        fontSize: "24px",
        letterSpacing: "0.08em",
        color: PORTAL_DROPDOWN_VARS.ink,
      };

  return (
    <div
      className={cn("font-medium leading-none", className)}
      style={{
        ...styles,
        textTransform: uppercase ? "uppercase" : styles.textTransform,
        ...PORTAL_MONO_FONT_STYLE,
      }}
    >
      {children}
    </div>
  );
}

export function PortalSelect(
  props: React.ComponentProps<typeof SelectPrimitive.Root>,
) {
  return <SelectPrimitive.Root {...props} />;
}

export const PortalSelectValue = SelectPrimitive.Value;

export function PortalSelectTrigger({
  children,
  className,
  icon,
  label,
  showChevron = true,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Trigger> & {
  icon?: React.ReactNode;
  label?: React.ReactNode;
  showChevron?: boolean;
}) {
  return (
    <SelectPrimitive.Trigger
      className={cn(
        "inline-flex h-[30px] items-center gap-2 rounded-[8px] border px-3 text-[12px]",
        className,
      )}
      style={{
        borderColor: PORTAL_DROPDOWN_VARS.line,
        background: PORTAL_DROPDOWN_VARS.surface,
        color: PORTAL_DROPDOWN_VARS.ink2,
        boxShadow: "0 1px 0 rgba(27,27,24,0.02)",
        letterSpacing: "-0.005em",
        ...PORTAL_FONT_STYLE,
      }}
      {...props}
    >
      {icon ?? null}
      {label ? (
        <span className="shrink-0 font-medium" style={{ color: PORTAL_DROPDOWN_VARS.ink2 }}>
          {label}
        </span>
      ) : null}
      <span className="min-w-0 flex-1 truncate text-left text-[12.5px] font-medium" style={{ color: PORTAL_DROPDOWN_VARS.ink }}>
        {children}
      </span>
      {showChevron ? (
        <SelectPrimitive.Icon asChild>
          <ChevronDownIcon className="h-[14px] w-[14px] shrink-0" style={{ color: PORTAL_DROPDOWN_VARS.ink4 }} strokeWidth={1.8} />
        </SelectPrimitive.Icon>
      ) : null}
    </SelectPrimitive.Trigger>
  );
}

export function PortalSelectContent({
  children,
  className,
  position = "popper",
  sideOffset = 6,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Content>) {
  return (
    <SelectPrimitive.Portal>
      <SelectPrimitive.Content
        position={position}
        sideOffset={sideOffset}
        className={cn(
          "z-[130] overflow-hidden rounded-[12px] border bg-white p-1",
          className,
        )}
        style={{
          borderColor: PORTAL_DROPDOWN_VARS.line,
          boxShadow: PORTAL_DROPDOWN_VARS.popShadow,
          ...PORTAL_FONT_STYLE,
        }}
        {...props}
      >
        <SelectPrimitive.Viewport>
          {children}
        </SelectPrimitive.Viewport>
      </SelectPrimitive.Content>
    </SelectPrimitive.Portal>
  );
}

export function PortalSelectItem({
  children,
  className,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Item>) {
  return (
    <SelectPrimitive.Item
      className={cn(
        "relative flex min-h-[30px] cursor-default items-center rounded-[8px] px-8 py-1.5 text-[12.5px] font-medium outline-none data-[highlighted]:bg-[#F7F6F3] data-[state=checked]:text-[var(--color-bfn-ink,#1B1B18)]",
        className,
      )}
      style={{
        color: PORTAL_DROPDOWN_VARS.ink2,
        background: "transparent",
        letterSpacing: "-0.005em",
        ...PORTAL_FONT_STYLE,
      }}
      {...props}
    >
      <span className="pointer-events-none absolute left-2.5 flex h-4 w-4 items-center justify-center">
        <SelectPrimitive.ItemIndicator>
          <CheckIcon className="h-3.5 w-3.5" strokeWidth={2} />
        </SelectPrimitive.ItemIndicator>
      </span>
      <SelectPrimitive.ItemText>{children}</SelectPrimitive.ItemText>
    </SelectPrimitive.Item>
  );
}
