export function AcceleratorWorkspacePaneLoading({
  variant = "workspace",
}: {
  variant?: "directory" | "workspace";
}) {
  const showWideRows = variant === "directory";

  return (
    <div className="flex h-full flex-col gap-5 px-6 py-5 md:px-8">
      <div className="space-y-3">
        <div className="h-4 w-40 animate-pulse rounded-full bg-[#E8E5DD]" />
        <div className="h-10 w-72 animate-pulse rounded-full bg-[#EFECE4]" />
        <div className="h-4 w-80 max-w-full animate-pulse rounded-full bg-[#F3F1EB]" />
      </div>

      <div className="rounded-[24px] border border-[#E8E4DA] bg-white/85 p-4 shadow-[0_1px_2px_rgba(27,27,24,0.04)]">
        <div className="flex flex-wrap gap-3">
          <div className="h-12 w-full animate-pulse rounded-[18px] bg-[#F5F2EA]" />
          <div className="h-10 w-32 animate-pulse rounded-[14px] bg-[#F3EFE7]" />
          <div className="h-10 w-24 animate-pulse rounded-[14px] bg-[#F3EFE7]" />
        </div>
      </div>

      <div className="rounded-[24px] border border-[#E8E4DA] bg-white/85 p-4 shadow-[0_1px_2px_rgba(27,27,24,0.04)]">
        <div className="space-y-3">
          {Array.from({ length: showWideRows ? 6 : 4 }).map((_, index) => (
            <div
              key={index}
              className="flex items-center gap-4 rounded-[18px] border border-[#F1EEE6] px-4 py-4"
            >
              <div className="h-10 w-10 shrink-0 animate-pulse rounded-full bg-[#ECE8DF]" />
              <div className="min-w-0 flex-1 space-y-2">
                <div className="h-4 w-40 animate-pulse rounded-full bg-[#EFECE4]" />
                <div className="h-3 w-56 max-w-full animate-pulse rounded-full bg-[#F5F2EA]" />
              </div>
              <div className="hidden h-8 w-24 animate-pulse rounded-full bg-[#F3EFE7] md:block" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
