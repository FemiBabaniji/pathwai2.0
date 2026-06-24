"use client";

import dynamic from "next/dynamic";
import type { FormEvent, ReactNode } from "react";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { InlineDots, SplashLoader } from "@/components/accelerator/loading";
import { resolveAcceleratorPortalSkin } from "@/components/accelerator/shell/accelerator-portal-skin";
import { renderAcceleratorFounderPortalByTenantPortalRegistration } from "@/components/accelerator/shell/accelerator-founder-renderers";
import { PathwaiButton, PathwaiFrame, PathwaiKicker, PathwaiTag } from "@/components/pathwai";
import { AcceleratorPortalAccessGate } from "@/components/portal/AcceleratorPortalAccessGate";
import type { AcceleratorPortalPageEngagement } from "@/lib/accelerator/public-page-types";
import { buildFounderPortalWorkspaceLinks } from "@/lib/accelerator/founder-workspace-links";
import type { AcceleratorPortfolioWorkspaceRouteKey } from "@/lib/accelerator/portfolio";
import { resolveAcceleratorTenantPortalRegistration } from "@/lib/accelerator/productization/tenant-portal-registry";
import type { AcceleratorThemePresetKey } from "@/lib/accelerator/productization/schema";
import { buildAuthCallbackUrl, persistAuthNextPath } from "@/lib/auth/redirect";
import { buildTenantPortalApiPath, buildTenantPortalPath } from "@/lib/accelerator/portal-routes";
import { pathwaiTypographyTokens as T } from "@/lib/design-system/typography/tokens";
import type { PortalRuntimeFamily } from "@/lib/portal/runtime-family";
import { createClient } from "@/lib/supabase/client";

type AcceleratorPortalRuntimeFamily = Extract<PortalRuntimeFamily, "accelerator" | "immigration">;

const StartupPortfolioCanvas = dynamic(
  () => import("@/components/accelerator/StartupPortfolioCanvas")
    .then((mod) => mod.StartupPortfolioCanvas),
  { ssr: false },
);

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

type PortalSaveBannerProps = {
  slug: string;
  runtimeFamily: AcceleratorPortalRuntimeFamily;
  token?: string | null;
  founderEmail?: string | null;
  roomName: string;
  saved: boolean;
  themePresetKey?: AcceleratorThemePresetKey | null;
};

function buildPortalSaveNextPath() {
  const nextUrl = new URL(window.location.href);
  nextUrl.searchParams.set("save_portal", "1");
  nextUrl.searchParams.delete("saved");
  return `${nextUrl.pathname}${nextUrl.search}`;
}

function buildPortalOAuthCallbackUrl() {
  return buildAuthCallbackUrl(buildPortalSaveNextPath());
}

function buildPortalMagicCallbackUrl() {
  return buildAuthCallbackUrl(buildPortalSaveNextPath());
}

function persistPortalSaveNext() {
  persistAuthNextPath(buildPortalSaveNextPath());
}

