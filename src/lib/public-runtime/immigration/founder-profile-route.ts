import { NextResponse, type NextRequest } from "next/server";
import {
  summarizeFounderWidgetLabel,
} from "@/lib/immigration/founder-profile-draft";
import {
  dispatchImmigrationFounderProfileMutationWithRepository,
  loadImmigrationFounderProfileEditingSession,
  type FounderEditableWidgetId,
  type FounderProfileDraft,
  type ImmigrationFounderProfileMutationResult as FounderProfileMutationResult,
  type ImmigrationFounderProfileSessionResult as FounderProfileSessionResult,
} from "@/lib/public-runtime/immigration/founder-profile-repository";
import { createClient } from "@/lib/supabase/server";

type Params = {
  params: Promise<{ slug: string }>;
};

function readWidgetId(value: unknown): FounderEditableWidgetId | null {
  switch (value) {
    case "founder_identity":
    case "metric_strip":
    case "founder_snapshot":
    case "venture_summary":
    case "program_goals":
    case "open_to":
    case "contact":
      return value;
    default:
      return null;
  }
}

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function buildRouteParams(request: NextRequest, body?: Record<string, unknown>) {
  return {
    token: readString(body?.token) ?? readString(request.nextUrl.searchParams.get("token")),
    invite: readString(body?.invite) ?? readString(request.nextUrl.searchParams.get("invite")),
    host: request.headers.get("x-forwarded-host") || request.headers.get("host"),
  };
}

function buildUpdateSummary(args: {
  widgetId: FounderEditableWidgetId | null;
  profile: FounderProfileDraft;
}) {
  if (args.widgetId) {
    return `Founder updated ${summarizeFounderWidgetLabel(args.widgetId)}.`;
  }

  const startupName = typeof args.profile.startupName === "string" && args.profile.startupName.trim().length > 0
    ? args.profile.startupName.trim()
    : "startup";
  return `Founder updated ${startupName} profile.`;
}

async function loadEditingSession(args: {
  slug: string;
  user: { id: string; email?: string | null } | null;
  token?: string | null;
  invite?: string | null;
  host?: string | null;
}) {
  return loadImmigrationFounderProfileEditingSession(args as never) as Promise<FounderProfileSessionResult>;
}

async function runFounderProfileMutation(args: {
  context: unknown;
  currentDraft: FounderProfileDraft;
  widgetId: FounderEditableWidgetId | null;
  updates: Partial<FounderProfileDraft>;
  actorId: string;
  summary: string;
}) {
  return dispatchImmigrationFounderProfileMutationWithRepository({
    context: args.context,
    currentDraft: args.currentDraft,
    widgetId: args.widgetId,
    updates: args.updates,
    source: "founder_portal_update",
    summary: args.summary,
    eventType: "founder_portal_updated",
    actorId: args.actorId,
    buildEventPayload: ({
      nextProfile,
      startupName,
      changedCanonicalPaths,
    }: {
      nextProfile: FounderProfileDraft;
      startupName: string;
      changedCanonicalPaths: string[];
    }) => ({
      widgetId: args.widgetId,
      summary: args.summary,
      founderName: typeof nextProfile.founderName === "string" ? nextProfile.founderName : null,
      startupName,
      source: "founder_claimed_portal",
      sections: args.widgetId ? [args.widgetId] : changedCanonicalPaths,
    }),
  } as never) as Promise<FounderProfileMutationResult>;
}

export async function GET(request: NextRequest, props: Params) {
  const { slug } = await props.params;
  const supabase = await createClient(request.headers.get("host"));
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const sessionResult = await loadEditingSession({
    slug,
    user: user ?? null,
    ...buildRouteParams(request),
  });

  if (!sessionResult.ok) {
    return NextResponse.json({ error: sessionResult.error }, { status: sessionResult.status });
  }

  const rollout = sessionResult.session.rollout ?? {
    tenantRolloutState: "enabled",
    featureFlags: {},
    experimentAssignments: {},
  };

  return NextResponse.json({
    session: {
      available: true,
      canEdit: sessionResult.session.canEdit,
      reason: sessionResult.session.reason,
      founderClaimed: sessionResult.session.founderClaimed,
      savedToAccount: sessionResult.session.savedToAccount,
      emailMatchesFounder: sessionResult.session.emailMatchesFounder,
      founderEmail: sessionResult.session.founderEmail,
      currentUserEmail: sessionResult.session.currentUserEmail,
      profile: sessionResult.session.profile,
      discordAgentConfig: sessionResult.session.discordAgentConfig,
      activeProposal: sessionResult.session.activeProposal,
      activeContextSubmission: sessionResult.session.activeContextSubmission,
      requestInbox: sessionResult.session.requestInbox,
      questionnaireSubmissionLog: sessionResult.session.questionnaireSubmissionLog,
      changeTimeline: sessionResult.session.changeTimeline,
      connection: sessionResult.session.connection ?? null,
      rollout: {
        tenantRolloutState: rollout.tenantRolloutState,
        featureFlags: rollout.featureFlags,
        experimentAssignments: rollout.experimentAssignments,
      },
    },
  });
}

export async function POST(request: NextRequest, props: Params) {
  const { slug } = await props.params;
  const supabase = await createClient(request.headers.get("host"));
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  let body: {
    profile?: FounderProfileDraft;
    updates?: Partial<FounderProfileDraft>;
    widgetId?: FounderEditableWidgetId | null;
    token?: string | null;
    invite?: string | null;
  };
  try {
    body = (await request.json()) as {
      profile?: FounderProfileDraft;
      updates?: Partial<FounderProfileDraft>;
      widgetId?: FounderEditableWidgetId | null;
      token?: string | null;
      invite?: string | null;
    };
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const sessionResult = await loadEditingSession({
    slug,
    user,
    ...buildRouteParams(request, body as Record<string, unknown>),
  });

  if (!sessionResult.ok) {
    return NextResponse.json({ error: sessionResult.error }, { status: sessionResult.status });
  }

  if (!sessionResult.session.canEdit || !sessionResult.session.profile) {
    return NextResponse.json(
      {
        error: sessionResult.session.reason ?? "Only the portal owner account can edit this profile.",
      },
      { status: 403 },
    );
  }

  const widgetId = readWidgetId(body.widgetId);
  const updates = body.profile ?? body.updates ?? {};
  const nextProfilePreview = {
    ...sessionResult.session.profile,
    ...updates,
  };
  const summary = buildUpdateSummary({
    widgetId,
    profile: nextProfilePreview,
  });

  let result: FounderProfileMutationResult;
  try {
    result = await runFounderProfileMutation({
      context: sessionResult.session.context,
      currentDraft: sessionResult.session.profile,
      widgetId,
      updates,
      actorId: user.id,
      summary,
    });
  } catch (error) {
    console.error("[founder-profile-update-api] update error:", error);
    return NextResponse.json({ error: "Failed to update founder profile" }, { status: 500 });
  }

  return NextResponse.json({
    portal: {
      id: sessionResult.session.context.portal.id,
      name: result.startupName,
      portalState: result.portalState,
    },
    profile: result.nextProfile,
  });
}
