"use client";

import { useMemo, useState, type ReactNode } from "react";
import { ExternalLink, FileText, PanelTop, Sparkles } from "lucide-react";
import type { AcceleratorNetworkDirectoryProfile } from "@/lib/accelerator/network-directory/types";
import type { AcceleratorNetworkDirectoryProps } from "./BfnNetworkDirectory.props";
import { OperatorAskCommandWidget } from "./GeneratedDirectoryOperatorAskCommandWidget";
import { WorkspaceDirectoryRoot } from "./WorkspaceDirectoryRoot";

export function GeneratedDirectoryOperatorWorkspace(props: {
  directoryHref: string;
  directoryProps: AcceleratorNetworkDirectoryProps;
  generatedAt: string | null;
  profiles: readonly AcceleratorNetworkDirectoryProfile[];
  tenantName: string;
  tenantSlug: string;
}) {
  return (
    <main className="min-h-screen bg-[#FBFBFA] text-[#1A1A1A]">
      <OperatorHeader directoryHref={props.directoryHref} tenantSlug={props.tenantSlug} />
      <div className="mx-auto grid max-w-[1540px] gap-4 px-5 py-4 xl:grid-cols-[minmax(0,1fr)_380px]">
        <OperatorDirectoryPanel
          directoryProps={props.directoryProps}
          generatedAt={props.generatedAt}
          profileCount={props.profiles.length}
        />
        <aside className="grid h-fit gap-3">
          <OperatorDocumentPanel profiles={props.profiles} tenantSlug={props.tenantSlug} />
          <OperatorPathsPanel tenantSlug={props.tenantSlug} />
        </aside>
      </div>
      <OperatorAskCommandWidget
        profileCount={props.profiles.length}
        tenantName={props.tenantName}
        tenantSlug={props.tenantSlug}
      />
    </main>
  );
}

function OperatorHeader({ directoryHref, tenantSlug }: { directoryHref: string; tenantSlug: string }) {
  return (
    <header className="border-b border-[#ECECEA] bg-[#FBFBFA]">
      <div className="mx-auto flex max-w-[1540px] items-center gap-4 px-5 py-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-[12px] text-[#6B6B6B]">
            <PanelTop size={14} />
            <span className="truncate">{tenantSlug}</span>
            <span>/</span>
            <span>operator</span>
          </div>
          <h1 className="mt-1 text-[18px] font-semibold tracking-[-0.01em]">Generated operator workspace</h1>
        </div>
        <div className="ml-auto flex shrink-0 items-center gap-2">
          <HeaderLink href={directoryHref} label="Directory" showIcon />
          <HeaderLink href={`/${tenantSlug}/dashboard/results`} label="Results" />
        </div>
      </div>
    </header>
  );
}

function HeaderLink({ href, label, showIcon = false }: { href: string; label: string; showIcon?: boolean }) {
  return (
    <a
      className="inline-flex h-8 items-center gap-1.5 rounded-[4px] border border-[#ECECEA] bg-white px-3 text-[12px] font-medium text-[#1A1A1A] transition hover:border-[#D8D8D4]"
      href={href}
    >
      {label}
      {showIcon ? <ExternalLink size={13} /> : null}
    </a>
  );
}

function OperatorDirectoryPanel({
  directoryProps,
  generatedAt,
  profileCount,
}: {
  directoryProps: AcceleratorNetworkDirectoryProps;
  generatedAt: string | null;
  profileCount: number;
}) {
  return (
    <section className="h-[calc(100vh-104px)] min-h-[680px] min-w-0 overflow-hidden rounded-[6px] border border-[#ECECEA] bg-white">
      <div className="flex items-center justify-between border-b border-[#ECECEA] px-4 py-3">
        <div>
          <div className="text-[12px] font-semibold uppercase tracking-[0.05em] text-[#6B6B6B]">Directory</div>
          <div className="mt-0.5 text-[12px] text-[#9C9C98]">{profileCount} generated profiles</div>
        </div>
        {generatedAt ? <div className="font-mono text-[11px] text-[#9C9C98]">{generatedAt}</div> : null}
      </div>
      <WorkspaceDirectoryRoot {...directoryProps} />
    </section>
  );
}

