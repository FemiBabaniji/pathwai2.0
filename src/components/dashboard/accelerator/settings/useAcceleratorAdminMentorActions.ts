import type { Dispatch, SetStateAction } from "react";
import type { AcceleratorAdminSettings } from "@/lib/accelerator/admin-settings";
import {
  buildMentorAssignmentRecord,
  createMentorAssignmentRequest,
  deleteMentorAssignmentRequest,
  sortMentorAssignments,
} from "@/components/dashboard/accelerator/onboarding/mentor-assignment-shared";
import { humanizeEmailName, splitEmails } from "./settings-page-helpers";
import type {
  MentorApiRecord,
  SettingsAssignment,
  SettingsMentor,
  SettingsMentorAccess,
  SettingsPageProps,
} from "./settings-page-types";

type SetState<T> = Dispatch<SetStateAction<T>>;

export function useAcceleratorAdminMentorActions({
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
}: {
  assignmentDrafts: Record<string, string>;
  founderMap: ReadonlyMap<string, NonNullable<SettingsPageProps["founders"]>[number]>;
  inviteEmails: string;
  mentorMap: ReadonlyMap<string, SettingsMentor>;
  mentors: readonly SettingsMentor[];
  setAssignmentBusyKey: SetState<string | null>;
  setAssignmentDrafts: SetState<Record<string, string>>;
  setAssignments: SetState<SettingsAssignment[]>;
  setErrorMessage: SetState<string | null>;
  setInviteBusy: SetState<boolean>;
  setInviteEmails: SetState<string>;
  setMentorAccess: SetState<SettingsMentorAccess[]>;
  setMentors: SetState<SettingsMentor[]>;
  setStatusMessage: SetState<string | null>;
  settings: AcceleratorAdminSettings;
  tenantSlug: string;
}) {
  async function handleCreateMentors() {
    const emails = splitEmails(inviteEmails);
    if (emails.length === 0) {
      setErrorMessage("Add at least one mentor email address.");
      setStatusMessage(null);
      return;
    }

    const knownEmails = new Set(
      mentors
        .map((mentor) => mentor.email?.trim().toLowerCase() ?? null)
        .filter((entry): entry is string => Boolean(entry)),
    );
    const nextEmails = emails.filter((email) => !knownEmails.has(email));
    if (nextEmails.length === 0) {
      setErrorMessage("Those mentor emails are already in the registry.");
      setStatusMessage(null);
      return;
    }

    setInviteBusy(true);
    setStatusMessage(null);
    setErrorMessage(null);

    try {
      const results = await Promise.all(nextEmails.map(async (email) => {
        const response = await fetch("/api/accelerator/mentors", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            tenantSlug,
            name: humanizeEmailName(email),
            email,
            headline: "Pending mentor onboarding",
            availability: "limited",
            notes: `Created from incubator settings for ${settings.cohortLabel}.`,
          }),
        });

        const payload = await response.json().catch(() => null) as {
          error?: string;
          mentor?: MentorApiRecord;
        } | null;
        if (!response.ok || !payload?.mentor) {
          throw new Error(payload?.error ?? `Failed to add mentor ${email}.`);
        }

        return {
          availability: payload.mentor.availability,
          createdAt: payload.mentor.createdAt,
          email: payload.mentor.email,
          headline: payload.mentor.headline,
          mentorId: payload.mentor.id,
          mentorName: payload.mentor.name,
          tenantId: payload.mentor.tenantId,
          updatedAt: payload.mentor.updatedAt,
        } satisfies SettingsMentor;
      }));

      setMentors((current) => [...current, ...results].sort((left, right) => (
        left.mentorName.localeCompare(right.mentorName) || left.mentorId.localeCompare(right.mentorId)
      )));
      setMentorAccess((current) => {
        const next = [...current];
        for (const mentor of results) {
          if (next.some((entry) => entry.mentorId === mentor.mentorId)) continue;
          next.push({
            mentorId: mentor.mentorId,
            mentorEmail: mentor.email?.trim().toLowerCase() ?? null,
            memberUserId: null,
            pendingInvitationId: null,
            assignedPortalCount: 0,
            assignedPortalIds: [],
            assignedPortalSlugs: [],
            status: "registry_only",
          });
        }
        return next.sort((left, right) => left.mentorId.localeCompare(right.mentorId));
      });
      setInviteEmails("");
      setStatusMessage(`${results.length} mentor${results.length === 1 ? "" : "s"} added to the registry.`);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Failed to add mentors.");
    } finally {
      setInviteBusy(false);
    }
  }

  async function handleAssignMentor(portalId: string) {
    const mentorId = assignmentDrafts[portalId];
    if (!mentorId) return;

    const requestKey = `assign:${portalId}:${mentorId}`;
    setAssignmentBusyKey(requestKey);
    setStatusMessage(null);
    setErrorMessage(null);

    try {
      const payload = await createMentorAssignmentRequest({ tenantSlug, mentorId, portalId });
      const mentor = mentorMap.get(mentorId);
      const founder = founderMap.get(portalId);
      if (!mentor || !founder) {
        throw new Error("Unable to resolve mentor or founder for this assignment.");
      }

      const nextAssignment = buildMentorAssignmentRecord({
        apiAssignment: payload.assignment,
        founder,
        mentor,
      });
      setAssignments((current) => {
        const withoutDuplicate = current.filter((entry) => !(entry.portalId === portalId && entry.mentorId === mentorId));
        return sortMentorAssignments([...withoutDuplicate, nextAssignment]);
      });
      setAssignmentDrafts((current) => ({ ...current, [portalId]: "" }));
      if (payload.mentorAccess) {
        setMentorAccess((current) => {
          const next = current.filter((entry) => entry.mentorId !== payload.mentorAccess!.mentorId);
          next.push(payload.mentorAccess!);
          return next.sort((left, right) => left.mentorId.localeCompare(right.mentorId));
        });
      }
      setStatusMessage(
        payload.mentorAccessError
          ? "Mentor assignment updated. Workspace invite needs attention."
          : payload.mentorAccess?.status === "invite_pending"
            ? "Mentor assignment updated. Workspace invite sent."
            : "Mentor assignment updated.",
      );
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Failed to assign mentor.");
    } finally {
      setAssignmentBusyKey(null);
    }
  }

  async function handleRemoveAssignment(assignment: SettingsAssignment) {
    setAssignmentBusyKey(`remove:${assignment.portalId}:${assignment.mentorId}`);
    setStatusMessage(null);
    setErrorMessage(null);

    try {
      const payload = await deleteMentorAssignmentRequest({
        tenantSlug,
        mentorId: assignment.mentorId,
        portalId: assignment.portalId,
      });
      setAssignments((current) => sortMentorAssignments(current.filter((entry) => !(
        entry.portalId === assignment.portalId && entry.mentorId === assignment.mentorId
      ))));
      if (payload?.mentorAccess) {
        setMentorAccess((current) => {
          const next = current.filter((entry) => entry.mentorId !== payload.mentorAccess!.mentorId);
          next.push(payload.mentorAccess!);
          return next.sort((left, right) => left.mentorId.localeCompare(right.mentorId));
        });
      }
      setStatusMessage("Mentor assignment removed.");
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Failed to remove mentor assignment.");
    } finally {
      setAssignmentBusyKey(null);
    }
  }

  return {
    handleAssignMentor,
    handleCreateMentors,
    handleRemoveAssignment,
  };
}
