import { useMemo, useState } from "react";
import type { AcceleratorAdminSettings } from "@/lib/accelerator/admin-settings";
import type { AcceleratorPortalIntakeReviewRecord } from "@/lib/accelerator/intake-review";
import type { AcceleratorMentorAssignmentRecommendationRecord } from "@/lib/accelerator/mentor-recommendations";
import {
  groupMentorAssignmentsByPortalId,
} from "@/components/dashboard/accelerator/onboarding/mentor-assignment-shared";
import { downloadJsonFile } from "./settings-page-helpers";
import type {
  SettingsAssignment,
  SettingsMentorAccess,
  SettingsMentor,
  SettingsPageProps,
} from "./settings-page-types";
import { useAcceleratorAdminMentorActions } from "./useAcceleratorAdminMentorActions";
import { useAcceleratorAdminReviewActions } from "./useAcceleratorAdminReviewActions";

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function countChangedLeaves(current: unknown, baseline: unknown): number {
  if (isRecord(current) && isRecord(baseline)) {
    const keys = new Set([...Object.keys(current), ...Object.keys(baseline)]);
    let total = 0;
    keys.forEach((key) => {
      total += countChangedLeaves(current[key], baseline[key]);
    });
    return total;
  }

  return Object.is(current, baseline) ? 0 : 1;
}

