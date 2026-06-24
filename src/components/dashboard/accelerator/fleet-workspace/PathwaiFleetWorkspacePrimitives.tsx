import type { ReactNode } from "react";

export function FleetWorkspaceShell(args: {
  detail: ReactNode;
  header: ReactNode;
  rail: ReactNode;
}) {
  return (
    <main className="min-h-screen bg-[#FBFBFA] text-[#1B1B18]">
      {args.header}

      <section className="mx-auto w-full max-w-[1080px] px-4 pb-8 pt-[14px] sm:px-6 sm:pb-20 sm:pt-6 lg:px-7">
        <div className="grid gap-3 lg:grid-cols-[320px_minmax(0,1fr)] lg:items-start">
          <div className="min-w-0 lg:sticky lg:top-[88px]">{args.rail}</div>
          <div className="min-w-0">{args.detail}</div>
        </div>
      </section>
    </main>
  );
}
