import Link from "next/link";
import { SourceFilterDropdownMenu } from "./components/ui/source-filter-dropdown-menu";

export default function ScrollGridDemo() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#fcfcfb] px-6 py-10 text-zinc-950">
      <div className="mx-auto flex w-full max-w-[860px] flex-col gap-4">
        <div className="flex justify-end">
          <SourceFilterDropdownMenu />
        </div>

        <div className="overflow-hidden rounded-[24px] border border-black/8 bg-white shadow-[0_12px_40px_rgba(0,0,0,0.06)]">
          <div className="flex items-center justify-between border-b border-black/6 bg-[#f6f6f4] px-4 py-3">
            <div className="flex items-center gap-2">
              <span className="size-2.5 rounded-full bg-[#ff5f57]" />
              <span className="size-2.5 rounded-full bg-[#febc2e]" />
              <span className="size-2.5 rounded-full bg-[#28c840]" />
            </div>
            <div className="flex min-w-0 items-center justify-center rounded-full border border-black/6 bg-white px-3 py-1 text-[11px] text-zinc-500 shadow-[0_1px_1px_rgba(0,0,0,0.03)]">
              portal.artefact.app/acme-capital
            </div>
            <div className="w-14" />
          </div>

          <div className="grid min-h-[700px] gap-0 md:grid-cols-[1fr_320px]">
            <div className="border-b border-black/6 bg-[#f8f8f6] p-6 md:border-b-0 md:border-r">
              <div className="rounded-[26px] border border-black/6 bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-zinc-400">
                      Client portal
                    </p>
                    <h2 className="mt-2 text-[28px] font-medium tracking-[-0.03em] text-zinc-950">
                      Acme Capital diligence room
                    </h2>
                    <p className="mt-3 max-w-[44ch] text-[14px] leading-6 text-zinc-500">
                      Studio preview of what the client sees once source ingestion is filtered and
                      approved for publication.
                    </p>
                  </div>
                  <span className="rounded-full bg-zinc-100 px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.12em] text-zinc-500">
                    Active
                  </span>
                </div>

                <div className="mt-6 grid gap-4 md:grid-cols-[1.05fr_0.95fr]">
                  <section className="rounded-[22px] border border-black/6 bg-[#fcfcfb] p-4">
                    <p className="text-[11px] uppercase tracking-[0.16em] text-zinc-400">
                      Welcome widget
                    </p>
                    <h3 className="mt-3 text-[22px] font-medium tracking-[-0.03em] text-zinc-950">
                      Everything your team needs for diligence, in one portal
                    </h3>
                    <p className="mt-3 text-[13px] leading-6 text-zinc-500">
                      Approved files, summaries, invoices, and updates are pulled from selected
                      systems and surfaced here as client-visible widgets.
                    </p>
                    <div className="mt-5 flex flex-wrap gap-2">
                      {["Google Drive", "HubSpot", "Gmail", "Stripe"].map((item) => (
                        <span
                          key={item}
                          className="rounded-full border border-black/6 bg-white px-3 py-1.5 text-[12px] font-medium text-zinc-700"
                        >
                          {item}
                        </span>
                      ))}
                    </div>
                  </section>

                  <section className="rounded-[22px] border border-black/6 bg-white p-4">
                    <p className="text-[11px] uppercase tracking-[0.16em] text-zinc-400">
                      Progress widget
                    </p>
                    <div className="mt-4 space-y-3">
                      {[
                        ["Discovery materials approved", "Complete"],
                        ["CRM timeline synced", "Live"],
                        ["Commercial packet ready", "In review"],
                      ].map(([label, status]) => (
                        <div
                          key={label}
                          className="flex items-center justify-between rounded-2xl border border-black/6 bg-[#fbfbfa] px-3 py-3"
                        >
                          <span className="text-[13px] font-medium text-zinc-700">{label}</span>
                          <span className="text-[11px] text-zinc-500">{status}</span>
                        </div>
                      ))}
                    </div>
                  </section>
                </div>

                <div className="mt-4 grid gap-4 md:grid-cols-2">
                  <section className="rounded-[22px] border border-black/6 bg-white p-4">
                    <p className="text-[11px] uppercase tracking-[0.16em] text-zinc-400">
                      Documents widget
                    </p>
                    <div className="mt-4 space-y-3">
                      {[
                        ["Investment memo.pdf", "Updated 2h ago"],
                        ["Management notes.docx", "Synced from Drive"],
                        ["Diligence request list.xlsx", "Shared with client"],
                      ].map(([label, meta]) => (
                        <div key={label} className="rounded-2xl bg-[#fbfbfa] px-3 py-3">
                          <div className="text-[13px] font-medium text-zinc-800">{label}</div>
                          <div className="mt-1 text-[11px] text-zinc-500">{meta}</div>
                        </div>
                      ))}
                    </div>
                  </section>

                  <section className="rounded-[22px] border border-black/6 bg-white p-4">
                    <p className="text-[11px] uppercase tracking-[0.16em] text-zinc-400">
                      Next steps widget
                    </p>
                    <div className="mt-4 space-y-3">
                      {[
                        "Confirm the final diligence checklist",
                        "Review the synced CRM timeline",
                        "Upload the remaining legal schedules",
                      ].map((item) => (
                        <div
                          key={item}
                          className="flex items-start gap-3 rounded-2xl bg-[#fbfbfa] px-3 py-3"
                        >
                          <span className="mt-1 size-2 rounded-full bg-zinc-300" />
                          <span className="text-[13px] leading-5 text-zinc-700">{item}</span>
                        </div>
                      ))}
                    </div>
                  </section>
                </div>
              </div>
            </div>

            <div className="bg-[#fcfcfb] p-6">
              <div className="flex h-full flex-col rounded-[22px] border border-black/6 bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
                <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-zinc-400">
                  Shared link
                </p>
                <Link
                  href="/portal/acme-capital"
                  className="mt-2 block text-[15px] font-medium text-zinc-950 underline decoration-zinc-300 underline-offset-4"
                >
                  Open client portal preview
                </Link>
                <div className="mt-5 space-y-3">
                  {[
                    ["Docs & files", "126 synced items"],
                    ["CRM records", "42 account objects"],
                    ["Communications", "18 approved threads"],
                    ["Billing events", "7 live invoice updates"],
                  ].map(([label, value]) => (
                    <div
                      key={label}
                      className="flex items-center justify-between rounded-2xl border border-black/6 bg-[#fbfbfa] px-4 py-3"
                    >
                      <span className="text-[13px] font-medium text-zinc-700">{label}</span>
                      <span className="text-[12px] text-zinc-500">{value}</span>
                    </div>
                  ))}
                </div>
                <div className="mt-auto pt-6">
                  <div className="rounded-2xl border border-black/6 bg-[#fbfbfa] p-4">
                    <p className="text-[11px] uppercase tracking-[0.16em] text-zinc-400">
                      Preview frame
                    </p>
                    <div className="mt-3 aspect-[4/5] rounded-[18px] border border-black/6 bg-white p-3 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
                      <div className="flex h-full flex-col overflow-hidden rounded-[14px] border border-black/6 bg-[#fcfcfb]">
                        <div className="border-b border-black/6 bg-white px-3 py-2 text-[11px] text-zinc-500">
                          Client-facing view
                        </div>
                        <div className="flex-1 p-3">
                          <div className="rounded-2xl bg-white p-3 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
                            <div className="h-3 w-20 rounded-full bg-zinc-100" />
                            <div className="mt-3 h-20 rounded-xl bg-zinc-50" />
                            <div className="mt-3 space-y-2">
                              <div className="h-2 rounded-full bg-zinc-100" />
                              <div className="h-2 w-5/6 rounded-full bg-zinc-100" />
                              <div className="h-2 w-2/3 rounded-full bg-zinc-100" />
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