function PortalSaveBanner({ slug, runtimeFamily, token, founderEmail = null, roomName, saved, themePresetKey = null }: PortalSaveBannerProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const supabase = useMemo(() => createClient(), []);
  const theme = resolveAcceleratorPortalSkin(themePresetKey).theme;
  const [status, setStatus] = useState<"idle" | "signing_in" | "sending_link" | "claiming" | "error" | "link_sent">("idle");
  const [saveEmail, setSaveEmail] = useState(founderEmail ?? "");
  const [message, setMessage] = useState<string>("");
  const autoClaimStartedRef = useRef(false);
  const saveRequested = searchParams.get("save_portal") === "1";

  const claimPortal = useCallback(async () => {
    if (!token) return;
    setStatus("claiming");
    setMessage("");

    const res = await fetch(buildTenantPortalApiPath({
      slug,
      runtimeFamily,
      suffix: "claim",
    }), {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ token }),
    });
    const data = await res.json().catch(() => ({})) as { error?: string };

    if (!res.ok) {
      throw new Error(data.error || "Failed to save portal");
    }

    const destination = `${window.location.pathname}?saved=1&panel=profile`;
    router.replace(destination);
  }, [router, runtimeFamily, slug, token]);

  const handleSave = useCallback(async () => {
    if (!token) return;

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
  }, [claimPortal, supabase, token]);

  const handleMagicLink = useCallback(async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!token) return;

    const email = saveEmail.trim();
    if (!email) {
      setStatus("error");
      setMessage("Enter the founder email from intake.");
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

    setStatus("sending_link");
    setMessage("");
    const { error: signInError } = await supabase.auth.signInWithOtp({
      email,
      options: {
        emailRedirectTo: buildPortalMagicCallbackUrl(),
      },
    });

    if (signInError) {
      setStatus("error");
      setMessage(signInError.message);
      return;
    }

    setStatus("link_sent");
    setMessage("Check your email for the founder sign-in link.");
  }, [claimPortal, saveEmail, supabase, token]);

  useEffect(() => {
    if (!token || !saveRequested || autoClaimStartedRef.current) {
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
  }, [claimPortal, saveRequested, supabase, token]);

  if (!token && !saved) {
    return null;
  }

  return (
    <div className="fixed right-4 top-4 z-50 w-[min(360px,calc(100vw-2rem))]">
      <PathwaiFrame
        theme={theme}
        tone="surface"
        style={{
          padding: 16,
          borderRadius: theme.radius.panel,
          boxShadow: "0 22px 44px rgba(23, 21, 25, 0.12)",
          background: "rgba(253, 249, 244, 0.97)",
          backdropFilter: "blur(16px)",
        }}
      >
        <PathwaiKicker
          label={saved ? "Portal saved" : "Save access"}
          detail={saved ? roomName : `Save ${roomName} to your account`}
          theme={theme}
          detailStyle={{
            color: theme.palette.text,
            ...T.cardTitle,
            fontSize: 18,
            lineHeight: 1.15,
          }}
        />
        <p
          style={{
            marginTop: 10,
            color: theme.palette.textMuted,
            ...T.cardBody,
          }}
        >
          {saved
            ? "Account sign-in is linked. If this is the founder account from intake, you can edit the profile directly on this page now."
            : "Sign in once, then come back to this portal from your account without reusing the shared link."}
        </p>
        {!saved ? (
          <div style={{ marginTop: 14, display: "grid", gap: 10 }}>
            <form onSubmit={handleMagicLink} style={{ display: "grid", gap: 8 }}>
              <input
                type="email"
                value={saveEmail}
                onChange={(event) => setSaveEmail(event.target.value)}
                placeholder="founder@example.com"
                autoComplete="email"
                required
                style={{
                  width: "100%",
                  border: `1px solid ${theme.palette.border}`,
                  borderRadius: 6,
                  background: "rgba(255, 255, 255, 0.72)",
                  color: theme.palette.text,
                  padding: "10px 12px",
                  ...T.cardBody,
                }}
              />
              <PathwaiButton
                type="submit"
                disabled={status === "sending_link" || status === "claiming"}
                colorway="accent"
                size="default"
                block
                theme={theme}
              >
                {status === "claiming"
                  ? <InlineDots label="Saving portal" />
                  : status === "sending_link"
                    ? <InlineDots label="Sending link" />
                    : "Send magic link"}
              </PathwaiButton>
            </form>
            <PathwaiButton
              onClick={() => void handleSave()}
              disabled={status === "signing_in" || status === "claiming"}
              colorway="surface"
              size="default"
              block
              theme={theme}
            >
              {status === "claiming"
                ? <InlineDots label="Saving portal" />
                : status === "signing_in"
                  ? <InlineDots label="Opening Google" />
                  : "Continue with Google"}
            </PathwaiButton>
          </div>
        ) : null}
        {message ? (
          <p
            style={{
              marginTop: 12,
              color: status === "error" ? "#8d4e38" : theme.palette.sage,
              ...T.brandMeta,
            }}
          >
            {message}
          </p>
        ) : null}
        {saved ? (
          <div style={{ marginTop: 12 }}>
            <PathwaiTag tone="success" theme={theme}>
              Founder editing unlocked
            </PathwaiTag>
          </div>
        ) : null}
      </PathwaiFrame>
    </div>
  );
}

