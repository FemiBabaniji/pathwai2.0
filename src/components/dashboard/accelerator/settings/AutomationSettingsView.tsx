"use client";

import {
  ACCELERATOR_MATCH_CONFIDENCE_OPTIONS,
  type AcceleratorAdminSettings,
} from "@/lib/accelerator/admin-settings-shared";
import {
  SettingsBadge,
  type SettingsDrawerView,
  SettingsGroup,
  SettingsLedgerHeader,
  SettingsLedgerRow,
  SettingsPageIntro,
  SettingsRow,
  SettingsSelect,
  SettingsToggle,
  SettingsUtilityLink,
} from "@/components/dashboard/accelerator/settings/BfnSettingsUi";
import { DrawerMeta, DrawerStat } from "./settings-page-view-drawer";

export default function AutomationSettingsView({
  onOpenDrawer,
  settings,
  updateSettings,
}: {
  onOpenDrawer: (view: SettingsDrawerView) => void;
  settings: AcceleratorAdminSettings;
  updateSettings: (updater: (current: AcceleratorAdminSettings) => AcceleratorAdminSettings) => void;
}) {
  function openTemplatesDrawer() {
    onOpenDrawer({
      section: "Automation",
      title: "Email templates",
      source: <DrawerMeta><DrawerStat label="Mentor invites" value={settings.notifications.mentorInvitationEmails ? "On" : "Off"} /><DrawerStat label="Founder reminders" value={settings.notifications.founderReminders ? "On" : "Off"} /></DrawerMeta>,
      body: (
        <div>
          <SettingsLedgerHeader columns="1fr 120px"><div>Notification</div><div style={{ textAlign: "right" }}>Current state</div></SettingsLedgerHeader>
          {[
            ["Mentor invitation emails", settings.notifications.mentorInvitationEmails],
            ["Founder reminders", settings.notifications.founderReminders],
            ["Assignment notifications", settings.notifications.assignmentNotifications],
          ].map(([label, enabled]) => (
            <SettingsLedgerRow key={String(label)} columns="1fr 120px">
              <div>{label}</div>
              <div style={{ textAlign: "right" }}><SettingsBadge tone={enabled ? "success" : "neutral"} value={enabled ? "Enabled" : "Disabled"} /></div>
            </SettingsLedgerRow>
          ))}
        </div>
      ),
    });
  }

  function openRulesDrawer() {
    onOpenDrawer({
      section: "Automation",
      title: "Matching rules",
      source: <DrawerMeta><DrawerStat label="Suggestions" value={settings.automation.matchingSuggestions ? "On" : "Off"} /><DrawerStat label="Minimum confidence" value={`${settings.automation.minimumMatchConfidence}%+`} /></DrawerMeta>,
      body: (
        <div>
          <SettingsLedgerHeader columns="1fr 120px"><div>Rule</div><div style={{ textAlign: "right" }}>State</div></SettingsLedgerHeader>
          <SettingsLedgerRow columns="1fr 120px"><div>Matching suggestions use live founder profile signals.</div><div style={{ textAlign: "right" }}><SettingsBadge tone={settings.automation.matchingSuggestions ? "success" : "neutral"} value={settings.automation.matchingSuggestions ? "On" : "Off"} /></div></SettingsLedgerRow>
          <SettingsLedgerRow columns="1fr 120px"><div>Only suggestions above the selected confidence threshold are surfaced.</div><div style={{ textAlign: "right", color: "var(--color-bfn-ink-2)" }}>{settings.automation.minimumMatchConfidence}%</div></SettingsLedgerRow>
        </div>
      ),
    });
  }

  return (
    <>
      <SettingsPageIntro title="Automation" subtitle="Notifications and matcher behavior." />
      <SettingsGroup title="Notifications">
        <SettingsRow label="Mentor invitation emails" control={<SettingsToggle checked={settings.notifications.mentorInvitationEmails} onChange={(checked) => updateSettings((current) => ({ ...current, notifications: { ...current.notifications, mentorInvitationEmails: checked } }))} />} />
        <SettingsRow label="Founder reminders" description="Sent when required founder profile sections are still incomplete." control={<SettingsToggle checked={settings.notifications.founderReminders} onChange={(checked) => updateSettings((current) => ({ ...current, notifications: { ...current.notifications, founderReminders: checked } }))} />} />
        <SettingsRow label="Assignment notifications" control={<SettingsToggle checked={settings.notifications.assignmentNotifications} onChange={(checked) => updateSettings((current) => ({ ...current, notifications: { ...current.notifications, assignmentNotifications: checked } }))} />} />
      </SettingsGroup>

      <SettingsGroup title="Matching">
        <SettingsRow label="Matching suggestions" description="Surface mentor suggestions from profile signals." control={<SettingsToggle checked={settings.automation.matchingSuggestions} onChange={(checked) => updateSettings((current) => ({ ...current, automation: { ...current.automation, matchingSuggestions: checked } }))} />} />
        <SettingsRow
          label="Confidence threshold"
          description="Suggestions below this threshold need manual judgment."
          control={(
            <SettingsSelect value={String(settings.automation.minimumMatchConfidence)} onChange={(value) => updateSettings((current) => ({ ...current, automation: { ...current.automation, minimumMatchConfidence: Number(value) } }))}>
              {ACCELERATOR_MATCH_CONFIDENCE_OPTIONS.map((option) => <option key={option} value={String(option)}>{option >= 75 ? `High (${option}%+)` : `${option}%+`}</option>)}
            </SettingsSelect>
          )}
        />
      </SettingsGroup>

      <div className="flex flex-wrap gap-5 pt-1">
        <SettingsUtilityLink onClick={openTemplatesDrawer}>View email templates</SettingsUtilityLink>
        <SettingsUtilityLink onClick={openRulesDrawer}>View matching rules</SettingsUtilityLink>
      </div>
    </>
  );
}
