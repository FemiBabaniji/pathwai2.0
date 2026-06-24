"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type {
  OperatorWorkspaceFounderDetail,
  OperatorWorkspaceMentor,
  OperatorWorkspaceSnapshot,
} from "@/lib/accelerator/operator-workspace";
import OperatorMentorRegistryForm from "./OperatorMentorRegistryForm";
import OperatorMentorRegistryList from "./OperatorMentorRegistryList";
import OperatorMentorRegistryOverview from "./OperatorMentorRegistryOverview";
import {
  emptyMentorForm,
  mentorRegistryPalette,
  mentorToFormState,
  splitValues,
  type MentorFormState,
} from "./operator-mentor-registry-shared";

export function OperatorMentorRegistryPanel(args: {
  detail: OperatorWorkspaceFounderDetail | null;
  snapshot: OperatorWorkspaceSnapshot;
}) {
  const router = useRouter();
  const [editingMentorId, setEditingMentorId] = useState<string | null>(null);
  const [form, setForm] = useState<MentorFormState>(() => emptyMentorForm());
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const assignedMentorIds = useMemo(() => (
    new Set((args.detail?.mentorAssignments ?? []).map((assignment) => assignment.mentorId))
  ), [args.detail?.mentorAssignments]);
  const mentorMap = useMemo(() => (
    new Map(args.snapshot.mentors.map((mentor) => [mentor.mentorId, mentor] as const))
  ), [args.snapshot.mentors]);
  const assignedMentors = useMemo(() => (
    (args.detail?.mentorAssignments ?? [])
      .map((assignment) => mentorMap.get(assignment.mentorId))
      .filter((mentor): mentor is OperatorWorkspaceMentor => Boolean(mentor))
  ), [args.detail?.mentorAssignments, mentorMap]);
  const founderSummaryLine = args.detail
    ? [args.detail.founderName ?? "Founder", args.detail.stage ?? "Stage pending"].join(" · ")
    : null;

  function resetForm() {
    setEditingMentorId(null);
    setForm(emptyMentorForm());
  }

  function startEditingMentor(mentor: OperatorWorkspaceMentor) {
    setEditingMentorId(mentor.mentorId);
    setForm(mentorToFormState(mentor));
    setStatusMessage(null);
    setErrorMessage(null);
  }

  async function handleMentorSubmit() {
    const action = editingMentorId ? "update" : "create";
    const requestKey = `${action}:${editingMentorId ?? "new"}`;
    setBusyKey(requestKey);
    setStatusMessage(null);
    setErrorMessage(null);

    try {
      const response = await fetch(
        editingMentorId ? `/api/accelerator/mentors/${editingMentorId}` : "/api/accelerator/mentors",
        {
          method: editingMentorId ? "PATCH" : "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            tenantSlug: args.snapshot.tenantSlug,
            name: form.name,
            headline: form.headline || null,
            email: form.email || null,
            linkedinUrl: form.linkedinUrl || null,
            industries: splitValues(form.industries),
            expertise: splitValues(form.expertise),
            strengths: splitValues(form.strengths),
            topics: splitValues(form.topics),
            compatibleStages: splitValues(form.compatibleStages),
            availability: form.availability,
            capacity: form.capacity.trim().length > 0 ? Number(form.capacity) : null,
            notes: form.notes || null,
          }),
        },
      );
      const payload = await response.json().catch(() => null) as { error?: string } | null;
      if (!response.ok) {
        throw new Error(payload?.error ?? "Failed to save mentor.");
      }
      setStatusMessage(editingMentorId ? "Mentor updated." : "Mentor added to the registry.");
      resetForm();
      router.refresh();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Failed to save mentor.");
    } finally {
      setBusyKey(null);
    }
  }

  async function handleDeleteMentor(mentor: OperatorWorkspaceMentor) {
    if (typeof window !== "undefined" && !window.confirm(`Delete ${mentor.mentorName} from the mentor registry?`)) {
      return;
    }

    const requestKey = `delete:${mentor.mentorId}`;
    setBusyKey(requestKey);
    setStatusMessage(null);
    setErrorMessage(null);
    try {
      const response = await fetch(`/api/accelerator/mentors/${mentor.mentorId}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tenantSlug: args.snapshot.tenantSlug }),
      });
      const payload = await response.json().catch(() => null) as { error?: string } | null;
      if (!response.ok) {
        throw new Error(payload?.error ?? "Failed to delete mentor.");
      }
      if (editingMentorId === mentor.mentorId) {
        resetForm();
      }
      setStatusMessage("Mentor removed from the registry.");
      router.refresh();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Failed to delete mentor.");
    } finally {
      setBusyKey(null);
    }
  }

  async function toggleAssignment(mentor: OperatorWorkspaceMentor) {
    if (!args.detail) return;
    const isAssigned = assignedMentorIds.has(mentor.mentorId);
    const requestKey = `${isAssigned ? "unassign" : "assign"}:${mentor.mentorId}:${args.detail.portalId}`;
    setBusyKey(requestKey);
    setStatusMessage(null);
    setErrorMessage(null);
    try {
      const response = await fetch("/api/accelerator/mentors/assignments", {
        method: isAssigned ? "DELETE" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tenantSlug: args.snapshot.tenantSlug,
          mentorId: mentor.mentorId,
          portalId: args.detail.portalId,
        }),
      });
      const payload = await response.json().catch(() => null) as { error?: string } | null;
      if (!response.ok) {
        throw new Error(payload?.error ?? "Failed to update mentor assignment.");
      }
      setStatusMessage(
        isAssigned
          ? `${mentor.mentorName} unassigned from ${args.detail.startupName}.`
          : `${mentor.mentorName} assigned to ${args.detail.startupName}.`,
      );
      router.refresh();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Failed to update mentor assignment.");
    } finally {
      setBusyKey(null);
    }
  }

  return (
    <div style={{ display: "grid", gap: 16 }}>
      {statusMessage ? (
        <div style={{ border: `1px solid ${mentorRegistryPalette.chalk}`, background: mentorRegistryPalette.sage, color: mentorRegistryPalette.obsidian, padding: "12px 14px" }}>
          {statusMessage}
        </div>
      ) : null}
      {errorMessage ? (
        <div style={{ border: `1px solid ${mentorRegistryPalette.chalk}`, background: mentorRegistryPalette.amber, color: mentorRegistryPalette.obsidian, padding: "12px 14px" }}>
          {errorMessage}
        </div>
      ) : null}

      <OperatorMentorRegistryOverview
        assignedMentors={assignedMentors}
        busyKey={busyKey}
        detail={args.detail}
        founderSummaryLine={founderSummaryLine}
        mentorMap={mentorMap}
        snapshot={args.snapshot}
        toggleAssignment={toggleAssignment}
      />

      <div style={{ display: "grid", gap: 16, gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))" }}>
        <OperatorMentorRegistryForm
          busyKey={busyKey}
          editingMentorId={editingMentorId}
          form={form}
          onCancel={resetForm}
          onChange={(updater) => setForm((current) => updater(current))}
          onSubmit={handleMentorSubmit}
        />
        <OperatorMentorRegistryList
          assignedMentorIds={assignedMentorIds}
          busyKey={busyKey}
          detail={args.detail}
          mentors={args.snapshot.mentors}
          onDeleteMentor={handleDeleteMentor}
          onStartEditingMentor={startEditingMentor}
          onToggleAssignment={toggleAssignment}
        />
      </div>
    </div>
  );
}
