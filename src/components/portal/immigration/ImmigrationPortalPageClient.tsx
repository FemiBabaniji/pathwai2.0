"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { PathwaiButton, PathwaiFrame, PathwaiKicker, PathwaiTag } from "@/components/pathwai";
import { ImmigrationWorkspaceCanvas } from "@/components/portal/immigration/ImmigrationWorkspaceCanvas";
import { PortalAccessGate } from "@/components/portal-system/PortalAccessGate";
import { PortalEditingProvider } from "@/components/portal-system/PortalEditingProvider";
import { PortalInlineDots, PortalSplashLoader } from "@/components/portal-system/PortalLoadingPrimitives";
import { buildAuthCallbackUrl, persistAuthNextPath } from "@/lib/auth/redirect";
import { resolvePortalSurfaceContract } from "@/lib/portal-system/surface-contract";
import {
  isImmigrationWorkspacePublicSnapshot,
} from "@/lib/immigration/workspace/published-snapshot";
import {
  buildPublicPortalApiPath,
  buildPublicPortalPagePath,
} from "@/lib/public-runtime/shared/routes";
import { createClient } from "@/lib/supabase/client";
import { bfnPathwaiStyle } from "@/lib/design-system/pathwai/bfn";
import { pathwaiTypographyTokens as T } from "@/lib/design-system/typography/tokens";

type PortalEngagement = {
  id: string;
  slug: string;
  name: string;
  tenantSlug?: string | null;
  latestChanges: string[];
  portalState?: unknown;
};

type PortalAccessContext = {
  portal: {
    slug: string;
    roomName: string;
    clientName: string;
    brandName: string;
    templateLabel: string;
    headline: string;
    intro: string;
    accentColor: string;
    ownerName: string;
  };
  invitation: {
    email: string;
    name: string;
    role: string;
    expiresAt: string;
    acceptedAt?: string | null;
    revokedAt?: string | null;
    status: "valid" | "accepted" | "expired" | "revoked";
  } | null;
};

function buildPortalOAuthCallbackUrl() {
  return buildAuthCallbackUrl(buildPortalSaveNextPath());
}

function buildPortalSaveNextPath() {
  const nextUrl = new URL(window.location.href);
  nextUrl.searchParams.set("save_portal", "1");
  nextUrl.searchParams.delete("saved");
  return `${nextUrl.pathname}${nextUrl.search}`;
}

function persistPortalSaveNext() {
  persistAuthNextPath(buildPortalSaveNextPath());
}

