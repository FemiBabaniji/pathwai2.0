import type { CSSProperties, ReactNode } from "react";
import { FileText } from "lucide-react";

export type AcceleratorWorkspacePreviewTone = "accent" | "coral" | "default" | "info" | "success" | "warning";

export function AcceleratorWorkspacePreviewPanel({
  badge,
  children,
  title,
}: {
  badge: ReactNode;
  children: ReactNode;
  title: ReactNode;
}) {
  return (
    <aside className="border-l border-[rgba(27,27,24,0.08)] bg-[#EFEEEC] px-7 py-9">
      <div className="mb-6 flex items-center justify-between gap-3">
        <div className="text-[17px] font-medium uppercase text-[#9A9790]">{title}</div>
        <span className="rounded-[6px] bg-white px-3 py-1.5 text-[16px] text-[#6F6B63]">{badge}</span>
      </div>
      <div className="rounded-[28px] bg-white p-6">
        <div className="grid gap-4">{children}</div>
      </div>
    </aside>
  );
}

export function AcceleratorWorkspacePreviewStatGrid({
  children,
}: {
  children: ReactNode;
}) {
  return <div className="grid gap-4 md:grid-cols-2">{children}</div>;
}

export function AcceleratorWorkspacePreviewIcon({
  children,
  tone,
}: {
  children: ReactNode;
  tone: AcceleratorWorkspacePreviewTone;
}) {
  const styles: Record<AcceleratorWorkspacePreviewTone, CSSProperties> = {
    accent: { background: "#EFECFF", color: "#5B4BD6" },
    coral: { background: "#FDEBE4", color: "#D85A30" },
    default: { background: "#F3F2F0", color: "#6F6B63" },
    info: { background: "#E9F5FF", color: "#126BC4" },
    success: { background: "#ECF7DF", color: "#3D7C1E" },
    warning: { background: "#FAEEDA", color: "#BA7517" },
  };

  return (
    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[10px]" style={styles[tone]}>
      {children}
    </span>
  );
}

export function AcceleratorWorkspacePreviewStat({
  icon,
  label,
  tone,
  value,
}: {
  icon: ReactNode;
  label: ReactNode;
  tone: "accent" | "coral";
  value: ReactNode;
}) {
  return (
    <div className="rounded-[20px] border border-[rgba(27,27,24,0.08)] bg-white p-5">
      <AcceleratorWorkspacePreviewIcon tone={tone}>{icon}</AcceleratorWorkspacePreviewIcon>
      <div className="mt-6 text-[34px] leading-9 text-[#1B1B18]">{value}</div>
      <div className="mt-2 text-[17px] text-[#6F6B63]">{label}</div>
    </div>
  );
}

export function AcceleratorWorkspacePreviewCard({
  children,
  icon,
  subtitle,
  title,
}: {
  children: ReactNode;
  icon: ReactNode;
  subtitle: ReactNode;
  title: ReactNode;
}) {
  return (
    <section className="rounded-[20px] border border-[rgba(27,27,24,0.08)] bg-white p-5">
      <div className="flex items-start gap-4">
        <AcceleratorWorkspacePreviewIcon tone="info">{icon}</AcceleratorWorkspacePreviewIcon>
        <div className="min-w-0">
          <h2 className="truncate text-[20px] font-medium text-[#1B1B18]">{title}</h2>
          <p className="mt-1 text-[16px] text-[#9A9790]">{subtitle}</p>
        </div>
      </div>
      {children}
    </section>
  );
}

export function AcceleratorWorkspacePreviewChartPlaceholder() {
  return <div className="mt-6 h-[78px] rounded-[10px] border border-[rgba(18,107,196,0.18)] bg-[#EAF4FF]" />;
}

export function AcceleratorWorkspacePreviewList({
  children,
}: {
  children: ReactNode;
}) {
  return <div className="mt-4 grid gap-3">{children}</div>;
}

export function AcceleratorWorkspacePreviewCheckRow({
  checked,
  children,
}: {
  checked: boolean;
  children: ReactNode;
}) {
  return (
    <div className="flex items-center gap-3 text-[15px] text-[#1B1B18]">
      <span className={checked ? "h-4 w-4 rounded-[4px] bg-[#1B1B18]" : "h-4 w-4 rounded-[4px] border border-[rgba(27,27,24,0.16)]"} />
      <span className="min-w-0 flex-1 truncate">{children}</span>
    </div>
  );
}

export function AcceleratorWorkspacePreviewDocumentRow({
  label,
  value,
}: {
  label: ReactNode;
  value: ReactNode;
}) {
  return (
    <div className="grid grid-cols-[18px_minmax(0,1fr)] items-center gap-3 text-[15px] text-[#1B1B18]">
      <FileText className="h-4 w-4 text-[#9A9790]" />
      <span className="truncate">{label}: {value}</span>
    </div>
  );
}
