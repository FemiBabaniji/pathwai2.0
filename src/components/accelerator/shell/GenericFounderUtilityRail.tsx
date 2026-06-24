"use client";

import { useEffect, useMemo, useState } from "react";
import { buildTenantPortalApiPath } from "@/lib/accelerator/portal-routes";
import type { AcceleratorFounderGatedFieldRow } from "@/lib/accelerator/gated-fields";
import { isFounderGatedFieldsAuditEnabledForTenant } from "@/lib/accelerator/gated-fields-rollout";
import { useFounderPortalEditing } from "./FounderPortalEditingContext";
import { PortalLiveAssistantDrawer } from "@/components/portal-system/PortalLiveAssistantDrawer";

type FounderGatedFieldsResponse = {
  fields?: AcceleratorFounderGatedFieldRow[];
};

export function GenericFounderUtilityRail({
  aiHighlightColor = null,
  slug,
  tenantSlug = null,
  tenantLabel = null,
  token,
  invite,
  runtimeFamily = null,
  assistantAllowed = true,
  showClosedShortcuts = true,
  open,
  onOpenChange,
}: {
  aiHighlightColor?: string | null;
  slug?: string | null;
  tenantSlug?: string | null;
  tenantLabel?: string | null;
  token?: string | null;
  invite?: string | null;
  runtimeFamily?: "accelerator" | "immigration" | null;
  assistantAllowed?: boolean;
  showClosedShortcuts?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  const founderEditing = useFounderPortalEditing();
  const [gatedFields, setGatedFields] = useState<AcceleratorFounderGatedFieldRow[]>([]);
  const [gatedFieldsOpen, setGatedFieldsOpen] = useState(false);
  const gatedFieldsAuditEnabled = isFounderGatedFieldsAuditEnabledForTenant(tenantSlug);

  const controllerContext = useMemo(() => {
    if (!slug) {
      return null;
    }

    return {
      dispatchUrl: "/api/controller/dispatch",
      packetId: "portal-assistant",
      portalSlug: slug,
      token: token ?? null,
      invite: invite ?? null,
      runtimeFamily: runtimeFamily ?? "accelerator",
    };
  }, [invite, runtimeFamily, slug, token]);

  useEffect(() => {
    let active = true;

    if (!slug || !gatedFieldsAuditEnabled) {
      setGatedFields([]);
      return () => {
        active = false;
      };
    }
    const portalSlug = slug;

    async function loadGatedFields() {
      try {
        const response = await fetch(buildTenantPortalApiPath({
          slug: portalSlug,
          token: token ?? null,
          invite: invite ?? null,
          runtimeFamily: runtimeFamily ?? "accelerator",
          suffix: "my-gated-fields",
        }), {
          credentials: "same-origin",
        });

        if (!response.ok) {
          if (active) {
            setGatedFields([]);
          }
          return;
        }

        const payload = await response.json().catch(() => ({})) as FounderGatedFieldsResponse;
        if (active) {
          setGatedFields(Array.isArray(payload.fields) ? payload.fields : []);
        }
      } catch {
        if (active) {
          setGatedFields([]);
        }
      }
    }

    void loadGatedFields();

    return () => {
      active = false;
    };
  }, [gatedFieldsAuditEnabled, invite, runtimeFamily, slug, token]);

  if (!slug) {
    return null;
  }

  return (
    <>
      {gatedFieldsAuditEnabled && gatedFields.length > 0 ? (
        <>
          <div className="fixed bottom-[4.75rem] right-5 z-[70] lg:bottom-[5.5rem]">
            <div
              className="flex max-w-[320px] items-center gap-3 rounded-[18px] border bg-white/96 px-4 py-3 shadow-[0_18px_36px_rgba(10,19,49,0.12)] backdrop-blur"
              style={{
                borderColor: "rgba(0, 42, 92, 0.12)",
              }}
            >
              <div className="min-w-0 flex-1">
                <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6B7891]">
                  Founder audit
                </div>
                <div className="mt-1 text-[12px] leading-5 text-[#0A1331]">
                  {gatedFields.length} restricted field{gatedFields.length === 1 ? "" : "s"} need your review.
                </div>
              </div>
              <button
                type="button"
                onClick={() => setGatedFieldsOpen((current) => !current)}
                className="shrink-0 rounded-full border px-3 py-1.5 text-[12px] font-medium text-[#002A5C]"
                style={{
                  borderColor: "rgba(0, 42, 92, 0.16)",
                  background: "#F8FBFF",
                }}
              >
                {gatedFieldsOpen ? "Hide" : "Review"}
              </button>
            </div>
          </div>

          {gatedFieldsOpen ? (
            <div className="fixed inset-0 z-[71] bg-[rgba(12,11,10,0.2)]" onClick={() => setGatedFieldsOpen(false)}>
              <div
                className="absolute bottom-5 right-5 max-h-[70vh] w-[min(420px,calc(100vw-2.5rem))] overflow-hidden rounded-[22px] border bg-white shadow-[0_24px_60px_rgba(10,19,49,0.18)]"
                style={{
                  borderColor: "rgba(0, 42, 92, 0.12)",
                }}
                onClick={(event) => event.stopPropagation()}
              >
                <div className="border-b px-4 py-3" style={{ borderColor: "rgba(15, 23, 42, 0.08)" }}>
                  <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6B7891]">
                    Founder audit
                  </div>
                  <div className="mt-1 text-[14px] font-semibold text-[#0A1331]">
                    Restricted founder fields
                  </div>
                  <p className="mt-1 text-[12px] leading-5 text-[#526079]">
                    These values are currently hidden from the live portfolio. Review the reason below and follow up with the program team if anything looks wrong.
                  </p>
                </div>
                <div className="max-h-[52vh] overflow-y-auto px-4 py-3">
                  <div className="grid gap-3">
                    {gatedFields.map((field) => (
                      <div
                        key={field.provenanceId}
                        className="rounded-[16px] border px-3 py-3"
                        style={{ borderColor: "rgba(15, 23, 42, 0.08)", background: "#FBFCFE" }}
                      >
                        <div className="text-[12px] font-semibold text-[#0A1331]">
                          {field.canonicalPath}
                        </div>
                        <div className="mt-1 text-[12px] leading-5 text-[#526079]">
                          {field.reason ?? "No reason provided."}
                        </div>
                        {field.value ? (
                          <div className="mt-2 rounded-[12px] bg-white px-3 py-2 text-[12px] leading-5 text-[#0A1331]">
                            {field.value}
                          </div>
                        ) : null}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          ) : null}
        </>
      ) : null}

      {assistantAllowed ? (
        <PortalLiveAssistantDrawer
          founderName={founderEditing.profile?.founderName ?? "Founder"}
          startupName={founderEditing.profile?.startupName ?? "Founder portal"}
          assistantTenantLabel={tenantLabel}
          controllerContext={controllerContext}
          aiHighlightColor={aiHighlightColor}
          showClosedShortcut={showClosedShortcuts}
          open={open}
          onOpenChange={onOpenChange}
        />
      ) : null}
    </>
  );
}
