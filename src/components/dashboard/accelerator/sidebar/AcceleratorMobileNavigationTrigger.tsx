"use client";

import { Menu } from "lucide-react";

export function AcceleratorMobileNavigationTrigger({
  onClick,
}: {
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] text-[#46443E] transition hover:bg-[#F1F0EC] active:scale-[0.92] active:bg-[#F1F0EC] lg:hidden"
    >
      <Menu className="h-5 w-5" strokeWidth={1.6} />
      <span className="sr-only">Open workspace navigation</span>
    </button>
  );
}