function PortalSaveBanner(props: {
  slug: string;
  token?: string | null;
  roomName: string;
  saved: boolean;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const supabase = useMemo(() => createClient(), []);
  const [status, setStatus] = useState<"idle" | "signing_in" | "claiming" | "error">("idle");
  const [message, setMessage] = useState<string>("");
  const autoClaimStartedRef = useRef(false);
  const saveRequested = searchParams.get("save_portal") === "1";

  const claimPortal = useCallback(async () => {
    if (!props.token) {
      return;
    }

    setStatus("claiming");
    setMessage("");
    const response = await fetch(buildPublicPortalApiPath({
      slug: props.slug,
      runtimeFamily: "immigration",
      suffix: "claim",
    }), {
      method: "POST",
      headers: {
        "content-type": "application/json",
      },
      body: JSON.stringify({
        token: props.token,
      }),
    });
    const payload = await response.json().catch(() => ({})) as { error?: string };
    if (!response.ok) {
      throw new Error(payload.error || "Failed to save portal");
    }

    router.replace(`${window.location.pathname}?saved=1`);
  }, [props.slug, props.token, router]);

  const handleSave = useCallback(async () => {
    if (!props.token) {
      return;
    }

    const { data, error } = await supabase.auth.getUser();
    if (error) {
      setStatus("error");
      setMessage(error.message);
      return;
    }

    if (data.user) {
      try {
        await claimPortal();
      } catch (claimError) {
        setStatus("error");
        setMessage(claimError instanceof Error ? claimError.message : "Failed to save portal");
      }
      return;
    }

    setStatus("signing_in");
    setMessage("");
    persistPortalSaveNext();
    const { error: signInError } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: buildPortalOAuthCallbackUrl(),
      },
    });

    if (signInError) {
      setStatus("error");
      setMessage(signInError.message);
    }
  }, [claimPortal, props.token, supabase]);

  useEffect(() => {
    if (!props.token || !saveRequested || autoClaimStartedRef.current) {
      return;
    }

    autoClaimStartedRef.current = true;
    void (async () => {
      const { data, error } = await supabase.auth.getUser();
      if (error || !data.user) {
        autoClaimStartedRef.current = false;
        if (error) {
          setStatus("error");
          setMessage(error.message);
        }
        return;
      }

      try {
        await claimPortal();
      } catch (claimError) {
        setStatus("error");
        setMessage(claimError instanceof Error ? claimError.message : "Failed to save portal");
      }
    })();
  }, [claimPortal, props.token, saveRequested, supabase]);

  if (!props.token && !props.saved) {
    return null;
  }

  return (
    <div className="fixed right-4 top-4 z-50 w-[min(360px,calc(100vw-2rem))]">
      <PathwaiFrame
        theme={bfnPathwaiStyle}
        tone="surface"
        style={{
          padding: 16,
          borderRadius: bfnPathwaiStyle.radius.panel,
          boxShadow: "0 22px 44px rgba(23, 21, 25, 0.12)",
          background: "rgba(253, 249, 244, 0.97)",
          backdropFilter: "blur(16px)",
        }}
      >
        <PathwaiKicker
          label={props.saved ? "Portal saved" : "Save access"}
          detail={props.saved ? props.roomName : `Save ${props.roomName} to your account`}
          theme={bfnPathwaiStyle}
          detailStyle={{
            color: bfnPathwaiStyle.palette.text,
            ...T.cardTitle,
            fontSize: 18,
            lineHeight: 1.15,
          }}
        />
        <p
          style={{
            marginTop: 10,
            color: bfnPathwaiStyle.palette.textMuted,
            ...T.cardBody,
          }}
        >
          {props.saved
            ? "Google sign-in is linked. You can reopen this workspace from your account without the shared link."
            : "Sign in once with Google, then reopen this immigration workspace from your account without reusing the shared link."}
        </p>
        {!props.saved ? (
          <PathwaiButton
            onClick={() => void handleSave()}
            disabled={status === "signing_in" || status === "claiming"}
            colorway="accent"
            size="default"
            block
            theme={bfnPathwaiStyle}
            style={{ marginTop: 14 }}
          >
            {status === "claiming"
              ? <PortalInlineDots label="Saving portal" />
              : status === "signing_in"
                ? <PortalInlineDots label="Opening Google" />
                : "Continue with Google"}
          </PathwaiButton>
        ) : null}
        {message ? (
          <p
            style={{
              marginTop: 12,
              color: status === "error" ? "#8d4e38" : bfnPathwaiStyle.palette.sage,
              ...T.brandMeta,
            }}
          >
            {message}
          </p>
        ) : null}
        {props.saved ? (
          <div style={{ marginTop: 12 }}>
            <PathwaiTag tone="success" theme={bfnPathwaiStyle}>
              Workspace access saved
            </PathwaiTag>
          </div>
        ) : null}
      </PathwaiFrame>
    </div>
  );
}

