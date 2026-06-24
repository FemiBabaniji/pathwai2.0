import { Resend } from "resend";
import { getAppUrl } from "./stripe";

let resend: Resend | null = null;

function getResendClient() {
  if (!process.env.RESEND_API_KEY) {
    return null;
  }

  if (!resend) {
    resend = new Resend(process.env.RESEND_API_KEY);
  }

  return resend;
}

export async function sendBillingDunningEmail(args: {
  to: string;
  tenantName: string;
  reminderDay: 1 | 3 | 7;
  currentPeriodEndAt?: string | null;
  gracePeriodEndsAt?: string | null;
}) {
  const client = getResendClient();
  if (!client) {
    return { success: true, skipped: "missing_resend_api_key" as const };
  }

  const subject = args.reminderDay === 1
    ? `${args.tenantName}: payment method needs attention`
    : args.reminderDay === 3
      ? `${args.tenantName}: subscription payment is still past due`
      : `${args.tenantName}: final reminder before access is suspended`;
  const billingUrl = `${getAppUrl()}/dashboard/billing`;
  const periodEndLabel = args.currentPeriodEndAt
    ? new Date(args.currentPeriodEndAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
    : null;
  const graceEndLabel = args.gracePeriodEndsAt
    ? new Date(args.gracePeriodEndsAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
    : null;

  try {
    const { error } = await client.emails.send({
      from: `${args.tenantName} Billing <billing@coarray.app>`,
      to: args.to,
      subject,
      html: `
        <div style="font-family: system-ui, sans-serif; max-width: 560px; margin: 0 auto; padding: 32px;">
          <p style="color: #64748b; font-size: 12px; text-transform: uppercase; letter-spacing: 0.08em; margin-bottom: 24px;">
            ${args.tenantName}
          </p>
          <h1 style="margin: 0 0 16px; font-size: 28px; line-height: 1.1; color: #0f172a;">
            Payment failed for your subscription
          </h1>
          <p style="margin: 0 0 14px; color: #334155; line-height: 1.7;">
            We could not collect the latest subscription payment for your workspace.
            Update the payment method in billing to keep access uninterrupted.
          </p>
          <p style="margin: 0 0 24px; color: #334155; line-height: 1.7;">
            ${periodEndLabel ? `Current billing period ends ${periodEndLabel}. ` : ""}
            ${graceEndLabel ? `Access remains available until ${graceEndLabel}.` : ""}
          </p>
          <a href="${billingUrl}" style="display: inline-block; background: #0f172a; color: #fff; text-decoration: none; padding: 12px 18px; border-radius: 10px; font-weight: 600;">
            Open billing settings
          </a>
        </div>
      `,
    });

    if (error) {
      return { success: false, error: error.message };
    }

    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to send billing dunning email",
    };
  }
}
