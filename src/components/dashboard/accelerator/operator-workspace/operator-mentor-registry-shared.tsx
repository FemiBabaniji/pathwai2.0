"use client";

import type { CSSProperties, ReactNode } from "react";
import type { OperatorWorkspaceMentor } from "@/lib/accelerator/operator-workspace";

export const EDITORIAL_SERIF =
  '"Cormorant Garamond", "Iowan Old Style", "Palatino Linotype", Georgia, serif';

export const mentorRegistryPalette = {
  eggshell: "#FDFCFC",
  powder: "#F5F3F1",
  chalk: "#E5E5E5",
  gravel: "#777169",
  slate: "#A59F97",
  obsidian: "#000000",
  white: "#FFFFFF",
  signalBlue: "#0F5FA8",
  powderBlue: "#EEF4FB",
  sage: "#EEF6F3",
  amber: "#FBF4E5",
} as const;

export type MentorFormState = {
  availability: OperatorWorkspaceMentor["availability"];
  capacity: string;
  compatibleStages: string;
  email: string;
  expertise: string;
  headline: string;
  industries: string;
  linkedinUrl: string;
  name: string;
  notes: string;
  strengths: string;
  topics: string;
};

export function emptyMentorForm(): MentorFormState {
  return {
    name: "",
    headline: "",
    email: "",
    linkedinUrl: "",
    industries: "",
    expertise: "",
    strengths: "",
    topics: "",
    compatibleStages: "",
    availability: "available",
    capacity: "",
    notes: "",
  };
}

export function joinValues(values: readonly string[]) {
  return values.join(", ");
}

export function splitValues(value: string) {
  return [...new Set(value
    .split(/[\n,]/g)
    .map((entry) => entry.trim())
    .filter(Boolean))];
}

export function formatAvailability(value: OperatorWorkspaceMentor["availability"]) {
  return value === "available"
    ? "Available"
    : value === "limited"
      ? "Limited"
      : "Paused";
}

export function mentorToFormState(mentor: OperatorWorkspaceMentor): MentorFormState {
  return {
    name: mentor.mentorName,
    headline: mentor.headline ?? "",
    email: mentor.email ?? "",
    linkedinUrl: mentor.linkedinUrl ?? "",
    industries: joinValues(mentor.industries),
    expertise: joinValues(mentor.expertise),
    strengths: joinValues(mentor.strengths),
    topics: joinValues(mentor.topics),
    compatibleStages: joinValues(mentor.compatibleStages),
    availability: mentor.availability,
    capacity: mentor.capacity === null ? "" : String(mentor.capacity),
    notes: mentor.notes ?? "",
  };
}

export function mentorCardShadow() {
  return "rgba(0, 0, 0, 0.4) 0px 0px 1px 0px, rgba(0, 0, 0, 0.04) 0px 2px 4px 0px";
}

export function mentorInputStyle(): CSSProperties {
  return {
    width: "100%",
    border: `1px solid ${mentorRegistryPalette.chalk}`,
    background: mentorRegistryPalette.white,
    color: mentorRegistryPalette.obsidian,
    padding: "12px 14px",
    fontSize: 14,
    lineHeight: 1.45,
    boxShadow: "rgba(0, 0, 0, 0.075) 0px 0px 0px 0.5px inset",
  };
}

export function mentorPillButtonStyle(kind: "filled" | "ghost"): CSSProperties {
  return {
    borderRadius: 9999,
    border: `1px solid ${mentorRegistryPalette.chalk}`,
    padding: "10px 14px",
    fontSize: 14,
    fontWeight: 500,
    lineHeight: 1,
    cursor: "pointer",
    background: kind === "filled" ? mentorRegistryPalette.obsidian : mentorRegistryPalette.white,
    color: kind === "filled" ? mentorRegistryPalette.eggshell : mentorRegistryPalette.obsidian,
    boxShadow: "rgba(0,0,0,0.06) 0px 0px 0px 1px, rgba(0,0,0,0.04) 0px 1px 2px, rgba(0,0,0,0.04) 0px 2px 4px",
  };
}

export function MentorField(args: {
  children: ReactNode;
  label: string;
}) {
  return (
    <label style={{ display: "grid", gap: 8 }}>
      <span style={{ color: mentorRegistryPalette.gravel, fontSize: 13 }}>{args.label}</span>
      {args.children}
    </label>
  );
}

export function MentorFlowStep(args: {
  body: string;
  index: number;
}) {
  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "28px minmax(0, 1fr)",
        gap: 10,
        alignItems: "flex-start",
        border: `1px solid ${mentorRegistryPalette.chalk}`,
        background: mentorRegistryPalette.powder,
        padding: 12,
      }}
    >
      <div
        style={{
          display: "grid",
          placeItems: "center",
          width: 28,
          height: 28,
          borderRadius: 9999,
          background: mentorRegistryPalette.white,
          color: mentorRegistryPalette.obsidian,
          fontSize: 12,
          fontWeight: 500,
        }}
      >
        {args.index}
      </div>
      <div style={{ color: mentorRegistryPalette.gravel, fontSize: 13, lineHeight: 1.55 }}>
        {args.body}
      </div>
    </div>
  );
}

export function MentorTag(args: {
  label: string;
  tone: "blue" | "soft";
}) {
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
        borderRadius: 9999,
        border: `1px solid ${mentorRegistryPalette.chalk}`,
        padding: "6px 10px",
        fontSize: 12,
        lineHeight: 1,
        color: args.tone === "blue" ? mentorRegistryPalette.signalBlue : mentorRegistryPalette.obsidian,
        background: args.tone === "blue" ? mentorRegistryPalette.powderBlue : mentorRegistryPalette.powder,
      }}
    >
      {args.label}
    </span>
  );
}
