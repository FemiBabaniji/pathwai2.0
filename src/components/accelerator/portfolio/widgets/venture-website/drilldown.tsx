"use client";

import { useState, type ReactNode } from "react";
import { ArrowUpRight } from "lucide-react";
import type { VentureWebsiteRenderEntry } from "@/lib/accelerator/portfolio";
import type { PortalControllerContext } from "@/lib/controller/types";
import { useWidgetLibraryDemoEditing } from "@/components/accelerator/shell/WidgetLibraryDemoEditingContext";
import {
  WidgetEditorActions,
  WidgetEditorField,
  WidgetEditorInput,
  WidgetEditorToolbar,
} from "@/components/accelerator/shell/FounderWidgetEditorPrimitives";
import { usePortalControllerDispatch } from "@/components/accelerator/shell/usePortalControllerDispatch";
import { WidgetChrome } from "../../WidgetChrome";
import { DetailSections } from "../shared";

export function VentureWebsiteDrilldown({
  widget,
  actions,
  controllerContext,
}: {
  widget: VentureWebsiteRenderEntry;
  actions?: ReactNode;
  controllerContext?: PortalControllerContext | null;
}) {
  const { dispatchInteraction } = usePortalControllerDispatch(controllerContext);
  const demoEditing = useWidgetLibraryDemoEditing();
  const [isEditing, setIsEditing] = useState(false);
  const [href, setHref] = useState(widget.drilldownState.href ?? "");

  return (
    <WidgetChrome
      eyebrow={widget.drilldownState.eyebrow}
      title={widget.drilldownState.title}
      summary={widget.drilldownState.summary}
      surface="drilldown"
      actions={actions}
    >
      <div className="mb-4">
        <WidgetEditorToolbar
          title="Venture website"
          editing={isEditing}
          canEdit={demoEditing.enabled}
          onEdit={() => {
            setHref(widget.drilldownState.href ?? "");
            setIsEditing(true);
          }}
          onCancel={() => setIsEditing(false)}
        />
      </div>

      {isEditing && demoEditing.enabled ? (
        <div className="grid gap-4">
          <WidgetEditorField
            label="Website URL"
            hint="This stores the public venture website in the packet, so the website card and contact projections stay aligned."
          >
            <WidgetEditorInput
              value={href}
              onChange={(event) => setHref(event.target.value)}
              placeholder="https://example.com"
            />
          </WidgetEditorField>

          {demoEditing.statusMessage ? (
            <div className="text-sm text-[#5f5547]">
              {demoEditing.statusMessage}
            </div>
          ) : null}

          <WidgetEditorActions
            saving={demoEditing.savingWidgetId === "venture_website"}
            onSave={() => {
              void demoEditing.saveWebsite({ href }).then(() => {
                setIsEditing(false);
              });
            }}
          />
        </div>
      ) : (
        <DetailSections
          sections={widget.drilldownState.sections}
          editingNotes={widget.drilldownState.editingNotes}
          provenanceNotes={widget.drilldownState.provenanceNotes}
          gapSignals={widget.drilldownState.quality.gapSignals}
          aside={widget.drilldownState.href ? (
            <a
              href={widget.drilldownState.href}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-[14px] bg-[#171715] px-4 py-3 text-sm font-medium text-[#FFFDF9]"
              onClick={() => {
                void dispatchInteraction({
                  interaction: "venture_website_opened",
                  payload: { href: widget.drilldownState.href },
                });
              }}
            >
              Open website
              <ArrowUpRight size={15} />
            </a>
          ) : null}
        />
      )}
    </WidgetChrome>
  );
}
