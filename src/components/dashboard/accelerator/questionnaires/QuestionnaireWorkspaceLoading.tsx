export function QuestionnaireWorkspaceLoading({
  workspaceLabel,
}: {
  workspaceLabel: string;
}) {
  return (
    <div className="min-h-screen bg-[#FBFBFA] px-6 py-8">
      <div className="mx-auto max-w-[1120px] space-y-6">
        <div className="space-y-3">
          <div className="h-4 w-28 animate-pulse rounded-full bg-[#ECE8DF]" />
          <div className="h-10 w-64 animate-pulse rounded-full bg-[#EFECE4]" />
          <div className="text-sm text-[#87857C]">{workspaceLabel}</div>
        </div>
        <div className="rounded-[24px] border border-[#E8E4DA] bg-white/90 p-5 shadow-[0_1px_2px_rgba(27,27,24,0.04)]">
          <div className="grid gap-4 md:grid-cols-2">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="space-y-3 rounded-[18px] border border-[#F1EEE6] p-4">
                <div className="h-5 w-40 animate-pulse rounded-full bg-[#EFECE4]" />
                <div className="h-3 w-full animate-pulse rounded-full bg-[#F5F2EA]" />
                <div className="h-3 w-[82%] animate-pulse rounded-full bg-[#F5F2EA]" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
