"use client";

import type { ReactNode } from "react";
import { Instagram, Linkedin, Link2, Share2, Twitter } from "lucide-react";
import type { FounderIdentityRenderEntry } from "@/lib/accelerator/portfolio";
import type { PortalControllerContext } from "@/lib/controller/types";
import { usePortalControllerDispatch } from "@/components/accelerator/shell/usePortalControllerDispatch";
import { WidgetChrome } from "../../WidgetChrome";
import { DetailRows } from "../shared";

function renderSocialIcon(kind: FounderIdentityRenderEntry["dropdownState"]["socials"][number]["kind"]) {
  if (kind === "linkedin") return <Linkedin size={16} />;
  if (kind === "instagram") return <Instagram size={16} />;
  if (kind === "twitter") return <Twitter size={16} />;
  if (kind === "link") return <Share2 size={16} />;
  return <Link2 size={16} />;
}

export function FounderIdentityDropdown({
  widget,
  actions,
  controllerContext,
}: {
  widget: FounderIdentityRenderEntry;
  actions?: ReactNode;
  controllerContext?: PortalControllerContext | null;
}) {
  const { dispatchInteraction } = usePortalControllerDispatch(controllerContext);

  return (
    <WidgetChrome
      eyebrow={widget.dropdownState.eyebrow}
      title={widget.dropdownState.title}
      summary={widget.dropdownState.prompt}
      surface="dropdown"
      actions={actions}
    >
      <div className="grid gap-3">
        <DetailRows rows={widget.dropdownState.detailRows} />

        {widget.dropdownState.socials.length > 0 ? (
          <div className="rounded-[18px] bg-white/84 p-4">
            <div className="text-[11px] font-black uppercase tracking-[0.12em] text-[#5f6772]">
              Public profiles
            </div>
            <div className="mt-3 flex flex-wrap gap-3">
              {widget.dropdownState.socials.map((social) => (
                <a
                  key={`${social.kind}:${social.href}`}
                  href={social.href}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-full bg-[#f5f7fb] px-3 py-2 text-[12px] font-semibold text-[#171b22]"
                  onClick={() => {
                    void dispatchInteraction({
                      interaction: "social_opened",
                      payload: {
                        kind: social.kind,
                        label: social.label,
                        href: social.href,
                      },
                    });
                  }}
                >
                  {renderSocialIcon(social.kind)}
                  {social.label}
                </a>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </WidgetChrome>
  );
}
