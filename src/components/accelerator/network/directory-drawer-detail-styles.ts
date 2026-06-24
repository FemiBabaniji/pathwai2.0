export type DetailViewport = "mobile" | "desktop";

export const DETAIL_STYLES = {
  mobile: {
    headerClassName: "mb-[18px] flex items-start gap-[14px] max-[639px]:mb-4",
    titleClassName:
      "text-[18px] font-medium tracking-[-0.015em] text-[#1B1B18] max-[639px]:text-[20px] max-[639px]:font-semibold",
    subtitleClassName: "mt-0.5 text-[13px] text-[#87857C]",
    chipGapClassName: "mt-[10px] flex flex-wrap gap-[6px]",
    aboutBodyClassName: "text-[13px] leading-[1.55] text-[#46443E] max-[639px]:text-[13.5px]",
    tagGapClassName: "flex flex-wrap gap-[6px]",
    detailGridClassName:
      "grid grid-cols-[100px_1fr] gap-x-[14px] gap-y-[8px] text-[13px] max-[639px]:grid-cols-[92px_1fr]",
    sectionSpacingClassName: "mb-[18px]",
    sectionLabelTracking: "tracking-[0.04em]",
    whyCardClassName:
      "mb-[18px] rounded-[12px] border px-[14px] py-3 max-[639px]:rounded-[14px] max-[639px]:px-4 max-[639px]:py-[12px]",
    whyBodyClassName: "text-[13px] leading-[1.55] text-[#1B1B18] max-[639px]:text-[13.5px]",
    avatarVariant: "detail-mobile" as const,
    industryVariant: "detail-mobile" as const,
    stageVariant: "detail-mobile" as const,
  },
  desktop: {
    headerClassName: "mb-[18px] flex items-start gap-[14px]",
    titleClassName: "text-[18px] font-medium tracking-[-0.015em] text-[#1B1B18]",
    subtitleClassName: "mt-0.5 text-[13px] text-[#87857C]",
    chipGapClassName: "mt-[10px] flex flex-wrap gap-[6px]",
    aboutBodyClassName: "text-[13px] leading-[1.55] text-[#46443E]",
    tagGapClassName: "flex flex-wrap gap-1",
    detailGridClassName: "grid grid-cols-[110px_1fr] gap-x-[14px] gap-y-[6px] text-[13px]",
    sectionSpacingClassName: "mb-[18px]",
    sectionLabelTracking: "tracking-[0.04em]",
    whyCardClassName: "mb-[18px] rounded-[8px] border px-[14px] py-3",
    whyBodyClassName: "text-[13px] leading-[1.55] text-[#1B1B18]",
    avatarVariant: "detail-desktop" as const,
    industryVariant: "detail-desktop" as const,
    stageVariant: "detail-desktop" as const,
  },
} satisfies Record<
  DetailViewport,
  {
    headerClassName: string;
    titleClassName: string;
    subtitleClassName: string;
    chipGapClassName: string;
    aboutBodyClassName: string;
    tagGapClassName: string;
    detailGridClassName: string;
    sectionSpacingClassName: string;
    sectionLabelTracking: string;
    whyCardClassName: string;
    whyBodyClassName: string;
    avatarVariant: "detail-mobile" | "detail-desktop";
    industryVariant: "detail-mobile" | "detail-desktop";
    stageVariant: "detail-mobile" | "detail-desktop";
  }
>;
