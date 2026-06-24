"use client";

import type { AcceleratorDataPack } from "@/lib/accelerator/packet/types";
import type {
  ContactRenderEntry,
  FounderIdentityRenderEntry,
  FounderSnapshotRenderEntry,
} from "@/lib/accelerator/portfolio";
import type { PortalControllerContext } from "@/lib/controller/types";
import { useFounderPortalEditing } from "@/components/accelerator/shell/FounderPortalEditingContext";
import { usePortalControllerDispatch } from "@/components/accelerator/shell/usePortalControllerDispatch";
import { FounderNoteSurface } from "./FounderNoteSurface";
import { FounderNoteWorkspaceHeader } from "./FounderNoteWorkspaceHeader";

export function FounderNoteDrilldownPage({
  contact,
  controllerContext,
  dataPack,
  founderIdentity,
  founderSnapshot,
  onBack,
}: {
  contact: ContactRenderEntry | null;
  controllerContext?: PortalControllerContext | null;
  dataPack: AcceleratorDataPack;
  founderIdentity: FounderIdentityRenderEntry | null;
  founderSnapshot: FounderSnapshotRenderEntry | null;
  onBack: () => void;
}) {
  const founderEditing = useFounderPortalEditing();
  const { dispatchInteraction } = usePortalControllerDispatch(controllerContext);
  const founderName = founderIdentity?.defaultState.founderName ?? dataPack.founder.name ?? "Founder";
  const founderLink = dataPack.founder.link ?? null;
  const founderEmail = contact?.defaultState.items.find((item) => item.kind === "email")?.href ?? null;
  const website = contact?.defaultState.items.find((item) => item.kind === "website")?.href ?? dataPack.startup.website ?? null;
  const focusLabel = dataPack.startup.industries.length > 0
    ? dataPack.startup.industries.slice(0, 2).join(" · ")
    : dataPack.startup.market ?? null;
  const mentorLabel = dataPack.networking.mentorExpertise.length > 0
    ? dataPack.networking.mentorExpertise.slice(0, 2).join(" · ")
    : null;
  const teamCount = dataPack.team.founders.length + dataPack.team.members.length + dataPack.team.advisors.length;
  const teamLabel = dataPack.startup.teamSize ?? (teamCount > 0 ? `${teamCount} people` : null);

  function handleBack() {
    void dispatchInteraction({
      interaction: "founder_workspace_closed",
      payload: { widgetId: "founder_snapshot" },
    });
    onBack();
  }

  return (
    <section className="w-full bg-[#FBFBFA]" style={{ minWidth: 0 }}>
      <FounderNoteWorkspaceHeader
        founderName={founderName}
        onBack={handleBack}
        savedAt={founderEditing.changeTimeline[0]?.at ?? null}
        saving={Boolean(founderEditing.savingWidgetId)}
      />

      <div className="mx-auto max-w-[1280px] px-5 py-8 sm:px-8 sm:pb-24">
        <FounderNoteSurface
          cohortLabel={founderIdentity?.defaultState.cohort ?? dataPack.program.cohort ?? null}
          developmentGoalsFallback={dataPack.networking.personalDevelopmentGoals}
          focusLabel={focusLabel}
          founderEmailFallback={founderEmail}
          founderLinkFallback={founderLink}
          foundedLabel={dataPack.startup.founded ?? null}
          founderLocationFallback={founderIdentity?.defaultState.location ?? dataPack.founder.location ?? null}
          founderNameFallback={founderName}
          founderNoteFallback={dataPack.founder.bio ?? founderSnapshot?.defaultState.summary ?? null}
          founderRoleFallback={founderIdentity?.defaultState.founderTitle ?? dataPack.founder.role ?? null}
          lookingForFallback={dataPack.networking.qualitiesContext}
          mentorLabel={mentorLabel}
          stageLabel={dataPack.startup.stage ?? null}
          strengthsFallback={dataPack.networking.strengths}
          teamLabel={teamLabel}
          variant="workspace"
          websiteFallback={website}
        />
      </div>
    </section>
  );
}
