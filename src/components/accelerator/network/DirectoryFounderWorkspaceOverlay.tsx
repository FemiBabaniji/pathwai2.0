"use client";

import type { ReactNode } from "react";
import { BriefcaseBusiness, FileText, Handshake, Network, X } from "lucide-react";
import type { AcceleratorNetworkDirectoryLink, AcceleratorNetworkDirectoryMatch } from "@/lib/accelerator/network-directory/types";
import type { NetworkDirectoryBranding } from "./directory-branding";
import {
  formatRelativeTime,
  readDrawerSummary,
  readMemberNeeds,
  readMemberOffers,
  readVisibleWebsite,
} from "./directory-page-view-helpers";
import {
  DirectoryFounderAvatar,
  DirectoryIndustryTags,
  DirectoryProfileSubtitle,
  DirectoryStageSummary,
} from "./DirectoryProfilePrimitives";
import {
  DirectoryFounderConnectionLinks,
  readWorkspaceConnectionLinks,
} from "./DirectoryFounderConnectionLinks";

type FounderWorkspaceContext = {
  connectionLinks: readonly AcceleratorNetworkDirectoryLink[];
  offerValue: string;
  supportValue: string;
  summary: string;
};

export function DirectoryFounderWorkspaceOverlay({
  branding,
  close,
  match,
  open,
  website,
}: {
  branding: NetworkDirectoryBranding;
  close: () => void;
  match: AcceleratorNetworkDirectoryMatch;
  open: boolean;
  website: ReturnType<typeof readVisibleWebsite>;
}) {
  const profile = match.profile;

  return (
    <>
      <button
        type="button"
        onClick={close}
        className={`fixed inset-0 z-[100] bg-[rgba(20,20,18,0.34)] backdrop-blur-[2px] transition-opacity ${open ? "opacity-100" : "pointer-events-none opacity-0"}`}
      />
      <aside
        aria-label={`${profile.founderName} directory workspace`}
        className={`fixed inset-2 z-[101] flex flex-col overflow-hidden rounded-[8px] border border-[rgba(27,27,24,0.14)] bg-[#FBFBFA] shadow-[0_24px_80px_rgba(0,0,0,0.18)] transition sm:inset-6 ${open ? "translate-y-0 scale-100 opacity-100" : "pointer-events-none translate-y-2 scale-[0.99] opacity-0"}`}
      >
        <FounderWorkspaceTopbar close={close} founderName={profile.founderName} website={website} />
        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-6 sm:py-6">
          <DirectoryFounderWorkspace branding={branding} match={match} />
        </div>
      </aside>
    </>
  );
}

function FounderWorkspaceTopbar({
  close,
  founderName,
  website,
}: {
  close: () => void;
  founderName: string;
  website: ReturnType<typeof readVisibleWebsite>;
}) {
  return (
    <div className="flex items-center justify-between border-b border-[rgba(27,27,24,0.1)] bg-white px-4 py-3 sm:px-5">
      <div className="flex min-w-0 items-center gap-3">
        <button type="button" onClick={close} className="grid h-8 w-8 shrink-0 place-items-center rounded-[6px] text-[#87857C] transition hover:bg-[#F1F0EC] hover:text-[#1B1B18]">
          <X className="h-4 w-4" strokeWidth={1.8} />
          <span className="sr-only">Close founder workspace</span>
        </button>
        <div className="min-w-0">
          <div className="truncate text-[13px] font-medium text-[#1B1B18]">{founderName}</div>
          <div className="truncate text-[12px] text-[#87857C]">Directory workspace</div>
        </div>
      </div>
      {website ? (
        <a href={website.href} target="_blank" rel="noreferrer" className="inline-flex h-8 items-center justify-center rounded-[6px] border border-[rgba(27,27,24,0.12)] bg-white px-3 text-[12px] font-medium text-[#46443E] transition hover:bg-[#F6F5F2]">
          Website
        </a>
      ) : null}
    </div>
  );
}