function ImmigrationPortalPageContent(props: {
  slug: string;
  allowOperatorActions?: boolean;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  const invite = searchParams.get("invite");
  const saved = searchParams.get("saved") === "1";
  const [engagement, setEngagement] = useState<PortalEngagement | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [accessStatus, setAccessStatus] = useState<number | null>(null);
  const [accessContext, setAccessContext] = useState<PortalAccessContext | null>(null);

  const apiPath = useCallback((suffix?: string) => buildPublicPortalApiPath({
    slug: props.slug,
    runtimeFamily: "immigration",
    token,
    invite,
    suffix,
  }), [invite, props.slug, token]);

  const canonicalPortalPath = useMemo(() => buildPublicPortalPagePath({
    slug: props.slug,
    runtimeFamily: "immigration",
  }), [props.slug]);

  const fetchEngagement = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      setAccessStatus(null);
      setAccessContext(null);

      const response = await fetch(apiPath(), { cache: "no-store" });
      const payload = await response.json().catch(() => null) as { error?: string } | null;
      if (!response.ok) {
        setAccessStatus(response.status);
        setError(
          response.status === 404
            ? "Portal not found"
            : response.status === 403
              ? "Access denied"
              : response.status === 401
                ? "Sign in or use a valid access link"
                : payload?.error || "Failed to load portal",
        );

        if (response.status === 401 || response.status === 403) {
          const accessResponse = await fetch(apiPath("access"), { cache: "no-store" });
          if (accessResponse.ok) {
            const accessData = await accessResponse.json();
            setAccessContext(accessData as PortalAccessContext);
          }
        }

        setEngagement(null);
        return false;
      }

      setEngagement((payload as { engagement?: PortalEngagement } | null)?.engagement ?? null);
      return true;
    } catch {
      setError("Failed to load portal");
      setEngagement(null);
      return false;
    } finally {
      setLoading(false);
    }
  }, [apiPath]);

  useEffect(() => {
    void fetchEngagement();
  }, [fetchEngagement]);

  useEffect(() => {
    if (!saved) {
      return;
    }

    const timeout = window.setTimeout(() => {
      router.replace(canonicalPortalPath);
    }, 5000);
    return () => window.clearTimeout(timeout);
  }, [canonicalPortalPath, router, saved]);

  if (loading) {
    return (
      <PortalSplashLoader
        className="min-h-screen"
        title="Immigration Workspace"
        words={[
          "Loading your matter workspace...",
          "Syncing requests and documents...",
          "Almost ready...",
        ]}
      />
    );
  }

  if (error || !engagement) {
    if ((accessStatus === 401 || accessStatus === 403) && accessContext) {
      return <PortalAccessGate context={accessContext} accessDenied={accessStatus === 403} />;
    }

    return (
      <div className="min-h-screen bg-[#f1f0ec] px-6 py-10 text-zinc-900">
        <div className="mx-auto max-w-[1500px] rounded-[34px] border border-zinc-200 bg-[#fbfbf8] p-10 shadow-[0_18px_60px_rgba(0,0,0,0.08)]">
          <div className="text-lg font-semibold">{error || "Portal unavailable"}</div>
          <p className="mt-2 text-sm text-zinc-500">Please check the shared link or contact your case team.</p>
        </div>
      </div>
    );
  }

  const immigrationWorkspaceSnapshot = isImmigrationWorkspacePublicSnapshot(engagement.portalState)
    ? engagement.portalState
    : null;

  const bannerRoomName = immigrationWorkspaceSnapshot?.workspace.matter.displayName ?? engagement.name;

  const immigrationControllerContext = {
    dispatchUrl: "/api/controller/dispatch",
    packetId: engagement.id,
    portalId: engagement.id,
    portalSlug: props.slug,
    tenantSlug: engagement.tenantSlug ?? null,
    runtimeFamily: "immigration" as const,
    token,
    invite,
  };
  const immigrationSurface = immigrationWorkspaceSnapshot
    ? resolvePortalSurfaceContract(
        immigrationWorkspaceSnapshot.template.productConfig ?? {
          runtimeFamily: immigrationWorkspaceSnapshot.runtimeFamily,
          workspaceStructureKey: "immigration_reference_stack_v1",
          widgetSetKey: "immigration_workspace_matter_v2",
        },
      )
    : null;

  if (immigrationWorkspaceSnapshot) {
    const workspaceCanvas = (
      <ImmigrationWorkspaceCanvas
        snapshot={immigrationWorkspaceSnapshot}
        latestChanges={engagement.latestChanges}
        operatorPortalId={props.allowOperatorActions ? engagement.id : null}
        portalContext={{
          slug: props.slug,
          token,
          invite,
        }}
        controllerContext={immigrationControllerContext}
        onRefreshPortal={fetchEngagement}
      />
    );

    return (
      <>
        <PortalSaveBanner
          slug={props.slug}
          token={token}
          roomName={bannerRoomName}
          saved={saved}
        />
        {immigrationSurface?.editingProviderRequired ? (
          <PortalEditingProvider
            slug={props.slug}
            token={token}
            invite={invite}
            runtimeFamily={immigrationSurface.runtimeFamily}
            latestChanges={engagement.latestChanges}
            onRefreshPortal={fetchEngagement}
          >
            {workspaceCanvas}
          </PortalEditingProvider>
        ) : workspaceCanvas}
      </>
    );
  }

  return (
    <div className="min-h-screen bg-[#f1f0ec] px-6 py-10 text-zinc-900">
      <div className="mx-auto max-w-[1480px] rounded-[34px] border border-zinc-200 bg-[#fbfbf8] p-10 shadow-[0_18px_60px_rgba(0,0,0,0.08)]">
        <div className="text-lg font-semibold">This portal is not published to the live immigration workspace contract.</div>
        <p className="mt-2 text-sm text-zinc-500">
          Republish the matter workspace so this page can render the instantiated portal snapshot directly.
        </p>
      </div>
    </div>
  );
}

export default function ImmigrationPortalPageClient(props: {
  slug: string;
  allowOperatorActions?: boolean;
}) {
  return (
    <Suspense fallback={null}>
      <ImmigrationPortalPageContent {...props} />
    </Suspense>
  );
}
