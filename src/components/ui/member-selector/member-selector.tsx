"use client";

import * as React from "react";
import { AnimatePresence, LayoutGroup } from "framer-motion";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils";
import type { MemberSelectorProps } from "./types";
import { Avatar } from "./avatar";
import { AddButton } from "./add-button";
import { Dropdown } from "./dropdown";

const MemberSelector = React.forwardRef<HTMLDivElement, MemberSelectorProps>(
  (
    {
      members,
      selected,
      onChange,
      max,
      maxVisible = 5,
      label,
      className,
      dropdownMembers,
      dropdownSelected,
      onDropdownSelect,
      dropdownSearchPlaceholder,
      dropdownEmptyMessage,
      showAddButton = true,
    },
    ref,
  ) => {
    const [isOpen, setIsOpen] = React.useState(false);
    const [searchQuery, setSearchQuery] = React.useState("");
    const [pendingDropdownMemberId, setPendingDropdownMemberId] = React.useState<string | null>(null);
    const [dropdownPosition, setDropdownPosition] = React.useState<{ left: number; top: number } | null>(null);
    const containerRef = React.useRef<HTMLDivElement>(null);
    const dropdownRef = React.useRef<HTMLDivElement>(null);
    const triggerRef = React.useRef<HTMLDivElement>(null);
    const dropdownData = dropdownMembers ?? members;
    const resolvedDropdownSelected = dropdownSelected ?? selected;

    const updateDropdownPosition = React.useCallback(() => {
      const trigger = triggerRef.current;
      if (!trigger || typeof window === "undefined") return;

      const rect = trigger.getBoundingClientRect();
      const dropdownWidth = 288;
      const gutter = 12;
      const left = Math.min(
        Math.max(gutter, rect.right - dropdownWidth),
        window.innerWidth - dropdownWidth - gutter,
      );

      setDropdownPosition({
        left,
        top: rect.bottom + 8,
      });
    }, []);

    React.useEffect(() => {
      function handleClickOutside(event: MouseEvent) {
        const target = event.target as Node;
        const clickedSelector = containerRef.current?.contains(target);
        const clickedDropdown = dropdownRef.current?.contains(target);

        if (!clickedSelector && !clickedDropdown) {
          setIsOpen(false);
          setSearchQuery("");
        }
      }

      document.addEventListener("mousedown", handleClickOutside);
      return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    React.useEffect(() => {
      if (!isOpen) return undefined;

      updateDropdownPosition();

      const handleViewportChange = () => updateDropdownPosition();

      window.addEventListener("resize", handleViewportChange);
      window.addEventListener("scroll", handleViewportChange, true);

      return () => {
        window.removeEventListener("resize", handleViewportChange);
        window.removeEventListener("scroll", handleViewportChange, true);
      };
    }, [isOpen, updateDropdownPosition]);

    const sortedMembers = React.useMemo(() => {
      return [...members].sort((a, b) => {
        const aSelected = selected.includes(a.id);
        const bSelected = selected.includes(b.id);
        if (aSelected && !bSelected) return -1;
        if (!aSelected && bSelected) return 1;
        return 0;
      });
    }, [members, selected]);

    const visibleMembers = sortedMembers.slice(0, maxVisible);

    const toggleMember = (id: string) => {
      const isCurrentlySelected = selected.includes(id);

      if (isCurrentlySelected) {
        onChange(selected.filter((s) => s !== id));
      } else {
        if (max && selected.length >= max) return;
        onChange([...selected, id]);
      }
    };

    const handleDropdownSelect = async (id: string) => {
      if (!onDropdownSelect) {
        toggleMember(id);
        return;
      }

      try {
        setPendingDropdownMemberId(id);
        await onDropdownSelect(id);
        setIsOpen(false);
        setSearchQuery("");
      } finally {
        setPendingDropdownMemberId(null);
      }
    };

    return (
      <div ref={ref} className={cn("relative", className)}>
        {label ? (
          <div className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            {label}
          </div>
        ) : null}
        <div ref={containerRef} className="flex flex-wrap items-start gap-4">
          <LayoutGroup>
            {visibleMembers.map((member) => (
              <Avatar
                key={member.id}
                member={member}
                isSelected={selected.includes(member.id)}
                onClick={() => toggleMember(member.id)}
              />
            ))}

            {showAddButton ? (
              <div ref={triggerRef} className="relative">
                <AddButton
                  isOpen={isOpen}
                  onClick={() => {
                    if (!isOpen) {
                      updateDropdownPosition();
                    }
                    setIsOpen(!isOpen);
                  }}
                />
              </div>
            ) : null}
          </LayoutGroup>
        </div>

        {showAddButton && typeof document !== "undefined" ? createPortal(
          <AnimatePresence>
            {isOpen && dropdownPosition ? (
              <Dropdown
                ref={dropdownRef}
                members={dropdownData}
                selected={resolvedDropdownSelected}
                onSelect={(id) => {
                  void handleDropdownSelect(id);
                }}
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
                emptyMessage={dropdownEmptyMessage}
                pendingMemberId={pendingDropdownMemberId}
                searchPlaceholder={dropdownSearchPlaceholder}
                style={{
                  left: dropdownPosition.left,
                  top: dropdownPosition.top,
                }}
              />
            ) : null}
          </AnimatePresence>,
          document.body,
        ) : null}
      </div>
    );
  },
);

MemberSelector.displayName = "MemberSelector";

export { MemberSelector };
