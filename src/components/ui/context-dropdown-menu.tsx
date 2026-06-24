"use client";

import type { ReactNode } from "react";
import { StackDropdown } from "@/components/ui/stack-dropdown";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import {
  AtSign,
  ChevronRight,
  FolderOpen,
  LayoutGrid,
  Lightbulb,
  Package,
  Paperclip,
  Sparkles,
  Tag,
  Users,
  Zap,
} from "lucide-react";

export type ContextId =
  | "root"
  | "mention"
  | "skills"
  | "apps"
  | "products"
  | "orders"
  | "customers"
  | "collections";

export interface ContextItem {
  id: string;
  label: string;
  icon?: ReactNode;
  image?: string;
  shortcut?: string;
  badge?: string | number;
  onSelect?: () => void;
  pushContext?: ContextId;
}

const ROOT_ITEMS: ContextItem[] = [
  { id: "attach", label: "Attach", icon: <Paperclip className="size-4" /> },
  { id: "target", label: "Target", icon: <Sparkles className="size-4" /> },
  {
    id: "mention",
    label: "Mention",
    icon: <AtSign className="size-4" />,
    shortcut: "@",
    pushContext: "mention",
  },
  {
    id: "skills",
    label: "Skills",
    icon: <Zap className="size-4" />,
    shortcut: "/",
    pushContext: "skills",
  },
  { id: "thinking", label: "Thinking", icon: <Lightbulb className="size-4" /> },
  {
    id: "generate",
    label: "Generate app",
    icon: <LayoutGrid className="size-4" />,
  },
  {
    id: "apps",
    label: "Apps",
    icon: <LayoutGrid className="size-4" />,
    badge: 2,
    pushContext: "apps",
  },
];

const RESOURCES_ITEMS: ContextItem[] = [
  {
    id: "products",
    label: "Products",
    icon: <Tag className="size-4" />,
    pushContext: "products",
  },
  {
    id: "orders",
    label: "Orders",
    icon: <Package className="size-4" />,
    pushContext: "orders",
  },
  {
    id: "customers",
    label: "Customers",
    icon: <Users className="size-4" />,
    pushContext: "customers",
  },
  {
    id: "collections",
    label: "Collections",
    icon: <FolderOpen className="size-4" />,
    pushContext: "collections",
  },
];

const PRODUCTS = [
  { id: "1", label: "Golden Gate" },
  { id: "2", label: "Western Plains" },
  { id: "3", label: "Yellow Towel" },
  { id: "4", label: "Toronto Skyline" },
  { id: "5", label: "Flowery Field" },
  { id: "6", label: "Windy Poppies" },
  { id: "7", label: "Hazy Mid-rise" },
  { id: "8", label: "Easter Bouquet" },
];

const PRODUCT_GRADIENTS = [
  "from-fuchsia-300 via-purple-300 to-indigo-300",
  "from-sky-300 via-cyan-200 to-indigo-200",
  "from-amber-300 via-yellow-300 to-orange-300",
  "from-blue-300 via-cyan-300 to-sky-200",
  "from-lime-300 via-green-300 to-emerald-300",
  "from-emerald-300 via-green-400 to-teal-400",
  "from-orange-300 via-amber-400 to-yellow-300",
  "from-cyan-300 via-emerald-300 to-lime-300",
];

function ProductThumb({ id, label }: { id: string; label: string }) {
  const gradient =
    PRODUCT_GRADIENTS[(Number(id) - 1) % PRODUCT_GRADIENTS.length]!;
  const initials = label
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div
      className={cn(
        "flex size-6 shrink-0 items-center justify-center rounded-md bg-gradient-to-br text-[10px] font-medium text-white",
        gradient
      )}
      aria-hidden="true"
    >
      {initials}
    </div>
  );
}

const VIEWS: Record<
  ContextId,
  { id: ContextId; searchPlaceholder?: string; items: ContextItem[] }
> = {
  root: { id: "root", items: ROOT_ITEMS },
  mention: {
    id: "mention",
    searchPlaceholder: "Search resources",
    items: RESOURCES_ITEMS,
  },
  skills: {
    id: "skills",
    searchPlaceholder: "Search resources",
    items: RESOURCES_ITEMS,
  },
  apps: {
    id: "apps",
    searchPlaceholder: "Search resources",
    items: RESOURCES_ITEMS,
  },
  products: {
    id: "products",
    searchPlaceholder: "Search products",
    items: PRODUCTS.map((p) => ({ id: p.id, label: p.label })),
  },
  orders: { id: "orders", searchPlaceholder: "Search orders", items: [] },
  customers: {
    id: "customers",
    searchPlaceholder: "Search customers",
    items: [],
  },
  collections: {
    id: "collections",
    searchPlaceholder: "Search collections",
    items: [],
  },
};

interface ContextDropdownMenuProps {
  trigger?: ReactNode;
  className?: string;
}

export function ContextDropdownMenu({
  trigger,
  className,
}: ContextDropdownMenuProps) {
  return (
    <StackDropdown<ContextId, ContextItem>
      views={VIEWS}
      initial="root"
      trigger={trigger}
      width="w-72"
      maxHeight="max-h-64"
      slideSpeed={220}
      className={className}
      getNextId={(item) => item.pushContext}
      getItemKey={(item) => item.id}
      onItemSelect={(item) => item.onSelect?.()}
      renderItem={(item, { select, isActive }) => {
        const isProduct =
          "id" in item && Number.isInteger(Number((item as { id: string }).id));
        const hasNext = item.pushContext ?? item.shortcut;

        return (
          <DropdownMenuItem
            onSelect={(e) => {
              e.preventDefault();
              if (isActive) select();
            }}
            className="rounded-lg py-2"
          >
            {isProduct ? (
              <ProductThumb
                id={(item as { id: string }).id}
                label={item.label}
              />
            ) : (
              item.icon && (
                <span className="[&_svg]:text-muted-foreground [&_svg]:size-4 size-6 flex items-center justify-center">
                  {item.icon}
                </span>
              )
            )}
            <span className="flex-1 text-left">{item.label}</span>
            {item.badge != null && (
              <span className="text-xs text-muted-foreground">
                {item.badge}
              </span>
            )}
            {hasNext && (
              <span className="flex items-center gap-0.5 text-muted-foreground">
                {item.shortcut && (
                  <span className="text-xs">{item.shortcut}</span>
                )}
                <ChevronRight className="size-4" />
              </span>
            )}
          </DropdownMenuItem>
        );
      }}
    />
  );
}
