import { createElement } from "react";
import { FileText, MessageSquareText, Plus, Sparkles } from "lucide-react";
import { summarizeFounderWidgetLabel } from "@/lib/accelerator/founder-profile-draft";
import type {
  CapturePreviewDirectiveOption,
  DocumentTargetWidgetOption,
  MenuOption,
  RequestStatusOrder,
  VisibilityScopeOption,
} from "./types";

export const MENU_OPTIONS: readonly MenuOption[] = [
  {
    value: "text",
    label: "Text",
    description: "Writing, response, pitch, or bio",
    accent: "#4C8BF5",
    icon: createElement(MessageSquareText, { size: 18 }),
  },
  {
    value: "document",
    label: "Document",
    description: "PDF, spreadsheet, or file link",
    accent: "#1DBA66",
    icon: createElement(FileText, { size: 18 }),
  },
  {
    value: "context",
    label: "Context",
    description: "Background info, not all founder-visible",
    accent: "#9B5DE5",
    icon: createElement(Sparkles, { size: 18 }),
  },
  {
    value: "update",
    label: "Update",
    description: "Progress note to Pathwai",
    accent: "#F0A020",
    icon: createElement(Plus, { size: 18 }),
  },
];

export const DOCUMENT_TARGET_WIDGET_OPTIONS: readonly DocumentTargetWidgetOption[] = [
  {
    value: "venture_summary",
    label: summarizeFounderWidgetLabel("venture_summary"),
  },
  {
    value: "founder_snapshot",
    label: summarizeFounderWidgetLabel("founder_snapshot"),
  },
  {
    value: "open_to",
    label: summarizeFounderWidgetLabel("open_to"),
  },
];

export const VISIBILITY_SCOPE_OPTIONS: readonly VisibilityScopeOption[] = [
  {
    value: "publishable_to_portal",
    label: "Publishable to portal",
    description: "Can become a founder-visible profile change after review.",
  },
  {
    value: "ai_only",
    label: "AI only",
    description: "Used for matching and reasoning without proposing a visible profile update.",
  },
  {
    value: "private_to_pathwai",
    label: "Private to Pathwai",
    description: "Saved for the Pathwai team without publishing it to the portal.",
  },
];

export const CAPTURE_PREVIEW_DIRECTIVES: readonly CapturePreviewDirectiveOption[] = [
  {
    value: "tighter",
    label: "Make it tighter",
  },
  {
    value: "founder_voice",
    label: "Keep more of my wording",
  },
  {
    value: "traction",
    label: "Focus on traction",
  },
  {
    value: "internal",
    label: "Keep this internal",
  },
];

export const REQUEST_STATUS_ORDER: RequestStatusOrder = [
  "requested",
  "due",
  "submitted",
  "review_needed",
  "done",
];

export const FOUNDER_CONTENT_SURFACE =
  "overflow-hidden rounded-[16px] border border-[rgba(0,0,0,0.05)] bg-[#FBFBFA] shadow-[0_1px_2px_rgba(0,0,0,0.04),0_16px_48px_rgba(0,0,0,0.08)] backdrop-blur";

export const FOUNDER_CONTENT_CARD = "rounded-[10px] border border-[rgba(27,27,24,0.08)] bg-white";

export const FOUNDER_CONTENT_ICON_BUTTON =
  "inline-flex h-7 w-7 items-center justify-center rounded-full border border-[rgba(27,27,24,0.14)] bg-transparent text-[#87857C] transition hover:bg-[#F1F0EC] hover:text-[#1B1B18] hover:border-[rgba(27,27,24,0.22)]";

export const FOUNDER_CONTENT_ACTION_BUTTON =
  "inline-flex h-8 items-center justify-center rounded-full border border-[rgba(27,27,24,0.14)] bg-white px-3.5 text-[12px] font-medium text-[#46443E] transition hover:bg-[#F6F5F2] hover:text-[#1B1B18] hover:border-[rgba(27,27,24,0.22)]";

export const FOUNDER_CONTENT_PRIMARY_BUTTON =
  "inline-flex h-8 items-center justify-center rounded-full bg-[#1B1B18] px-4 text-[12.5px] font-medium text-white shadow-[0_1px_2px_rgba(0,0,0,0.08)] transition hover:bg-black disabled:cursor-not-allowed disabled:opacity-45";

export const FOUNDER_CONTENT_KICKER = "text-[10.5px] font-medium uppercase tracking-[0.04em] text-[#87857C]";

export const FOUNDER_CONTENT_SCROLL_AREA =
  "scrollbar-subtle min-h-0 flex-1 overflow-y-auto overscroll-contain pr-1";

export const FOUNDER_CONTENT_CHIP =
  "inline-flex h-8 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full border px-3 py-1.5 text-[12px] font-medium leading-5 transition";

export const FOUNDER_CONTENT_CHIP_SELECTED =
  "border-[rgba(27,27,24,0.14)] bg-white text-[#1B1B18] shadow-[0_1px_0_rgba(255,255,255,0.7),0_6px_16px_rgba(34,31,25,0.08)]";

export const FOUNDER_CONTENT_CHIP_UNSELECTED =
  "border-transparent bg-transparent text-[#87857C] hover:bg-white/70 hover:text-[#1B1B18]";

export const FOUNDER_CONTENT_INPUT =
  "w-full rounded-[8px] border border-[rgba(27,27,24,0.14)] bg-white px-4 py-3 text-[14px] leading-6 text-[#1B1B18] outline-none transition placeholder:text-[#B6B3A8] focus:border-[#87857C] focus:shadow-[0_0_0_3px_rgba(27,27,24,0.05)]";

export const FOUNDER_CONTENT_TEXTAREA =
  "min-h-[240px] w-full resize-none border-0 bg-transparent p-0 text-[14.5px] leading-7 text-[#1B1B18] outline-none placeholder:text-[#B6B3A8]";

export const FOUNDER_CONTENT_SEGMENT_TRACK =
  "mt-2 inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-full bg-[#F1F0EC] p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden";

export const FOUNDER_CONTENT_HEADER_TRIGGER =
  "relative inline-flex min-h-[36px] items-center justify-center gap-2 rounded-full border border-[#E6E3DA] bg-white px-3.5 text-[13px] font-medium text-[#171717] shadow-[0_1px_0_rgba(255,255,255,0.72),0_10px_24px_rgba(24,23,20,0.06)] transition hover:bg-[#F7F6F2]";

export const FOUNDER_CONTENT_HEADER_ICON_TRIGGER = "h-[36px] w-[36px] px-0";

export const FOUNDER_CONTENT_HEADER_LABEL_TRIGGER = "px-3.5";
