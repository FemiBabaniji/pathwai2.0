"use client";

import { useEffect } from "react";
import { X } from "lucide-react";
import {
  AcceleratorTenantSidebarBody,
  type AcceleratorTenantSidebarProps,
} from "@/components/dashboard/accelerator/sidebar/AcceleratorTenantSidebar";

export function AcceleratorMobileNavigationDrawer({
  isOpen,
  onClose,
  ...sidebarProps
}: AcceleratorTenantSidebarProps & {
  isOpen: boolean;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!isOpen) return undefined;

    const previousOverflow = document.body.style.overflow;
    const previousTouchAction = document.body.style.touchAction;
    document.body.style.overflow = "hidden";
    document.body.style.touchAction = "none";

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    function handleResize() {
      if (window.innerWidth >= 1024) {
        onClose();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("resize", handleResize);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.body.style.touchAction = previousTouchAction;
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("resize", handleResize);
    };
  }, [isOpen, onClose]);

  return (
    <div
      aria-hidden={!isOpen}
      className={`fixed inset-0 z-[120] lg:hidden ${isOpen ? "pointer-events-auto" : "pointer-events-none"}`}
    >
      <button
        type="button"
        aria-label="Close workspace navigation"
        onClick={onClose}
        className={`absolute inset-0 bg-[rgba(16,16,15,0.32)] backdrop-blur-[3px] transition-opacity ${isOpen ? "opacity-100" : "opacity-0"}`}
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-label="Workspace navigation"
        className={`relative h-full w-[280px] max-w-[calc(100vw-32px)] border-r border-[rgba(27,27,24,0.08)] bg-[#FBFBFA] shadow-[0_16px_48px_rgba(15,15,14,0.18)] transition-transform duration-200 ease-out ${isOpen ? "translate-x-0" : "-translate-x-full"}`}
      >
        <div className="flex items-center justify-end px-[10px] pt-[10px]">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] text-[#46443E] transition hover:bg-[#F1F0EC] hover:text-[#1B1B18]"
          >
            <X className="h-[15px] w-[15px]" strokeWidth={1.8} />
            <span className="sr-only">Close workspace navigation</span>
          </button>
        </div>
        <AcceleratorTenantSidebarBody
          {...sidebarProps}
          onNavigate={onClose}
        />
      </div>
    </div>
  );
}