function DirectoryFounderWorkspace({
  branding,
  match,
}: {
  branding: NetworkDirectoryBranding;
  match: AcceleratorNetworkDirectoryMatch;
}) {
  const context = readFounderWorkspaceContext(match);

  return (
    <div className="mx-auto grid w-full max-w-[1120px] gap-4 lg:grid-cols-[minmax(0,0.92fr)_minmax(420px,1.08fr)]">
      <FounderWorkspaceHero context={context} match={match} />
      <FounderWorkspaceForm branding={branding} context={context} match={match} />
      <FounderWorkspaceModules context={context} match={match} />
    </div>
  );
}

function FounderWorkspaceHero({
  context,
  match,
}: {
  context: FounderWorkspaceContext;
  match: AcceleratorNetworkDirectoryMatch;
}) {
  const profile = match.profile;

  return (
    <section className="rounded-[8px] border border-[rgba(27,27,24,0.1)] bg-white p-5 shadow-[0_1px_0_rgba(27,27,24,0.03)] sm:p-6">
      <div className="flex items-start gap-4">
        <DirectoryFounderAvatar founderName={profile.founderName} profileId={profile.id} variant="detail-desktop" />
        <div className="min-w-0 flex-1">
          <div className="text-[22px] font-semibold tracking-[-0.018em] text-[#1B1B18]">{profile.founderName}</div>
          <DirectoryProfileSubtitle founderRole={profile.founderRole} startupName={profile.startupName} className="mt-1 text-[14px] text-[#6F6C63]" />
          <div className="mt-3 flex flex-wrap gap-[6px]">
            <DirectoryIndustryTags industries={profile.industries} variant="detail-desktop" />
            {profile.stage ? <DirectoryStageSummary profile={profile} variant="detail-desktop" /> : null}
          </div>
        </div>
      </div>
      <div className="mt-6 rounded-[6px] border border-[rgba(27,27,24,0.08)] bg-[#FBFBFA] p-4">
        <div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.05em] text-[#87857C]">Directory brief</div>
        <p className="m-0 text-[14px] leading-[1.65] text-[#2B2A27]">{context.summary}</p>
      </div>
      <DirectoryFounderConnectionLinks links={context.connectionLinks} />
      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        <WorkspaceSignal icon={<Handshake className="h-4 w-4" />} label="Looking for" value={context.supportValue} />
        <WorkspaceSignal icon={<Network className="h-4 w-4" />} label="Can offer" value={context.offerValue} />
      </div>
    </section>
  );
}