function OperatorDocumentPanel({
  profiles,
  tenantSlug,
}: {
  profiles: readonly AcceleratorNetworkDirectoryProfile[];
  tenantSlug: string;
}) {
  const [selectedProfileId, setSelectedProfileId] = useState(profiles[0]?.id ?? "");
  const selectedProfile = useMemo(
    () => profiles.find((profile) => profile.id === selectedProfileId) ?? profiles[0] ?? null,
    [profiles, selectedProfileId],
  );
  const documentHref = selectedProfile
    ? `/api/accelerator/generated-directory/document?tenantSlug=${encodeURIComponent(tenantSlug)}&profileId=${encodeURIComponent(selectedProfile.id)}`
    : null;

  return (
    <section className="rounded-[6px] border border-[#ECECEA] bg-white p-4">
      <PanelTitle icon={<FileText size={15} />} title="Generate document" />
      <p className="mt-1 text-[12px] leading-5 text-[#6B6B6B]">Generate a profile brief from the selected generated member object.</p>
      <ProfileSelector profiles={profiles} selectedId={selectedProfile?.id ?? ""} onSelect={setSelectedProfileId} />
      {selectedProfile ? <SelectedProfileCard profile={selectedProfile} /> : null}
      {documentHref ? (
        <a
          className="mt-3 inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-[4px] bg-[#1A1A1A] px-3 text-[12px] font-medium text-white transition hover:opacity-90"
          href={documentHref}
          target="_blank"
          rel="noreferrer"
        >
          <FileText size={13} />
          Generate profile brief
        </a>
      ) : null}
    </section>
  );
}

function OperatorPathsPanel({ tenantSlug }: { tenantSlug: string }) {
  return (
    <section className="rounded-[6px] border border-[#ECECEA] bg-white p-4">
      <PanelTitle icon={<Sparkles size={15} />} title="Operator paths" />
      <div className="mt-3 grid gap-1.5 text-[12px]">
        <OperatorPath href={`/${tenantSlug}/dashboard/ask`} label="Ask workspace" />
        <OperatorPath href={`/${tenantSlug}/dashboard/requests`} label="Requests" />
        <OperatorPath href={`/${tenantSlug}/dashboard/solutions`} label="Solutions" />
      </div>
    </section>
  );
}

function PanelTitle({ icon, title }: { icon: ReactNode; title: string }) {
  return (
    <div className="flex items-center gap-2">
      {icon}
      <h2 className="text-[13px] font-semibold">{title}</h2>
    </div>
  );
}

function ProfileSelector({
  onSelect,
  profiles,
  selectedId,
}: {
  onSelect: (value: string) => void;
  profiles: readonly AcceleratorNetworkDirectoryProfile[];
  selectedId: string;
}) {
  return (
    <select
      aria-label="Document profile"
      className="mt-3 h-9 w-full rounded-[4px] border border-[#ECECEA] bg-[#FBFBFA] px-3 text-[12px] outline-none"
      onChange={(event) => onSelect(event.target.value)}
      value={selectedId}
    >
      {profiles.map((profile) => (
        <option key={profile.id} value={profile.id}>{profile.founderName} / {profile.startupName}</option>
      ))}
    </select>
  );
}

function SelectedProfileCard({ profile }: { profile: AcceleratorNetworkDirectoryProfile }) {
  return (
    <div className="mt-3 rounded-[4px] border border-[#ECECEA] bg-[#FBFBFA] p-3">
      <div className="font-medium">{profile.founderName}</div>
      <div className="mt-1 text-[12px] leading-5 text-[#6B6B6B]">{profile.startupName}</div>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {profile.links.slice(0, 4).map((link) => (
          <span className="rounded-[4px] border border-[#ECECEA] bg-white px-2 py-1 text-[11px] text-[#6B6B6B]" key={`${link.kind}:${link.href}`}>
            {link.label}
          </span>
        ))}
      </div>
    </div>
  );
}

function OperatorPath({ href, label }: { href: string; label: string }) {
  return (
    <a className="flex items-center justify-between rounded-[4px] border border-[#ECECEA] px-3 py-2 text-[#1A1A1A] transition hover:bg-[#FBFBFA]" href={href}>
      <span>{label}</span>
      <ExternalLink size={12} className="text-[#9C9C98]" />
    </a>
  );
}
