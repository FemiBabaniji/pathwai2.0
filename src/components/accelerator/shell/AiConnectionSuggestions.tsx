"use client";

import { useEffect, useMemo, useState } from "react";
import { Sparkles, Users } from "lucide-react";
import { PathwaiButton, PathwaiFrame, PathwaiKicker, PathwaiTag } from "@/components/pathwai";
import type { AcceleratorNetworkDirectoryMatch } from "@/lib/accelerator/network-directory/types";
import { pathwaiTypographyTokens as T } from "@/lib/design-system/typography/tokens";
import { useAcceleratorPortalSkin } from "./accelerator-portal-skin";
import { useFounderPortalEditing } from "./FounderPortalEditingContext";

type SuggestionsResponse = {
  matches?: AcceleratorNetworkDirectoryMatch[];
  mode?: "rules" | "ai";
  provider?: string | null;
  model?: string | null;
};

function buildSuggestionBadge(match: AcceleratorNetworkDirectoryMatch, index: number) {
  const confidence = typeof match.confidence === "number" ? match.confidence : null;
  const reasonsCount = match.reasons.length;

  if (index === 0 && ((confidence !== null && confidence >= 0.82) || reasonsCount >= 3)) {
    return "Best next intro";
  }

  if ((confidence !== null && confidence >= 0.72) || reasonsCount >= 2) {
    return "Suggested intro";
  }

  return "Worth exploring";
}

function WhyThisMatchList({
  reasons,
  theme,
}: {
  reasons: readonly string[];
  theme: ReturnType<typeof useAcceleratorPortalSkin>["theme"];
}) {
  if (reasons.length === 0) return null;

  return (
    <div style={{ display: "grid", gap: 8 }}>
      <div style={{ color: theme.palette.textSoft, ...T.monoLabel }}>
        Why this match
      </div>
      <div style={{ display: "grid", gap: 8 }}>
        {reasons.slice(0, 3).map((reason, index) => (
          <PathwaiFrame
            key={`${index}:${reason}`}
            tone="muted"
            theme={theme}
            style={{
              padding: "10px 12px",
              display: "grid",
              gridTemplateColumns: "20px minmax(0,1fr)",
              gap: 10,
              alignItems: "start",
            }}
          >
            <div
              style={{
                width: 20,
                height: 20,
                display: "grid",
                placeItems: "center",
                borderRadius: 999,
                background: theme.palette.lavenderSoft,
                color: theme.palette.plum,
                fontSize: 10,
                fontWeight: 700,
              }}
            >
              {index + 1}
            </div>
            <div style={{ color: theme.palette.textMuted, ...T.cardBody, lineHeight: 1.56 }}>
              {reason}
            </div>
          </PathwaiFrame>
        ))}
      </div>
    </div>
  );
}

function buildDirectoryMatchHref(baseHref: string, match: AcceleratorNetworkDirectoryMatch) {
  const separator = baseHref.includes("?") ? "&" : "?";
  return `${baseHref}${separator}q=${encodeURIComponent(match.profile.startupName)}`;
}

