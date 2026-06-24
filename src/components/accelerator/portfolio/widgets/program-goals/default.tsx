"use client";

import type { ReactNode } from "react";
import { FileText } from "lucide-react";
import { useAcceleratorPortalSkin } from "@/components/accelerator/shell/accelerator-portal-skin";
import type { ProgramGoalsRenderEntry } from "@/lib/accelerator/portfolio";
import { WidgetChrome } from "../../WidgetChrome";
import { CompletenessFooter } from "../shared";

export function ProgramGoalsDefault({
  widget,
  actions,
}: {
  widget: ProgramGoalsRenderEntry;
  actions?: ReactNode;
}) {
  const { founderPortalSurfaceValues, theme } = useAcceleratorPortalSkin();

  return (
    <WidgetChrome
      eyebrow={widget.defaultState.eyebrow}
      title={widget.defaultState.title}
      surface="default"
      actions={actions}
      footer={<CompletenessFooter quality={widget.defaultState.quality} />}
    >
      {widget.defaultState.goals.length > 0 ? (
        <div className="grid gap-2.5">
          {widget.defaultState.goals.map((goal, index) => (
            <div
              key={`${goal.label}-${goal.target}`}
              className="grid min-w-0 gap-3 rounded-[16px] border p-3.5"
              style={{
                borderRadius: founderPortalSurfaceValues.radius.innerCard,
                borderColor: theme.border.subtle,
                background: theme.palette.surfaceSoft,
              }}
            >
              <div className="flex min-w-0 items-start gap-3">
                <div
                  className="grid h-9 w-9 shrink-0 place-items-center rounded-[12px] border"
                  style={{
                    borderColor: theme.border.subtle,
                    background: theme.palette.surface,
                    color: theme.palette.text,
                  }}
                  aria-hidden="true"
                >
                  <FileText size={16} />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex min-w-0 items-start justify-between gap-3">
                    <div
                      className="text-[11px] font-medium uppercase tracking-[0.14em]"
                      style={{ color: theme.palette.textSoft }}
                    >
                      Goal {String(index + 1).padStart(2, "0")}
                    </div>

                    <div
                      className="min-w-0 max-w-[50%] text-right text-[11px] font-medium uppercase tracking-[0.14em]"
                      style={{
                        color: goal.target.trim().length > 0 ? theme.palette.textMuted : theme.palette.textSoft,
                        display: "-webkit-box",
                        WebkitBoxOrient: "vertical",
                        WebkitLineClamp: 2,
                        overflow: "hidden",
                      }}
                    >
                      {goal.target.trim().length > 0 ? goal.target : "Target pending"}
                    </div>
                  </div>

                  <div
                    className="mt-2 text-[16px] font-semibold leading-[1.28] tracking-[-0.03em] text-[#111215]"
                    style={{
                      display: "-webkit-box",
                      WebkitBoxOrient: "vertical",
                      WebkitLineClamp: 3,
                      overflow: "hidden",
                    }}
                  >
                    {goal.label}
                  </div>
                </div>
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
          Program goals and milestone targets have not been added yet.
        </div>
      )}
    </WidgetChrome>
  );
}
