import { sendManagedEmail, type ManagedEmailResult } from "@/lib/email/client";

type MentorEmailBaseArgs = {
  tenantId: string;
  programName: string;
  cohortLabel: string;
  mentorName: string;
  mentorEmail: string;
};

type MentorAssignmentEmailArgs = MentorEmailBaseArgs & {
  founderName?: string | null;
  startupName: string;
};

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll("\"", "&quot;")
    .replaceAll("'", "&#39;");
}

function buildProgramLine(programName: string, cohortLabel: string) {
  const trimmedCohort = cohortLabel.trim();
  return trimmedCohort ? `${programName} (${trimmedCohort})` : programName;
}

export async function sendAcceleratorMentorInvitationEmail(
  args: MentorEmailBaseArgs,
): Promise<ManagedEmailResult> {
  const programLine = buildProgramLine(args.programName, args.cohortLabel);
  const mentorName = args.mentorName.trim() || "there";

  return sendManagedEmail({
    tenantId: args.tenantId,
    to: args.mentorEmail,
    fromName: args.programName,
    subject: `You've been added as a mentor for ${args.programName}`,
    tags: [{ name: "category", value: "accelerator-mentor-invite" }],
    html: `
      <div style="font-family: system-ui, sans-serif; max-width: 560px; margin: 0 auto; padding: 32px;">
        <p style="color: #64748b; font-size: 12px; text-transform: uppercase; letter-spacing: 0.08em; margin: 0 0 24px;">${escapeHtml(programLine)}</p>
        <h1 style="margin: 0 0 16px; font-size: 26px; line-height: 1.2; color: #0f172a;">Welcome to the mentor roster</h1>
        <p style="margin: 0 0 14px; color: #334155; line-height: 1.7;">Hi ${escapeHtml(mentorName)}, you've been added to the mentor registry for <strong>${escapeHtml(args.programName)}</strong>.</p>
        <p style="margin: 0 0 14px; color: #334155; line-height: 1.7;">We'll use this profile to coordinate founder matches, outreach, and program operations.</p>
        <p style="margin: 24px 0 0; color: #94a3b8; font-size: 12px; line-height: 1.6;">If this was unexpected, reply to this email and the program team can update your mentor record.</p>
      </div>
    `,
    text: [
      `${programLine}`,
      "",
      `Hi ${mentorName},`,
      "",
      `You've been added to the mentor registry for ${args.programName}.`,
      "We'll use this profile to coordinate founder matches, outreach, and program operations.",
      "",
      "If this was unexpected, reply to this email and the program team can update your mentor record.",
    ].join("\n"),
  });
}

export async function sendAcceleratorMentorAssignmentEmail(
  args: MentorAssignmentEmailArgs,
): Promise<ManagedEmailResult> {
  const programLine = buildProgramLine(args.programName, args.cohortLabel);
  const mentorName = args.mentorName.trim() || "there";
  const founderLine = args.founderName?.trim()
    ? `${args.founderName.trim()} at ${args.startupName}`
    : args.startupName;

  return sendManagedEmail({
    tenantId: args.tenantId,
    to: args.mentorEmail,
    fromName: args.programName,
    subject: `New founder assignment in ${args.programName}`,
    tags: [{ name: "category", value: "accelerator-mentor-assignment" }],
    html: `
      <div style="font-family: system-ui, sans-serif; max-width: 560px; margin: 0 auto; padding: 32px;">
        <p style="color: #64748b; font-size: 12px; text-transform: uppercase; letter-spacing: 0.08em; margin: 0 0 24px;">${escapeHtml(programLine)}</p>
        <h1 style="margin: 0 0 16px; font-size: 26px; line-height: 1.2; color: #0f172a;">You've been matched with a founder</h1>
        <p style="margin: 0 0 14px; color: #334155; line-height: 1.7;">Hi ${escapeHtml(mentorName)}, you've been assigned to support <strong>${escapeHtml(founderLine)}</strong>.</p>
        <p style="margin: 0 0 14px; color: #334155; line-height: 1.7;">The program team can follow up with scheduling details, context, or next steps as needed.</p>
        <p style="margin: 24px 0 0; color: #94a3b8; font-size: 12px; line-height: 1.6;">If you need the assignment updated, reply to this message and the operator team can adjust it.</p>
      </div>
    `,
    text: [
      `${programLine}`,
      "",
      `Hi ${mentorName},`,
      "",
      `You've been assigned to support ${founderLine}.`,
      "The program team can follow up with scheduling details, context, or next steps as needed.",
      "",
      "If you need the assignment updated, reply to this message and the operator team can adjust it.",
    ].join("\n"),
  });
}
