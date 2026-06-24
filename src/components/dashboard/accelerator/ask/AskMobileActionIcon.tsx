"use client";

import { Clock3, Download, SendHorizontal, Sparkles, UserRound } from "lucide-react";

export function AskMobileActionIcon({ label }: { label: string }) {
  const normalized = label.toLowerCase();
  if (normalized.includes("campaign")) return <SendHorizontal className="h-3 w-3 text-[#87857C]" strokeWidth={1.8} />;
  if (normalized.includes("mentor") || normalized.includes("match")) return <UserRound className="h-3 w-3 text-[#87857C]" strokeWidth={1.8} />;
  if (normalized.includes("weekly") || normalized.includes("schedule") || normalized.includes("recurring")) {
    return <Clock3 className="h-3 w-3 text-[#87857C]" strokeWidth={1.8} />;
  }
  if (normalized.includes("export")) return <Download className="h-3 w-3 text-[#87857C]" strokeWidth={1.8} />;
  return <Sparkles className="h-3 w-3 text-[#87857C]" strokeWidth={1.8} />;
}