export function AiConnectionSuggestions({
  sourcePortalSlug,
  directoryHref,
  tenantSlug,
  tenantLabel,
  accessToken,
  inviteToken,
  variant = "default",
}: {
  sourcePortalSlug: string | null;
  directoryHref: string;
  tenantSlug?: string | null;
  tenantLabel?: string | null;
  accessToken?: string | null;
  inviteToken?: string | null;
  variant?: "default" | "compact";
}) {
  const founderEditing = useFounderPortalEditing();
  const introRecommendationsEnabled = founderEditing.isFeatureEnabled("founder_intro_recommendations");
  const [matches, setMatches] = useState<AcceleratorNetworkDirectoryMatch[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState<"rules" | "ai" | null>(null);
  const [memberLocked, setMemberLocked] = useState(false);
  const { theme } = useAcceleratorPortalSkin();

  useEffect(() => {
    if (!sourcePortalSlug || !introRecommendationsEnabled) return;

    let cancelled = false;

    async function loadSuggestions() {
      try {
        setLoading(true);
        setMemberLocked(false);
        const response = await fetch("/api/accelerator/network-directory/infer", {
          method: "POST",
          headers: {
            "content-type": "application/json",
          },
          body: JSON.stringify({
            tenantSlug: tenantSlug ?? null,
            fromSlug: sourcePortalSlug,
            accessPortalSlug: sourcePortalSlug,
            token: accessToken ?? null,
            invite: inviteToken ?? null,
            limit: 3,
          }),
        });

        if (!response.ok) {
          if (response.status === 401 || response.status === 403) {
            if (!cancelled) {
              setMatches([]);
              setMode(null);
              setMemberLocked(true);
            }
            return;
          }
          throw new Error("Failed to load AI connection suggestions.");
        }

        const payload = await response.json() as SuggestionsResponse;
        if (!cancelled) {
          setMatches(Array.isArray(payload.matches) ? payload.matches.slice(0, 3) : []);
          setMode(payload.mode === "ai" ? "ai" : "rules");
        }
      } catch (error) {
        console.error("[bfn-portfolio] failed to load AI connection suggestions", error);
        if (!cancelled) {
          setMatches([]);
          setMode(null);
          setMemberLocked(false);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadSuggestions();

    return () => {
      cancelled = true;
    };
  }, [accessToken, introRecommendationsEnabled, inviteToken, sourcePortalSlug, tenantSlug]);

  const visibleMatches = useMemo(() => (matches ?? []).filter((match) => match.profile.slug !== sourcePortalSlug), [matches, sourcePortalSlug]);

  if (!sourcePortalSlug) return null;

  const statusLabel = memberLocked
    ? "Member access required"
    : loading
      ? "AI ranking..."
      : mode === "ai"
        ? "AI inferred"
        : "Controller rules";

  const emptyCopy = !introRecommendationsEnabled
    ? "Founder introduction recommendations are not enabled for this tenant yet."
    : memberLocked
      ? "These networking suggestions are available to signed-in members or founders who opened the page from a valid portal access link."
      : loading
        ? "Building connection suggestions from the tenant controller."
        : "No AI-ranked suggestions are available yet. The full directory is still available for manual search.";

  if (variant === "compact") {
    return (
      <PathwaiFrame
        tone="surface"
        theme={theme}
        style={{
          padding: "18px 18px",
          display: "grid",
          gap: 16,
          background: "rgba(252, 249, 243, 0.96)",
          border: "1px solid rgba(107, 77, 58, 0.12)",
          boxShadow: "0 18px 36px rgba(0, 0, 0, 0.12)",
        }}
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div style={{ display: "grid", gap: 6 }}>
            <div style={{ color: theme.palette.textSoft, ...T.monoLabel }}>
              Warm intros
            </div>
            <div style={{ color: theme.palette.text, ...T.cardTitle, fontSize: 18 }}>
              Suggested connections
            </div>
            <div style={{ color: theme.palette.textMuted, ...T.cardBody, lineHeight: 1.6, maxWidth: 640 }}>
              Suggested from shared founder, support, and reciprocal-fit context across {tenantLabel ?? "this accelerator network"}.
            </div>
          </div>
          <PathwaiTag tone="neutral" theme={theme}>
            {statusLabel}
          </PathwaiTag>
        </div>

        {introRecommendationsEnabled && !memberLocked && visibleMatches.length > 0 ? (
          <div className="grid gap-3">
            {visibleMatches.map((match, index) => (
              <div
                key={match.profile.id}
                className="grid gap-3 rounded-[16px] border px-4 py-4 xl:grid-cols-[44px_minmax(0,1fr)_auto] xl:items-center"
                style={{
                  borderColor: "rgba(107, 77, 58, 0.1)",
                  background: "rgba(255,255,255,0.62)",
                }}
              >
                <div
                  className="grid h-11 w-11 place-items-center rounded-full text-[12px] font-semibold"
                  style={{
                    background: theme.palette.lavenderSoft,
                    color: theme.palette.plum,
                  }}
                >
                  {match.profile.founderName
                    .split(/\s+/)
                    .filter(Boolean)
                    .slice(0, 2)
                    .map((part) => part[0]?.toUpperCase() ?? "")
                    .join("")}
                </div>

                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <div style={{ color: theme.palette.text, ...T.cardBody, fontWeight: 600 }}>
                      {match.profile.founderName}
                    </div>
                    <PathwaiTag tone="accent" theme={theme}>
                      {buildSuggestionBadge(match, index)}
                    </PathwaiTag>
                  </div>
                  <div style={{ marginTop: 2, color: theme.palette.textMuted, ...T.cardBody }}>
                    {match.profile.startupName}
                  </div>
                  <div className="mt-3">
                    <WhyThisMatchList reasons={match.reasons} theme={theme} />
                  </div>
                </div>

                <div className="xl:justify-self-end">
                  <PathwaiButton
                    href={buildDirectoryMatchHref(directoryHref, match)}
                    colorway="surface"
                    size="compact"
                    theme={theme}
                    leading={<Users size={15} />}
                  >
                    Open match
                  </PathwaiButton>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <PathwaiFrame tone="soft" theme={theme} style={{ padding: "16px 18px" }}>
            <div style={{ color: theme.palette.textMuted, ...T.cardBody, lineHeight: 1.62 }}>
              {emptyCopy}
            </div>
          </PathwaiFrame>
        )}
      </PathwaiFrame>
    );
  }

  return (
    <PathwaiFrame tone="soft" theme={theme} style={{ padding: "18px 20px", display: "grid", gap: 18 }}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <PathwaiKicker
          label="AI connection suggestions"
          theme={theme}
          detail={`Suggested from shared tenant-controller founder, support, and reciprocal-fit context across ${tenantLabel ?? "this accelerator tenant"}.`}
          labelStyle={{ display: "inline-flex", alignItems: "center", gap: 8 }}
          detailStyle={{ maxWidth: 760, color: theme.palette.textMuted, ...T.cardBody, lineHeight: 1.62 }}
          style={{ flex: "1 1 420px" }}
        />
        <div style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
          <Sparkles size={14} color={theme.palette.textSoft} />
          <PathwaiTag tone="neutral" theme={theme}>
            {statusLabel}
          </PathwaiTag>
        </div>
      </div>

      <div style={{ color: theme.palette.text, ...T.cardTitle, fontSize: 22 }}>
        Suggested founders to meet next
      </div>

      {introRecommendationsEnabled && !memberLocked && visibleMatches.length > 0 ? (
        <div className="grid gap-3 lg:grid-cols-3">
          {visibleMatches.map((match, index) => (
            <PathwaiFrame key={match.profile.id} tone="surface" theme={theme} style={{ padding: "16px 16px", display: "grid", gap: 12 }}>
              <div className="flex items-start justify-between gap-3">
                <div style={{ display: "grid", gap: 4 }}>
                  <div style={{ color: theme.palette.text, ...T.cardTitle, fontSize: 18 }}>
                    {match.profile.founderName}
                  </div>
                  <div style={{ color: theme.palette.textMuted, ...T.cardBody }}>
                    {match.profile.startupName}
                  </div>
                </div>
                <PathwaiTag tone="accent" theme={theme}>{buildSuggestionBadge(match, index)}</PathwaiTag>
              </div>

              <div style={{ color: theme.palette.textMuted, ...T.cardBody, lineHeight: 1.62 }}>
                {match.relationshipSummary ?? "The directory has a live connection path for this founder."}
              </div>

              <WhyThisMatchList reasons={match.reasons} theme={theme} />

              <PathwaiButton
                href={buildDirectoryMatchHref(directoryHref, match)}
                colorway="surface"
                size="compact"
                theme={theme}
                justify="space-between"
                leading={<Users size={15} />}
              >
                Open in directory
              </PathwaiButton>
            </PathwaiFrame>
          ))}
        </div>
      ) : (
        <PathwaiFrame tone="surface" theme={theme} style={{ padding: "18px 20px" }}>
          <div style={{ color: theme.palette.textMuted, ...T.cardBody, lineHeight: 1.62 }}>
            {emptyCopy}
          </div>
        </PathwaiFrame>
      )}
    </PathwaiFrame>
  );
}
