"use client";

import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { getInitials, type Member } from "./types";

interface DropdownProps {
  members: Member[];
  selected: string[];
  onSelect: (id: string) => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  style?: React.CSSProperties;
  emptyMessage?: string;
  pendingMemberId?: string | null;
  searchPlaceholder?: string;
}

export const Dropdown = React.forwardRef<HTMLDivElement, DropdownProps>(function Dropdown({
  members,
  selected,
  onSelect,
  searchQuery,
  onSearchChange,
  style,
  emptyMessage = "No members found",
  pendingMemberId = null,
  searchPlaceholder = "Search members...",
}, ref) {
  const inputRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const filteredMembers = React.useMemo(() => {
    const query = searchQuery.toLowerCase();
    const hasSelectionState = selected.length > 0;
    return members
      .filter((m) => (
        m.name.toLowerCase().includes(query)
        || m.email?.toLowerCase().includes(query)
      ))
      .sort((a, b) => {
        if (!hasSelectionState) return 0;
        const aSelected = selected.includes(a.id);
        const bSelected = selected.includes(b.id);
        if (aSelected && !bSelected) return -1;
        if (!aSelected && bSelected) return 1;
        return 0;
      });
  }, [members, searchQuery, selected]);

  const hasSelectionState = selected.length > 0;

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: -10, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -10, scale: 0.95 }}
      transition={{ duration: 0.2, ease: "easeOut" }}
      style={style}
      className="fixed z-[120] w-72 overflow-hidden rounded-xl border border-border bg-popover shadow-lg"
    >
      <div className="border-b border-border p-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            ref={inputRef}
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={searchPlaceholder}
            className="w-full rounded-lg border border-transparent bg-muted/50 py-2 pl-9 pr-3 text-sm text-muted-foreground outline-none transition-colors placeholder:text-muted-foreground focus:border-primary/50 focus:bg-background"
          />
        </div>
      </div>

      <div className="max-h-64 overflow-y-auto [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-muted-foreground/20 hover:[&::-webkit-scrollbar-thumb]:bg-muted-foreground/30 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar]:w-1.5">
        <AnimatePresence mode="popLayout">
          {filteredMembers.map((member, index) => {
            const isSelected = selected.includes(member.id);
            const isPending = pendingMemberId === member.id;

            return (
              <motion.button
                key={member.id}
                layout
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 10 }}
                transition={{ delay: index * 0.02, duration: 0.15 }}
                onClick={() => onSelect(member.id)}
                disabled={Boolean(pendingMemberId)}
                className={cn(
                  "flex w-full items-center gap-3 px-3 py-2.5 transition-colors disabled:cursor-wait disabled:opacity-60",
                  isSelected
                    ? "bg-primary/5 hover:bg-primary/10"
                    : "hover:bg-muted/50",
                )}
              >
                <div
                  className={cn(
                    "h-9 w-9 flex-shrink-0 overflow-hidden rounded-full transition-all duration-200",
                    hasSelectionState && !isSelected && "grayscale opacity-60",
                  )}
                >
                  {member.avatar ? (
                    <img
                      src={member.avatar}
                      alt={member.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div
                      className={cn(
                        "flex h-full w-full items-center justify-center text-xs font-medium",
                        hasSelectionState && isSelected
                          ? "bg-primary/10 text-primary"
                          : "bg-muted text-muted-foreground",
                      )}
                    >
                      {getInitials(member.name)}
                    </div>
                  )}
                </div>

                <div className="min-w-0 flex-1 text-left">
                  <div
                    className={cn(
                      "truncate text-sm font-medium transition-colors",
                      hasSelectionState
                        ? (isSelected ? "text-foreground" : "text-foreground/80")
                        : "text-foreground",
                    )}
                  >
                    {member.name}
                  </div>
                  {member.email ? (
                    <div className="truncate text-xs text-muted-foreground">
                      {isPending ? "Assigning..." : member.email}
                    </div>
                  ) : null}
                </div>

                {hasSelectionState ? (
                  <div
                    className={cn(
                      "flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full transition-all duration-200",
                      isSelected
                        ? "bg-primary"
                        : "border-2 border-muted-foreground/30",
                    )}
                  >
                    {isSelected ? (
                      <motion.div
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        transition={{ type: "spring", stiffness: 500, damping: 30 }}
                      >
                        <Check
                          className="h-3 w-3 text-primary-foreground"
                          strokeWidth={3}
                        />
                      </motion.div>
                    ) : null}
                  </div>
                ) : null}
              </motion.button>
            );
          })}
        </AnimatePresence>

        {filteredMembers.length === 0 ? (
          <div className="px-3 py-8 text-center text-sm text-muted-foreground">
            {emptyMessage}
          </div>
        ) : null}
      </div>
    </motion.div>
  );
});