export function useAcceleratorAdminSettingsState({
  founders,
  initialAssignments,
  initialIntakeReviews,
  initialMentorAccess,
  initialMentors,
  initialMentorRecommendations,
  initialSettings,
  tenantName,
  tenantSlug,
}: {
  founders: NonNullable<SettingsPageProps["founders"]>;
  initialAssignments: NonNullable<SettingsPageProps["initialAssignments"]>;
  initialIntakeReviews: NonNullable<SettingsPageProps["initialIntakeReviews"]>;
  initialMentorAccess: NonNullable<SettingsPageProps["initialMentorAccess"]>;
  initialMentors: NonNullable<SettingsPageProps["initialMentors"]>;
  initialMentorRecommendations: NonNullable<SettingsPageProps["initialMentorRecommendations"]>;
  initialSettings: NonNullable<SettingsPageProps["initialSettings"]>;
  tenantName: SettingsPageProps["tenantName"];
  tenantSlug: SettingsPageProps["tenantSlug"];
}) {
  const [settings, setSettings] = useState<AcceleratorAdminSettings>(initialSettings);
  const [lastSavedSettings, setLastSavedSettings] = useState<AcceleratorAdminSettings>(initialSettings);
  const [intakeReviews, setIntakeReviews] = useState<AcceleratorPortalIntakeReviewRecord[]>(() => [...initialIntakeReviews]);
  const [mentors, setMentors] = useState<SettingsMentor[]>(() => initialMentors.map((mentor) => ({
    availability: mentor.availability,
    createdAt: mentor.createdAt,
    email: mentor.email,
    headline: mentor.headline,
    mentorId: mentor.mentorId,
    mentorName: mentor.mentorName,
    tenantId: mentor.tenantId,
    updatedAt: mentor.updatedAt,
  })));
  const [assignments, setAssignments] = useState<SettingsAssignment[]>(() => initialAssignments.map((assignment) => ({
    createdAt: assignment.createdAt,
    founderName: assignment.founderName,
    id: assignment.id,
    mentorId: assignment.mentorId,
    mentorName: assignment.mentorName,
    notes: assignment.notes,
    portalId: assignment.portalId,
    startupName: assignment.startupName,
    tenantId: assignment.tenantId,
    updatedAt: assignment.updatedAt,
  })));
  const [mentorRecommendations, setMentorRecommendations] = useState<AcceleratorMentorAssignmentRecommendationRecord[]>(
    () => [...initialMentorRecommendations],
  );
  const [mentorAccess, setMentorAccess] = useState<SettingsMentorAccess[]>(() => [...initialMentorAccess]);
  const [inviteEmails, setInviteEmails] = useState("");
  const [assignmentDrafts, setAssignmentDrafts] = useState<Record<string, string>>({});
  const [editingAssignments, setEditingAssignments] = useState(true);
  const [saving, setSaving] = useState(false);
  const [inviteBusy, setInviteBusy] = useState(false);
  const [assignmentBusyKey, setAssignmentBusyKey] = useState<string | null>(null);
  const [intakeReviewBusyPortalId, setIntakeReviewBusyPortalId] = useState<string | null>(null);
  const [mentorRecommendationBusyId, setMentorRecommendationBusyId] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const mentorMap = useMemo(() => (
    new Map(mentors.map((mentor) => [mentor.mentorId, mentor] as const))
  ), [mentors]);
  const mentorAccessByMentorId = useMemo(() => (
    new Map(mentorAccess.map((entry) => [entry.mentorId, entry] as const))
  ), [mentorAccess]);
  const founderMap = useMemo(() => (
    new Map(founders.map((founder) => [founder.portalId, founder] as const))
  ), [founders]);
  const assignmentsByPortalId = useMemo(() => groupMentorAssignmentsByPortalId(assignments), [assignments]);
  const unsavedChangeCount = useMemo(
    () => countChangedLeaves(settings, lastSavedSettings),
    [lastSavedSettings, settings],
  );
  const hasUnsavedChanges = unsavedChangeCount > 0;

  function updateSettings(updater: (current: AcceleratorAdminSettings) => AcceleratorAdminSettings) {
    setStatusMessage(null);
    setErrorMessage(null);
    setSettings((current) => updater(current));
  }

  function handleExportSettings() {
    downloadJsonFile("incubator-settings.json", {
      tenantName,
      tenantSlug,
      savedAt: new Date().toISOString(),
      settings,
      mentors: mentors.map((mentor) => ({
        mentorId: mentor.mentorId,
        mentorName: mentor.mentorName,
        email: mentor.email,
        availability: mentor.availability,
        assignmentCount: assignments.filter((assignment) => assignment.mentorId === mentor.mentorId).length,
      })),
      assignments: assignments.map((assignment) => ({
        mentorId: assignment.mentorId,
        mentorName: assignment.mentorName,
        portalId: assignment.portalId,
        startupName: assignment.startupName,
      })),
    });
  }

  async function handleSaveChanges() {
    if (!hasUnsavedChanges) {
      return;
    }

    setSaving(true);
    setStatusMessage(null);
    setErrorMessage(null);

    try {
      const response = await fetch("/api/accelerator/settings", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ settings }),
      });

      const payload = await response.json().catch(() => null) as {
        error?: string;
        settings?: AcceleratorAdminSettings;
      } | null;

      if (!response.ok || !payload?.settings) {
        throw new Error(payload?.error ?? "Failed to save incubator settings.");
      }

      setSettings(payload.settings);
      setLastSavedSettings(payload.settings);
      setStatusMessage("Incubator settings saved.");
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Failed to save incubator settings.");
    } finally {
      setSaving(false);
    }
  }

  function handleResetSettings() {
    setSettings(lastSavedSettings);
    setStatusMessage(null);
    setErrorMessage(null);
  }

  const {
    handleAssignMentor,
    handleCreateMentors,
    handleRemoveAssignment,
  } = useAcceleratorAdminMentorActions({
    assignmentDrafts,
    founderMap,
    inviteEmails,
    mentorMap,
    mentors,
    setAssignmentBusyKey,
    setAssignmentDrafts,
    setAssignments,
    setErrorMessage,
    setInviteBusy,
    setInviteEmails,
    setMentorAccess,
    setMentors,
    setStatusMessage,
    settings,
    tenantSlug,
  });

  const {
    handleResolveMentorRecommendation,
    handleUpdateIntakeReview,
  } = useAcceleratorAdminReviewActions({
    founderMap,
    mentorMap,
    setAssignments,
    setErrorMessage,
    setIntakeReviewBusyPortalId,
    setIntakeReviews,
    setMentorAccess,
    setMentorRecommendationBusyId,
    setMentorRecommendations,
    setStatusMessage,
  });

  return {
    assignmentBusyKey,
    assignmentDrafts,
    assignmentsByPortalId,
    editingAssignments,
    errorMessage,
    handleAssignMentor,
    handleCreateMentors,
    handleExportSettings,
    handleRemoveAssignment,
    handleResetSettings,
    handleResolveMentorRecommendation,
    handleSaveChanges,
    handleUpdateIntakeReview,
    hasUnsavedChanges,
    intakeReviewBusyPortalId,
    intakeReviews,
    inviteBusy,
    inviteEmails,
    mentorAccessByMentorId,
    mentors,
    mentorRecommendationBusyId,
    mentorRecommendations,
    saving,
    settings,
    statusMessage,
    updateSettings,
    setAssignmentDrafts,
    setEditingAssignments,
    setInviteEmails,
    unsavedChangeCount,
  };
}
