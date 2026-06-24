"use client";

import { use, useState } from "react";
import dynamic from "next/dynamic";
import {
  SettingsDetailDrawer,
  type SettingsDrawerView,
  SettingsInlineMessage,
  SettingsSaveBar,
  SettingsUtilityBar,
} from "@/components/dashboard/accelerator/settings/BfnSettingsUi";
import type { SettingsPageProps, SettingsTab } from "./settings-page-types";
import { SettingsTabLoading } from "./settings-page-loading";
import { useAcceleratorAdminSettingsState } from "./useAcceleratorAdminSettingsState";

const ProgramSettingsView = dynamic(() => import("./ProgramSettingsView"), {
  loading: () => <SettingsTabLoading label="Loading program settings…" />,
});

const AutomationSettingsView = dynamic(() => import("./AutomationSettingsView"), {
  loading: () => <SettingsTabLoading label="Loading automation settings…" />,
});

const AirtableIntakeSettingsPanel = dynamic(() => import("./airtable/AirtableIntakeSettingsPanel"), {
  loading: () => <SettingsTabLoading label="Loading Airtable intake settings…" />,
});

const DiscordAgentSettingsPanel = dynamic(() => import("../discord-agent/DiscordAgentSettingsPanel"), {
  loading: () => <SettingsTabLoading label="Loading Discord settings…" />,
});

const MentorsSettingsView = dynamic(() => import("./MentorsSettingsView"), {
  loading: () => <SettingsTabLoading label="Loading mentor settings…" />,
});

export default function AcceleratorAdminSettingsPageContent({
  activeTab,
  airtableSummary = null,
  defaultAiHighlightColor = null,
  discordInspector = null,
  discordInspectorPromise,
  directoryHref = null,
  gatedFieldsHref = null,
  founders = [],
  initialAssignments = [],
  initialIntakeReviews = [],
  initialMentorAccess = [],
  initialMentorRecommendations = [],
  initialMentors = [],
  initialSettings,
  operatorCanControlReviewDecisions = false,
  pageDataPromise,
  rolloutHref = null,
  teamHref = null,
  tenantName,
  tenantSlug,
}: SettingsPageProps & {
  activeTab: SettingsTab;
}) {
  const [drawerView, setDrawerView] = useState<SettingsDrawerView | null>(null);
  const pageData = pageDataPromise
    ? use(pageDataPromise)
    : {
        airtableSummary,
        founders,
        initialAssignments,
        initialIntakeReviews,
        initialMentorAccess,
        initialMentorRecommendations,
        initialMentors,
        initialSettings: initialSettings!,
      };
  const resolvedDiscordInspector = activeTab === "discord" && discordInspectorPromise
    ? use(discordInspectorPromise)
    : discordInspector;
  const state = useAcceleratorAdminSettingsState({
    founders: pageData.founders,
    initialAssignments: pageData.initialAssignments,
    initialIntakeReviews: pageData.initialIntakeReviews,
    initialMentorAccess: pageData.initialMentorAccess,
    initialMentorRecommendations: pageData.initialMentorRecommendations,
    initialMentors: pageData.initialMentors,
    initialSettings: pageData.initialSettings,
    tenantName,
    tenantSlug,
  });

  return (
    <>
      <SettingsUtilityBar
        directoryHref={directoryHref}
        gatedFieldsHref={gatedFieldsHref}
        onExport={state.handleExportSettings}
        teamHref={teamHref}
      />

      <div className="px-6 pb-20 pt-7">
        <div className="mx-auto max-w-[760px]">
          {state.statusMessage ? (
            <div className="mb-4">
              <SettingsInlineMessage tone="success">{state.statusMessage}</SettingsInlineMessage>
            </div>
          ) : null}
          {state.errorMessage ? (
            <div className="mb-4">
              <SettingsInlineMessage tone="error">{state.errorMessage}</SettingsInlineMessage>
            </div>
          ) : null}

          {activeTab === "program" ? (
            <ProgramSettingsView
              defaultAiHighlightColor={defaultAiHighlightColor}
              settings={state.settings}
              updateSettings={state.updateSettings}
            />
          ) : null}
          {activeTab === "automation" ? (
            <AutomationSettingsView
              settings={state.settings}
              updateSettings={state.updateSettings}
              onOpenDrawer={setDrawerView}
            />
          ) : null}
          {activeTab === "intake" ? (
            <AirtableIntakeSettingsPanel
              founders={pageData.founders}
              intakeReviewBusyPortalId={state.intakeReviewBusyPortalId}
              intakeReviews={state.intakeReviews}
              onOpenDrawer={setDrawerView}
              onUpdateIntakeReview={state.handleUpdateIntakeReview}
              onUpdateSettings={state.updateSettings}
              operatorCanControlReviewDecisions={operatorCanControlReviewDecisions}
              rolloutHref={rolloutHref}
              settings={state.settings}
              summary={pageData.airtableSummary}
            />
          ) : null}
          {activeTab === "discord" ? (
            <DiscordAgentSettingsPanel onOpenDrawer={setDrawerView} summary={resolvedDiscordInspector} />
          ) : null}
          {activeTab === "mentors" ? (
            <MentorsSettingsView
              assignmentBusyKey={state.assignmentBusyKey}
              assignmentDrafts={state.assignmentDrafts}
              assignmentsByPortalId={state.assignmentsByPortalId}
              editingAssignments={state.editingAssignments}
              founders={pageData.founders}
              handleAssignMentor={state.handleAssignMentor}
              handleCreateMentors={state.handleCreateMentors}
              handleRemoveAssignment={state.handleRemoveAssignment}
              inviteBusy={state.inviteBusy}
              inviteEmails={state.inviteEmails}
              mentorAccessByMentorId={state.mentorAccessByMentorId}
              mentorRecommendationBusyId={state.mentorRecommendationBusyId}
              mentorRecommendations={state.mentorRecommendations}
              mentors={state.mentors}
              onOpenDrawer={setDrawerView}
              onResolveMentorRecommendation={state.handleResolveMentorRecommendation}
              operatorCanControlReviewDecisions={operatorCanControlReviewDecisions}
              setAssignmentDrafts={state.setAssignmentDrafts}
              setEditingAssignments={state.setEditingAssignments}
              setInviteEmails={state.setInviteEmails}
            />
          ) : null}
        </div>
      </div>

      <SettingsSaveBar
        count={state.unsavedChangeCount}
        onReset={state.handleResetSettings}
        onSave={() => void state.handleSaveChanges()}
        saving={state.saving}
        visible={state.hasUnsavedChanges}
      />

      <SettingsDetailDrawer onClose={() => setDrawerView(null)} view={drawerView} />
    </>
  );
}
