"use client";

import {
  SettingsBadge,
  type SettingsDrawerView,
  SettingsGroup,
  SettingsPageIntro,
  SettingsRow,
  SettingsTextInput,
  SettingsToggle,
  SettingsUtilityButton,
  SettingsUtilityLink,
} from "@/components/dashboard/accelerator/settings/BfnSettingsUi";
import {
  openAssignmentsDrawer,
  openRecommendationsDrawer,
  openRegistryDrawer,
  type MentorsSettingsViewProps,
} from "./mentors-settings-shared";

type Props = MentorsSettingsViewProps & {
  inviteBusy: boolean;
  inviteEmails: string;
  handleCreateMentors: () => Promise<void>;
  onOpenDrawer: (view: SettingsDrawerView) => void;
  setEditingAssignments: (value: boolean) => void;
  setInviteEmails: (value: string) => void;
};

export default function MentorsSettingsView(props: Props) {
  const assignmentCount = Array.from(props.assignmentsByPortalId.values()).reduce((total, items) => total + items.length, 0);
  const pendingRecommendations = props.mentorRecommendations.filter((recommendation) => recommendation.status === "pending");
  const mentorAccessValues = Array.from(props.mentorAccessByMentorId.values());
  const activeMentorAccessCount = mentorAccessValues.filter((entry) => entry.status === "active").length;
  const pendingMentorAccessCount = mentorAccessValues.filter((entry) => entry.status === "invite_pending" || entry.status === "invite_required" || entry.status === "email_required").length;

  return (
    <>
      <SettingsPageIntro title="Mentors" subtitle="Invite mentors and keep assignments organized." />
      <SettingsGroup title="Invites">
        <SettingsRow
          label="Invite mentor"
          description="Email a sign-up link to add a mentor to the registry."
          control={(
            <div className="flex flex-col gap-2 md:flex-row">
              <SettingsTextInput type="email" value={props.inviteEmails} onChange={props.setInviteEmails} placeholder="name@example.com" />
              <SettingsUtilityButton disabled={props.inviteBusy || props.inviteEmails.trim().length === 0} onClick={() => void props.handleCreateMentors()}>
                {props.inviteBusy ? "Sending..." : "Send invite"}
              </SettingsUtilityButton>
            </div>
          )}
        />
      </SettingsGroup>

      <SettingsGroup title="Assignments">
        <SettingsRow label="Editing mode" description="Turn inline assignment editing on before changing founder pairings." control={<SettingsToggle checked={props.editingAssignments} onChange={props.setEditingAssignments} />} />
        <SettingsRow label="Mentor registry" description={`${props.mentors.length} mentor${props.mentors.length === 1 ? "" : "s"} currently available to this incubator.`} control={<SettingsBadge value={`${props.mentors.length}`} />} />
        <SettingsRow label="Active pairings" description="Current mentor-to-founder assignments across the cohort." control={<SettingsBadge value={`${assignmentCount}`} />} />
        <SettingsRow label="Portal access" description={`${activeMentorAccessCount} mentor${activeMentorAccessCount === 1 ? "" : "s"} have active scoped access. ${pendingMentorAccessCount} still need invite follow-up.`} control={<SettingsBadge tone={pendingMentorAccessCount > 0 ? "warning" : "success"} value={pendingMentorAccessCount > 0 ? `${pendingMentorAccessCount} pending` : "Ready"} />} />
        <SettingsRow label="Review queue" description="Operator-reviewed mentor recommendations prepared after approved intake." control={<SettingsBadge value={`${pendingRecommendations.length}`} />} />
      </SettingsGroup>

      <div className="flex flex-wrap gap-5 pt-1">
        <SettingsUtilityLink onClick={() => openRegistryDrawer(props)}>View registry</SettingsUtilityLink>
        <SettingsUtilityLink onClick={() => openAssignmentsDrawer(props)}>View assignments</SettingsUtilityLink>
        <SettingsUtilityLink onClick={() => openRecommendationsDrawer(props)}>Review recommendations</SettingsUtilityLink>
      </div>
    </>
  );
}
