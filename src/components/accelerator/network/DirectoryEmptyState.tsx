"use client";

export function DirectoryEmptyState({
  body,
  title,
}: {
  body: string;
  title: string;
}) {
  return (
    <div className="rounded-[10px] border border-[rgba(27,27,24,0.08)] bg-white px-6 py-10 text-center max-[639px]:rounded-[14px] max-[639px]:px-5 max-[639px]:py-8">
      <div className="text-[17px] font-medium text-[#1B1B18] max-[639px]:text-[19px]">
        {title}
      </div>
      <p className="mx-auto mt-3 max-w-[44ch] text-[14px] leading-7 text-[#87857C] max-[639px]:text-[15px] max-[639px]:leading-[1.7]">
        {body}
      </p>
    </div>
  );
}
