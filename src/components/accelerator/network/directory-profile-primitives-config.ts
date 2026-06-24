export type AvatarVariant = "table" | "card" | "detail-mobile" | "detail-desktop";
export type IndustryVariant = "table" | "card" | "detail-mobile" | "detail-desktop";
export type StageVariant = "table" | "card" | "detail-mobile" | "detail-desktop";
export type ReasonVariant = "table" | "card";

export const AVATAR_VARIANTS: Record<AvatarVariant, { className: string; dark: boolean }> = {
  table: { className: "grid h-7 w-7 place-items-center rounded-full text-[11px] font-[550]", dark: false },
  card: { className: "grid h-10 w-10 shrink-0 place-items-center rounded-full text-[13px] font-[550]", dark: false },
  "detail-mobile": {
    className: "grid h-14 w-14 shrink-0 place-items-center rounded-full text-[18px] font-[550] max-[639px]:h-[60px] max-[639px]:w-[60px] max-[639px]:text-[19px]",
    dark: false,
  },
  "detail-desktop": {
    className: "grid h-14 w-14 shrink-0 place-items-center rounded-full text-[18px] font-[550]",
    dark: true,
  },
};

export const INDUSTRY_VARIANTS: Record<
  IndustryVariant,
  { chipClassName: string; overflowClassName?: string }
> = {
  table: {
    chipClassName: "rounded-[4px] border border-[rgba(27,27,24,0.08)] bg-[#F6F5F2] px-[7px] py-[2px] text-[11px] text-[#46443E]",
    overflowClassName: "px-1 py-[2px] text-[11px] text-[#87857C]",
  },
  card: {
    chipClassName: "rounded-[5px] border border-[rgba(27,27,24,0.08)] bg-[#F6F5F2] px-[7px] py-[2px] text-[11px] text-[#46443E]",
    overflowClassName: "inline-flex items-center rounded-[5px] bg-[#F6F5F2] px-[7px] py-[2px] text-[11px] text-[#87857C]",
  },
  "detail-mobile": {
    chipClassName: "rounded-[6px] border border-[rgba(27,27,24,0.08)] bg-[#F6F5F2] px-[8px] py-[3px] text-[11.5px] text-[#46443E]",
  },
  "detail-desktop": {
    chipClassName: "rounded-[4px] border border-[rgba(27,27,24,0.08)] bg-[#F6F5F2] px-[7px] py-[2px] text-[11.5px] text-[#46443E]",
  },
};

export const STAGE_VARIANTS: Record<
  StageVariant,
  { wrapperClassName: string; labelClassName?: string; cohortClassName?: string; dot: boolean; pill: boolean }
> = {
  table: { wrapperClassName: "inline-flex items-center gap-[5px] text-[12px] text-[#46443E]", cohortClassName: "mt-0.5 truncate text-[11.5px] text-[#87857C]", dot: true, pill: false },
  card: { wrapperClassName: "inline-flex items-center gap-[5px] text-[#46443E]", labelClassName: "text-[11.5px]", dot: true, pill: false },
  "detail-mobile": {
    wrapperClassName: "inline-flex items-center gap-[5px] rounded-[6px] border border-[rgba(27,27,24,0.08)] bg-[#F6F5F2] px-[8px] py-[3px] text-[11.5px] text-[#46443E]",
    dot: true,
    pill: true,
  },
  "detail-desktop": {
    wrapperClassName: "rounded-[4px] border border-[rgba(27,27,24,0.08)] bg-[#F6F5F2] px-[7px] py-[2px] text-[11.5px] text-[#46443E]",
    dot: false,
    pill: true,
  },
};

export const REASON_VARIANTS: Record<ReasonVariant, string> = {
  table: "mt-[6px] inline-flex max-w-full items-center gap-[6px] rounded-[4px] px-2 py-[3px] text-[11.5px]",
  card: "mt-3 inline-flex max-w-full items-start gap-[6px] rounded-[8px] px-3 py-[7px] text-[11.5px] leading-[1.4]",
};