function AcceleratorPortalPageContent({
  embeddedDirectoryWorkspace = null,
  initialPortalFocusView = "profile",
  initialEngagement = null,
  slug,
  runtimeFamily,
}: {
  embeddedDirectoryWorkspace?: ReactNode | null;
  initialPortalFocusView?: "profile" | AcceleratorPortfolioWorkspaceRouteKey;
  initialEngagement?: AcceleratorPortalPageEngagement | null;
  slug: string;
  runtimeFamily: AcceleratorPortalRuntimeFamily;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const originPortalSlug = searchParams.get("from")?.trim().toLowerCase() || null;
  const token = searchParams.get("token");
  const invite = searchParams.get("invite");
  const saved = searchParams.get("saved") === "1";
  const [engagement, setEngagement] = useState<AcceleratorPortalPageEngagement | null>(initialEngagement);
  const [loading, setLoading] = useState(!initialEngagement);
  const [error, setError] = useState<string | null>(null);
  const [accessStatus, setAccessStatus] = useState<number | null>(null);
  const [accessContext, setAccessContext] = useState<PortalAccessContext | null>(null);

  const apiPath = useCallback((suffix?: string) => buildTenantPortalApiPath({
    slug,
    runtimeFamily,
    token,
    invite,
    suffix,
  }), [invite, runtimeFamily, slug, token]);

  const canonicalPortalPath = useMemo(() => buildTenantPortalPath({
    slug,
    runtimeFamily,
  }), [runtimeFamily, slug]);
  const workspaceLinks = useMemo(() => buildFounderPortalWorkspaceLinks({
    runtimeFamily,
    slug,
    token,
    invite,
    originPortalSlug,
  }), [invite, originPortalSlug, runtimeFamily, slug, token]);

  const fetchEngagement = useCallback(async (options?: { silent?: boolean }) => {
    const silent = options?.silent === true;
    const shouldPreserveCurrentPortal = silent && Boolean(engagement);

    try {
      if (!shouldPreserveCurrentPortal) {
        setLoading(true);
      }
      setError(null);
      if (!shouldPreserveCurrentPortal) {
        setAccessStatus(null);
        setAccessContext(null);
      }

      const res = await fetch(apiPath(), { cache: "no-store" });
      if (!res.ok) {
        setAccessStatus(res.status);
        if (res.status === 404) {
          setError("Portal not found");
        } else if (res.status === 403) {
          setError("Access denied");
        } else if (res.status === 401) {
          setError("Sign in or use a valid access link");
        } else {
          setError("Failed to load portal");
        }

        if (res.status === 401 || res.status === 403) {
          const accessRes = await fetch(apiPath("access"), { cache: "no-store" });
          if (accessRes.ok) {
            const accessData = await accessRes.json();
            setAccessContext(accessData as PortalAccessContext);
          }
        }

        if (!shouldPreserveCurrentPortal) {
          setEngagement(null);
        }
        return false;
      }

      const data = await res.json();
      setEngagement(data.engagement as AcceleratorPortalPageEngagement);
      return true;
    } catch {
      if (!shouldPreserveCurrentPortal) {
        setError("Failed to load portal");
        setEngagement(null);
      }
      return false;
    } finally {
      if (!shouldPreserveCurrentPortal) {
        setLoading(false);
      }
    }
  }, [apiPath, engagement]);

  const refreshPortalSilently = useCallback(() => fetchEngagement({ silent: true }), [fetchEngagement]);

  useEffect(() => {
    if (initialEngagement) {
      return;
    }
    void fetchEngagement();
  }, [fetchEngagement, initialEngagement]);

  useEffect(() => {
    if (!saved) return;
    const timeout = window.setTimeout(() => {
      router.replace(canonicalPortalPath);
    }, 5000);
    return () => window.clearTimeout(timeout);
  }, [canonicalPortalPath, router, saved]);

  if (loading) {
    return (
      <SplashLoader
        className="min-h-screen"
        title="Founder Portal"
        words={[
          "Loading portfolio...",
          "Syncing founder profile...",
          "Almost ready...",
        ]}
      />
    );
  }

  if (error || !engagement) {
    if ((accessStatus === 401 || accessStatus === 403) && accessContext) {
      return <AcceleratorPortalAccessGate context={accessContext} accessDenied={accessStatus === 403} />;
    }

    return (
      <div className="min-h-screen bg-[#f1f0ec] px-6 py-10 text-zinc-900">
        <div className="mx-auto max-w-[1500px] rounded-[34px] border border-zinc-200 bg-[#fbfbf8] p-10 shadow-[0_18px_60px_rgba(0,0,0,0.08)]">
          <div className="text-lg font-semibold">{error || "Portal unavailable"}</div>
          <p className="mt-2 text-sm text-zinc-500">Please check the shared link or contact the program team.</p>
        </div>
      </div>
    );
  }

  const acceleratorCanvas = engagement.acceleratorCanvas;
  if (!acceleratorCanvas) {
    return (
      <div className="min-h-screen bg-[#f1f0ec] px-6 py-10 text-zinc-900">
        <div className="mx-auto max-w-[1480px] rounded-[34px] border border-zinc-200 bg-[#fbfbf8] p-10 shadow-[0_18px_60px_rgba(0,0,0,0.08)]">
          <div className="text-lg font-semibold">This portal is not published to the accelerator renderer.</div>
          <p className="mt-2 text-sm text-zinc-500">
            Open the founder portfolio from its canonical accelerator or immigration runtime.
          </p>
        </div>
      </div>
    );
  }

  const controllerContext = {
    dispatchUrl: "/api/controller/dispatch",
    packetId: engagement.id,
    portalId: engagement.id,
    portalSlug: slug,
    originPortalSlug,
    tenantSlug: engagement.tenantSlug ?? null,
    runtimeFamily: acceleratorCanvas.runtimeFamily,
    token,
    invite,
    assistantAllowed: engagement.assistantAllowed,
  } as const;
  const tenantPortalRegistration = resolveAcceleratorTenantPortalRegistration(
    acceleratorCanvas.template.productConfig ?? {
      runtimeFamily: acceleratorCanvas.runtimeFamily,
      brandName: acceleratorCanvas.tenantLabel ?? null,
    },
  );

  return (
    <>
      <PortalSaveBanner
        slug={slug}
        runtimeFamily={runtimeFamily}
        token={token}
        founderEmail={acceleratorCanvas.dataPack.founder.email}
        roomName={acceleratorCanvas.bannerRoomName}
        saved={saved}
        themePresetKey={acceleratorCanvas.template.productConfig?.themePresetKey ?? null}
      />
      {renderAcceleratorFounderPortalByTenantPortalRegistration(
        tenantPortalRegistration,
        {
          acceleratorCanvas,
          controllerContext,
          directoryHref: workspaceLinks.directoryHref,
          embeddedDirectoryWorkspace,
          initialPortalFocusView,
          latestChanges: engagement.latestChanges,
          onRefreshPortal: refreshPortalSilently,
          profileHref: workspaceLinks.profileHref,
          tenantSlug: engagement.tenantSlug ?? acceleratorCanvas.template.productConfig?.tenantSlug ?? null,
        },
      ) ?? (
        <StartupPortfolioCanvas
          template={acceleratorCanvas.template}
          dataPack={acceleratorCanvas.dataPack}
          presentation={acceleratorCanvas.presentation}
          portfolioState={acceleratorCanvas.portfolioState}
          controllerContext={controllerContext}
          latestChanges={engagement.latestChanges}
          onRefreshPortal={refreshPortalSilently}
        />
      )}
    </>
  );
}

export default function FounderPortalPageClient(props: {
  embeddedDirectoryWorkspace?: ReactNode | null;
  initialPortalFocusView?: "profile" | AcceleratorPortfolioWorkspaceRouteKey;
  initialEngagement?: AcceleratorPortalPageEngagement | null;
  slug: string;
  runtimeFamily: AcceleratorPortalRuntimeFamily;
}) {
  return (
    <Suspense fallback={null}>
      <AcceleratorPortalPageContent {...props} />
    </Suspense>
  );
}
