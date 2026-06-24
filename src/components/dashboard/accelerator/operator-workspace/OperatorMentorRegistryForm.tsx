"use client";

import type { OperatorWorkspaceMentor } from "@/lib/accelerator/operator-workspace";
import {
  EDITORIAL_SERIF,
  MentorField,
  type MentorFormState,
  mentorCardShadow,
  mentorInputStyle,
  mentorPillButtonStyle,
  mentorRegistryPalette,
} from "./operator-mentor-registry-shared";

export default function OperatorMentorRegistryForm(args: {
  busyKey: string | null;
  editingMentorId: string | null;
  form: MentorFormState;
  onCancel: () => void;
  onChange: (updater: (current: MentorFormState) => MentorFormState) => void;
  onSubmit: () => Promise<void>;
}) {
  const submitBusy = args.busyKey === `create:${args.editingMentorId ?? "new"}`
    || args.busyKey === `update:${args.editingMentorId ?? "new"}`;

  return (
    <section
      style={{
        background: mentorRegistryPalette.white,
        border: `1px solid ${mentorRegistryPalette.chalk}`,
        padding: 20,
        boxShadow: mentorCardShadow(),
        display: "grid",
        gap: 16,
      }}
    >
      <div style={{ display: "grid", gap: 6 }}>
        <div style={{ color: mentorRegistryPalette.gravel, fontSize: 12, textTransform: "uppercase", letterSpacing: "0.12em" }}>
          {args.editingMentorId ? "Edit mentor" : "Create mentor"}
        </div>
        <div
          style={{
            color: mentorRegistryPalette.obsidian,
            fontFamily: EDITORIAL_SERIF,
            fontSize: 30,
            fontWeight: 300,
            letterSpacing: "-0.02em",
            lineHeight: 1.08,
          }}
        >
          {args.editingMentorId ? "Update registry profile" : "Add a mentor profile"}
        </div>
        <div style={{ color: mentorRegistryPalette.gravel, fontSize: 14, lineHeight: 1.55 }}>
          Keep signals structured so matching can use stage, industry, and expertise context instead of only free-form notes.
        </div>
      </div>

      <div style={{ display: "grid", gap: 12 }}>
        <MentorField label="Mentor name">
          <input
            value={args.form.name}
            onChange={(event) => args.onChange((current) => ({ ...current, name: event.target.value }))}
            style={mentorInputStyle()}
          />
        </MentorField>
        <MentorField label="Headline">
          <input
            value={args.form.headline}
            onChange={(event) => args.onChange((current) => ({ ...current, headline: event.target.value }))}
            style={mentorInputStyle()}
          />
        </MentorField>
        <div style={{ display: "grid", gap: 12, gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))" }}>
          <MentorField label="Email">
            <input
              value={args.form.email}
              onChange={(event) => args.onChange((current) => ({ ...current, email: event.target.value }))}
              style={mentorInputStyle()}
            />
          </MentorField>
          <MentorField label="LinkedIn">
            <input
              value={args.form.linkedinUrl}
              onChange={(event) => args.onChange((current) => ({ ...current, linkedinUrl: event.target.value }))}
              style={mentorInputStyle()}
            />
          </MentorField>
        </div>
        <MentorField label="Industries">
          <textarea
            rows={2}
            value={args.form.industries}
            onChange={(event) => args.onChange((current) => ({ ...current, industries: event.target.value }))}
            style={mentorInputStyle()}
          />
        </MentorField>
        <MentorField label="Expertise">
          <textarea
            rows={2}
            value={args.form.expertise}
            onChange={(event) => args.onChange((current) => ({ ...current, expertise: event.target.value }))}
            style={mentorInputStyle()}
          />
        </MentorField>
        <div style={{ display: "grid", gap: 12, gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))" }}>
          <MentorField label="Strengths">
            <textarea
              rows={2}
              value={args.form.strengths}
              onChange={(event) => args.onChange((current) => ({ ...current, strengths: event.target.value }))}
              style={mentorInputStyle()}
            />
          </MentorField>
          <MentorField label="Topics">
            <textarea
              rows={2}
              value={args.form.topics}
              onChange={(event) => args.onChange((current) => ({ ...current, topics: event.target.value }))}
              style={mentorInputStyle()}
            />
          </MentorField>
        </div>
        <div style={{ display: "grid", gap: 12, gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))" }}>
          <MentorField label="Compatible stages">
            <input
              value={args.form.compatibleStages}
              onChange={(event) => args.onChange((current) => ({ ...current, compatibleStages: event.target.value }))}
              style={mentorInputStyle()}
            />
          </MentorField>
          <MentorField label="Availability">
            <select
              value={args.form.availability}
              onChange={(event) => args.onChange((current) => ({
                ...current,
                availability: event.target.value as OperatorWorkspaceMentor["availability"],
              }))}
              style={mentorInputStyle()}
            >
              <option value="available">Available</option>
              <option value="limited">Limited</option>
              <option value="paused">Paused</option>
            </select>
          </MentorField>
        </div>
        <MentorField label="Capacity">
          <input
            value={args.form.capacity}
            onChange={(event) => args.onChange((current) => ({ ...current, capacity: event.target.value }))}
            style={mentorInputStyle()}
          />
        </MentorField>
        <MentorField label="Operator notes">
          <textarea
            rows={3}
            value={args.form.notes}
            onChange={(event) => args.onChange((current) => ({ ...current, notes: event.target.value }))}
            style={mentorInputStyle()}
          />
        </MentorField>
      </div>

      <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
        <button
          type="button"
          disabled={submitBusy}
          onClick={() => {
            void args.onSubmit();
          }}
          style={mentorPillButtonStyle("filled")}
        >
          {submitBusy
            ? "Saving..."
            : args.editingMentorId
              ? "Save mentor"
              : "Create mentor"}
        </button>
        {args.editingMentorId ? (
          <button type="button" onClick={args.onCancel} style={mentorPillButtonStyle("ghost")}>
            Cancel edit
          </button>
        ) : null}
      </div>
    </section>
  );
}
