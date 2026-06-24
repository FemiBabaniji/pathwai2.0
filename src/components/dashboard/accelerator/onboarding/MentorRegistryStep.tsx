"use client";

import { Loader2, UserPlus } from "lucide-react";
import { useState } from "react";
import type { OperatorWorkspaceMentor } from "@/lib/accelerator/operator-workspace";
import {
  MentorRegistryEmptyState,
  MentorRegistryMentorCard,
} from "./MentorRegistryStepCards";
import { MetricCard } from "./mentor-assignment-primitives";

type Props = {
  cohortLabel?: string | null;
  foundersMissingCoverageCount: number;
  id?: string;
  mentors: readonly OperatorWorkspaceMentor[];
  onRegistryRefresh?: () => Promise<void>;
  programName: string;
};

function humanizeEmailName(email: string) {
  const localPart = email.split("@")[0] ?? email;
  return localPart
    .split(/[._-]+/g)
    .filter(Boolean)
    .map((part) => part[0]?.toUpperCase() + part.slice(1))
    .join(" ");
}

function splitEmails(value: string) {
  return [...new Set(value
    .split(/[\n,;]/g)
    .map((entry) => entry.trim().toLowerCase())
    .filter((entry) => entry.length > 0))];
}

export default function MentorRegistryStep({
  cohortLabel = null,
  foundersMissingCoverageCount,
  id,
  mentors,
  onRegistryRefresh,
  programName,
}: Props) {
  const [inviteEmails, setInviteEmails] = useState("");
  const [busy, setBusy] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const activeCount = mentors.filter((mentor) => mentor.availability === "available").length;
  const pendingCount = mentors.filter((mentor) => mentor.availability === "limited").length;
  const pausedCount = mentors.filter((mentor) => mentor.availability === "paused").length;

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

    setBusy(true);
    setErrorMessage(null);
    setStatusMessage(null);

    try {
      await Promise.all(nextEmails.map(async (email) => {
        const response = await fetch("/api/accelerator/mentors", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            name: humanizeEmailName(email),
            email,
            headline: "Pending mentor onboarding",
            availability: "limited",
            notes: `Created from onboarding for ${cohortLabel ?? programName}.`,
          }),
        });

        const payload = await response.json().catch(() => null) as {
          error?: string;
        } | null;

        if (!response.ok) {
          throw new Error(payload?.error ?? `Failed to add mentor ${email}.`);
        }
      }));

      if (onRegistryRefresh) {
        await onRegistryRefresh();
      }

      setInviteEmails("");
      setStatusMessage(`${nextEmails.length} mentor${nextEmails.length === 1 ? "" : "s"} added to the registry.`);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Failed to add mentors.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section
      id={id}
      style={{
        borderRadius: 28,
        border: "1px solid #e7e5e4",
        background: "#ffffff",
        padding: 24,
        boxShadow: "0 16px 32px rgba(15, 23, 42, 0.05)",
        display: "grid",
        gap: 18,
      }}
    >
      <div style={{ display: "grid", gap: 8, maxWidth: 760 }}>
        <div
          style={{
            color: "#9a6700",
            fontSize: 12,
            fontWeight: 700,
            letterSpacing: "0.1em",
            textTransform: "uppercase",
          }}
        >
          Mentor registry
        </div>
        <h2 style={{ margin: 0, fontSize: 28, lineHeight: 1.15, color: "#111827" }}>
          Invite mentors from onboarding using the same live registry as settings.
        </h2>
        <p style={{ margin: 0, color: "#475569", fontSize: 15, lineHeight: 1.7 }}>
          Add mentors here without leaving onboarding. These invites write to the same tenant-scoped mentor registry
          that powers the settings page and later mentor assignment workflows.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Mentors in registry" value={String(mentors.length)} />
        <MetricCard label="Active mentors" tone="success" value={String(activeCount)} />
        <MetricCard label="Pending mentors" value={String(pendingCount)} />
        <MetricCard
          label="Founders missing coverage"
          tone={foundersMissingCoverageCount > 0 ? "warning" : "success"}
          value={String(foundersMissingCoverageCount)}
        />
      </div>

      <div
        style={{
          borderRadius: 22,
          border: "1px solid #e7e5e4",
          background: "#fcfcfd",
          padding: 18,
          display: "grid",
          gap: 14,
        }}
      >
        <div style={{ display: "grid", gap: 6 }}>
          <div style={{ color: "#111827", fontSize: 16, fontWeight: 700 }}>
            Quick invite
          </div>
          <div style={{ color: "#475569", fontSize: 14, lineHeight: 1.6 }}>
            Add mentor email addresses for the {cohortLabel ?? programName} cohort. New mentors land as pending so the
            team can finish their profile later.
          </div>
        </div>

        <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_200px]">
          <textarea
            value={inviteEmails}
            onChange={(event) => setInviteEmails(event.target.value)}
            placeholder="Add mentor email addresses"
            rows={3}
            style={{
              width: "100%",
              resize: "vertical",
              borderRadius: 16,
              border: "1px solid #d6d3d1",
              background: "#ffffff",
              padding: "14px 16px",
              color: "#111827",
              fontSize: 14,
              lineHeight: 1.6,
            }}
          />
          <button
            type="button"
            onClick={() => void handleCreateMentors()}
            disabled={busy}
            style={{
              display: "inline-flex",
              minHeight: 52,
              alignItems: "center",
              justifyContent: "center",
              gap: 10,
              borderRadius: 16,
              border: "1px solid #111827",
              background: "#111827",
              color: "#ffffff",
              padding: "0 18px",
              fontSize: 14,
              fontWeight: 700,
              cursor: busy ? "wait" : "pointer",
              opacity: busy ? 0.7 : 1,
            }}
          >
            {busy ? <Loader2 size={16} className="animate-spin" /> : <UserPlus size={16} />}
            Add mentors
          </button>
        </div>

        {statusMessage ? (
          <div
            role="status"
            style={{
              borderRadius: 14,
              background: "#f0fdf4",
              color: "#166534",
              padding: "12px 14px",
              fontSize: 14,
            }}
          >
            {statusMessage}
          </div>
        ) : null}

        {errorMessage ? (
          <div
            role="alert"
            style={{
              borderRadius: 14,
              background: "#fef2f2",
              color: "#991b1b",
              padding: "12px 14px",
              fontSize: 14,
            }}
          >
            {errorMessage}
          </div>
        ) : null}
      </div>

      {mentors.length === 0 ? (
        <MentorRegistryEmptyState />
      ) : (
        <div className="grid gap-3 xl:grid-cols-2">
          {mentors.map((mentor) => <MentorRegistryMentorCard key={mentor.mentorId} mentor={mentor} />)}
        </div>
      )}

      {pausedCount > 0 ? (
        <div style={{ color: "#64748b", fontSize: 13, lineHeight: 1.6 }}>
          {pausedCount} mentor{pausedCount === 1 ? " is" : "s are"} currently paused and will stay visible here until
          the team is ready to reactivate them.
        </div>
      ) : null}
    </section>
  );
}
