"use client";

import type { ReactNode } from "react";
import { CalendarDays, Globe2, Link2, Mail, Phone } from "lucide-react";
import { useAcceleratorPortalSkin } from "@/components/accelerator/shell/accelerator-portal-skin";
import type { ContactRenderEntry } from "@/lib/accelerator/portfolio";
import type { PortalControllerContext } from "@/lib/controller/types";
import { usePortalControllerDispatch } from "@/components/accelerator/shell/usePortalControllerDispatch";
import { WidgetChrome } from "../../WidgetChrome";
import { CompletenessFooter } from "../shared";

function contactIcon(kind: ContactRenderEntry["defaultState"]["items"][number]["kind"]) {
  if (kind === "email") return <Mail size={26} />;
  if (kind === "phone") return <Phone size={26} />;
  if (kind === "schedule") return <CalendarDays size={26} />;
  if (kind === "website") return <Globe2 size={26} />;
  return <Link2 size={26} />;
}

export function ContactDefault({
  widget,
  actions,
  controllerContext,
}: {
  widget: ContactRenderEntry;
  actions?: ReactNode;
  controllerContext?: PortalControllerContext | null;
}) {
  const { dispatchInteraction } = usePortalControllerDispatch(controllerContext);
  const { founderPortalSurfaceValues, theme } = useAcceleratorPortalSkin();
  const items = widget.defaultState.items;
  const gridClass = items.length >= 4
    ? "md:grid-cols-2 xl:grid-cols-4"
    : items.length === 3
      ? "md:grid-cols-2 xl:grid-cols-3"
      : items.length === 2
        ? "md:grid-cols-2 xl:grid-cols-2"
        : "md:grid-cols-1 xl:grid-cols-1";

  return (
    <WidgetChrome
      eyebrow={widget.defaultState.eyebrow}
      title={widget.defaultState.title}
      summary={widget.defaultState.summary}
      surface="default"
      actions={actions}
      footer={<CompletenessFooter quality={widget.defaultState.quality} />}
    >
      {items.length > 0 ? (
        <div className={`grid grid-cols-1 divide-y divide-[#dbe2ee] md:divide-x md:divide-y-0 ${gridClass}`}>
          {items.map((item) => (
            <div key={`${item.kind}:${item.value}`} className="flex items-center gap-4 px-1 py-3">
              <div style={{ color: theme.palette.plum }}>{contactIcon(item.kind)}</div>

              <div className="min-w-0">
                <div className="text-xs font-black uppercase tracking-[0.2em]" style={{ color: theme.palette.textSoft }}>
                  {item.label}
                </div>

                {item.href ? (
                  <a
                    href={item.href}
                    target={item.href.startsWith("http") ? "_blank" : undefined}
                    rel={item.href.startsWith("http") ? "noreferrer" : undefined}
                    className="mt-1 block truncate text-sm font-medium transition"
                    style={{ color: theme.palette.textMuted }}
                    onClick={() => {
                      void dispatchInteraction({
                        interaction: item.kind === "schedule" ? "schedule_clicked" : "contact_link_clicked",
                        payload: {
                          label: item.label,
                          kind: item.kind,
                          href: item.href,
                        },
                      });
                    }}
                  >
                    {item.value}
                  </a>
                ) : (
                  <div className="mt-1 truncate text-sm font-medium" style={{ color: theme.palette.textMuted }}>
                    {item.value}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div
          className="rounded-[16px] border border-dashed p-4 text-sm leading-6"
          style={{
            borderRadius: founderPortalSurfaceValues.radius.innerCard,
            borderColor: theme.border.subtle,
            background: theme.palette.surfaceSoft,
            color: theme.palette.textMuted,
          }}
        >
          Contact details have not been published yet.
        </div>
      )}
    </WidgetChrome>
  );
}