function FounderWorkspaceForm({
  branding,
  context,
  match,
}: {
  branding: NetworkDirectoryBranding;
  context: FounderWorkspaceContext;
  match: AcceleratorNetworkDirectoryMatch;
}) {
  const profile = match.profile;

  return (
    <section className="rounded-[8px] border border-[rgba(27,27,24,0.1)] bg-white p-5 shadow-[0_1px_0_rgba(27,27,24,0.03)] sm:p-6">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-[0.05em] text-[#87857C]">Founder intake</div>
          <h2 className="mt-1 text-[18px] font-semibold tracking-[-0.012em] text-[#1B1B18]">Seeded workspace fields</h2>
        </div>
        <span className="shrink-0 rounded-[4px] bg-[#F1F0EC] px-2 py-1 font-mono text-[11px] text-[#6F6C63]">{profile.stage ?? "ready"}</span>
      </div>
      <form className="grid gap-3" onSubmit={(event) => event.preventDefault()}>
        <div className="grid gap-3 sm:grid-cols-2">
          <WorkspaceField label="Founder" value={profile.founderName} />
          <WorkspaceField label={branding.startupLabel} value={profile.startupName} />
          <WorkspaceField label="Role" value={profile.founderRole ?? "Not listed"} />
          <WorkspaceField label="Location" value={profile.founderLocation ?? "Not listed"} />
          <WorkspaceField label="Stage" value={profile.stage ?? "Not listed"} />
          <WorkspaceField label="Last active" value={formatRelativeTime(profile.updatedAt)} />
        </div>
        <WorkspaceField label="What they need" multiline value={context.supportValue} />
        <WorkspaceField label="What they can offer" multiline value={context.offerValue} />
      </form>
    </section>
  );
}

function FounderWorkspaceModules({
  context,
  match,
}: {
  context: FounderWorkspaceContext;
  match: AcceleratorNetworkDirectoryMatch;
}) {
  const profile = match.profile;

  return (
    <section className="grid gap-3 lg:col-span-2 lg:grid-cols-3">
      <WorkspaceModuleCard icon={<BriefcaseBusiness className="h-4 w-4" />} title="Company workspace" rows={[
        ["Company", profile.startupName],
        ["Stage", profile.stage ?? "Not listed"],
        ["Market", profile.industries.join(", ") || "Not listed"],
      ]} />
      <WorkspaceModuleCard icon={<Handshake className="h-4 w-4" />} title="Connection workspace" rows={[
        ["Open to", context.supportValue],
        ["Offers", context.offerValue],
        ["Match reason", match.relationshipSummary ?? match.reasons[0] ?? "Directory profile"],
      ]} />
      <WorkspaceModuleCard icon={<FileText className="h-4 w-4" />} title="Directory app modules" rows={[
        ["Profile card", `${profile.founderName} / ${profile.startupName}`],
        ["Directory route", "Generated"],
        ["Projection", "Directory-facing"],
      ]} />
    </section>
  );
}

function WorkspaceSignal({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-[6px] border border-[rgba(27,27,24,0.08)] bg-white p-3">
      <div className="mb-2 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.05em] text-[#87857C]">
        {icon}
        <span>{label}</span>
      </div>
      <div className="text-[13px] leading-[1.5] text-[#1B1B18]">{value}</div>
    </div>
  );
}

function WorkspaceField({
  label,
  multiline = false,
  value,
}: {
  label: string;
  multiline?: boolean;
  value: string;
}) {
  const sharedClassName = "mt-1 w-full rounded-[5px] border border-[rgba(27,27,24,0.12)] bg-[#FBFBFA] px-3 py-2 font-mono text-[12px] leading-[1.45] text-[#1B1B18] outline-none";
  return (
    <label className="block text-[11px] font-semibold uppercase tracking-[0.05em] text-[#87857C]">
      {label}
      {multiline ? (
        <textarea className={`${sharedClassName} min-h-[72px] resize-none`} readOnly value={value} />
      ) : (
        <input className={sharedClassName} readOnly value={value} />
      )}
    </label>
  );
}

function WorkspaceModuleCard({
  icon,
  rows,
  title,
}: {
  icon: ReactNode;
  rows: readonly (readonly [string, string])[];
  title: string;
}) {
  return (
    <div className="rounded-[8px] border border-[rgba(27,27,24,0.1)] bg-white p-4 shadow-[0_1px_0_rgba(27,27,24,0.03)]">
      <div className="mb-3 flex items-center gap-2 text-[13px] font-semibold text-[#1B1B18]">
        <span className="grid h-7 w-7 place-items-center rounded-[5px] bg-[#F1F0EC] text-[#6F6C63]">{icon}</span>
        <span>{title}</span>
      </div>
      <dl className="grid gap-2">
        {rows.map(([label, value]) => (
          <div className="grid grid-cols-[92px_1fr] gap-3 text-[12px]" key={label}>
            <dt className="text-[#87857C]">{label}</dt>
            <dd className="min-w-0 truncate text-[#1B1B18]">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function readFounderWorkspaceContext(match: AcceleratorNetworkDirectoryMatch): FounderWorkspaceContext {
  const needs = readMemberNeeds(match.profile);
  const offers = readMemberOffers(match.profile);
  return {
    connectionLinks: readWorkspaceConnectionLinks(match.profile.links),
    offerValue: offers.length ? offers.join(", ") : "Not listed",
    supportValue: needs.length ? needs.join(", ") : "Not listed",
    summary: readDrawerSummary(match),
  };
}
