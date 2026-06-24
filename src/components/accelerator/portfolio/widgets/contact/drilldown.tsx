"use client";

import { useEffect, useState, type ReactNode } from "react";
import { CalendarDays, Globe2, Link2, Mail, Phone } from "lucide-react";
import type { ContactRenderEntry } from "@/lib/accelerator/portfolio";
import type { PortalControllerContext } from "@/lib/controller/types";
import { useFounderPortalEditing } from "@/components/accelerator/shell/FounderPortalEditingContext";
import {
  WidgetEditorActions,
  WidgetEditorField,
  WidgetEditorInput,
  WidgetEditorToolbar,
} from "@/components/accelerator/shell/FounderWidgetEditorPrimitives";
import { usePortalControllerDispatch } from "@/components/accelerator/shell/usePortalControllerDispatch";
import { WidgetChrome } from "../../WidgetChrome";
import { DetailSections } from "../shared";

function contactIcon(kind: ContactRenderEntry["drilldownState"]["items"][number]["kind"]) {
  if (kind === "email") return <Mail size={22} />;
  if (kind === "phone") return <Phone size={22} />;
  if (kind === "schedule") return <CalendarDays size={22} />;
  if (kind === "website") return <Globe2 size={22} />;
  return <Link2 size={22} />;
}

export function ContactDrilldown({
  widget,
  actions,
  controllerContext,
}: {
  widget: ContactRenderEntry;
  actions?: ReactNode;
  controllerContext?: PortalControllerContext | null;
}) {
  const founderEditing = useFounderPortalEditing();
  const { dispatchInteraction } = usePortalControllerDispatch(controllerContext);
  const isEditing = founderEditing.isEditingWidget("contact");
  const [form, setForm] = useState({
    founderEmail: "",
    founderPhone: "",
    startupWebsite: "",
    scheduleUrl: "",
  });

  useEffect(() => {
    if (!isEditing || !founderEditing.profile) return;
    /* eslint-disable react-hooks/set-state-in-effect -- entering edit mode should load the latest profile values into the local form */
    setForm({
      founderEmail: founderEditing.profile.founderEmail,
      founderPhone: founderEditing.profile.founderPhone,
      startupWebsite: founderEditing.profile.startupWebsite,
      scheduleUrl: founderEditing.profile.scheduleUrl,
    });
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [founderEditing.profile, isEditing]);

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
          title="Contact details"
          editing={isEditing}
          canEdit={founderEditing.canEdit}
          onEdit={() => founderEditing.openWidgetEditor("contact")}
          onCancel={founderEditing.closeWidgetEditor}
        />
      </div>

      {isEditing && founderEditing.profile ? (
        <div className="grid gap-4">
          <div className="grid gap-4 md:grid-cols-2">
            <WidgetEditorField label="Email">
              <WidgetEditorInput
                value={form.founderEmail}
                onChange={(event) => setForm((current) => ({ ...current, founderEmail: event.target.value }))}
              />
            </WidgetEditorField>

            <WidgetEditorField label="Phone">
              <WidgetEditorInput
                value={form.founderPhone}
                onChange={(event) => setForm((current) => ({ ...current, founderPhone: event.target.value }))}
              />
            </WidgetEditorField>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <WidgetEditorField label="Website">
              <WidgetEditorInput
                value={form.startupWebsite}
                onChange={(event) => setForm((current) => ({ ...current, startupWebsite: event.target.value }))}
              />
            </WidgetEditorField>

            <WidgetEditorField label="Schedule URL">
              <WidgetEditorInput
                value={form.scheduleUrl}
                onChange={(event) => setForm((current) => ({ ...current, scheduleUrl: event.target.value }))}
              />
            </WidgetEditorField>
          </div>

          <WidgetEditorActions
            saving={founderEditing.savingWidgetId === "contact"}
            onSave={() => {
              void founderEditing.saveWidget({
                widgetId: "contact",
                updates: form,
                successMessage: "Contact details updated.",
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
          aside={widget.drilldownState.items.length > 0 ? (
            <div className="rounded-[18px] bg-white/86 p-4">
              <div className="text-[11px] font-black uppercase tracking-[0.12em] text-[#5f6772]">
                Live contact actions
              </div>
              <div className="mt-3 grid gap-2">
                {widget.drilldownState.items.map((item) => (
                  <a
                    key={`${item.kind}:${item.value}`}
                    href={item.href ?? "#"}
                    target={item.href?.startsWith("http") ? "_blank" : undefined}
                    rel={item.href?.startsWith("http") ? "noreferrer" : undefined}
                    className="inline-flex items-center gap-3 rounded-[14px] bg-[#f5f7fb] px-3 py-2 text-[13px] font-semibold text-[#171b22]"
                    onClick={(event) => {
                      if (!item.href) {
                        event.preventDefault();
                        return;
                      }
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
                    {contactIcon(item.kind)}
                    {item.label}
                  </a>
                ))}
              </div>
            </div>
          ) : null}
        />
      )}
    </WidgetChrome>
  );
}
