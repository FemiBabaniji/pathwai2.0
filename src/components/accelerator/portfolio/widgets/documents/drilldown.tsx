"use client";

import { useRef, useState, type ReactNode } from "react";
import type { DocumentsRenderEntry } from "@/lib/accelerator/portfolio/render-model";
import type { PortalControllerContext } from "@/lib/controller/types";
import { buildEditableDocumentInputs } from "@/lib/accelerator/documents/document-ingestion-service";
import {
  useWidgetLibraryDemoEditing,
  type WidgetLibraryDemoDocumentInput,
} from "@/components/accelerator/shell/WidgetLibraryDemoEditingContext";
import {
  WidgetEditorActions,
  WidgetEditorField,
  WidgetEditorInput,
  WidgetEditorSelect,
  WidgetEditorTextarea,
  WidgetEditorToolbar,
} from "@/components/accelerator/shell/FounderWidgetEditorPrimitives";
import { WidgetChrome } from "../../WidgetChrome";
import {
  DocumentsExplorerView,
} from "./shared";

function NotesBlock({
  title,
  values,
}: {
  title: string;
  values: readonly string[];
}) {
  if (values.length === 0) {
    return null;
  }

  return (
    <div className="rounded-[14px] border border-[rgba(27,27,24,0.08)] bg-[#FFFFFF] px-4 py-4">
      <div className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#87857C]">
        {title}
      </div>
      <div className="mt-3 grid gap-2 text-[13px] leading-[1.55] text-[#46443E]">
        {values.map((value) => (
          <div key={value}>{value}</div>
        ))}
      </div>
    </div>
  );
}

export function DocumentsDrilldown({
  widget,
  actions,
  controllerContext,
}: {
  widget: DocumentsRenderEntry;
  actions?: ReactNode;
  controllerContext?: PortalControllerContext | null;
}) {
  const demoEditing = useWidgetLibraryDemoEditing();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [items, setItems] = useState<WidgetLibraryDemoDocumentInput[]>(() => buildEditableDocumentInputs(widget.drilldownState.items));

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
          title="Documents"
          editing={isEditing}
          canEdit={demoEditing.enabled}
          onEdit={() => {
            setItems(buildEditableDocumentInputs(widget.drilldownState.items));
            setIsEditing(true);
          }}
          onCancel={() => setIsEditing(false)}
        />
      </div>

      {isEditing && demoEditing.enabled ? (
        <div className="grid gap-4">
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.doc,.docx,.ppt,.pptx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.ms-powerpoint,application/vnd.openxmlformats-officedocument.presentationml.presentation"
            className="hidden"
            multiple
            onChange={(event) => {
              const files = Array.from(event.target.files ?? []);
              if (files.length === 0) return;
              void Promise.all(files.map((file) => demoEditing.uploadAsset(file))).then((uploads) => {
                setItems((current) => [
                  ...current,
                  ...uploads.map((upload, index) => ({
                    id: `${upload.fileName}-${Date.now()}-${index}`,
                    label: upload.fileName.replace(/\.[^.]+$/, ""),
                    description: "",
                    href: upload.url,
                    kind: (current.length === 0 && index === 0 ? "deck" : "document") as "deck" | "document",
                  })),
                ]);
              });
              event.target.value = "";
            }}
          />

          {items.map((item, index) => (
            <div key={item.id} className="grid gap-4 rounded-[16px] bg-[#F8F5EF] p-4">
              <div className="flex items-center justify-between gap-3">
                <div className="text-xs font-black uppercase tracking-[0.18em] text-[#6b4d3a]">
                  Document {index + 1}
                </div>
                <button
                  type="button"
                  className="rounded-full border border-[#d6c8b7] px-3 py-1.5 text-xs font-semibold text-[#6b4d3a]"
                  onClick={() => {
                    setItems((current) => current.filter((entry) => entry.id !== item.id));
                  }}
                >
                  Remove
                </button>
              </div>

              <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_180px]">
                <WidgetEditorField label="Label">
                  <WidgetEditorInput
                    value={item.label}
                    onChange={(event) => {
                      const value = event.target.value;
                      setItems((current) => current.map((entry) => entry.id === item.id ? { ...entry, label: value } : entry));
                    }}
                  />
                </WidgetEditorField>

                <WidgetEditorField label="Kind">
                  <WidgetEditorSelect
                    value={item.kind}
                    onChange={(event) => {
                      const value = event.target.value === "deck"
                        ? "deck"
                        : event.target.value === "link"
                          ? "link"
                          : "document";
                      setItems((current) => current.map((entry) => entry.id === item.id ? { ...entry, kind: value } : entry));
                    }}
                  >
                    <option value="document">Document</option>
                    <option value="deck">Pitch deck</option>
                    <option value="link">Link</option>
                  </WidgetEditorSelect>
                </WidgetEditorField>
              </div>

              <WidgetEditorField label="File URL">
                <WidgetEditorInput
                  value={item.href}
                  onChange={(event) => {
                    const value = event.target.value;
                    setItems((current) => current.map((entry) => entry.id === item.id ? { ...entry, href: value } : entry));
                  }}
                />
              </WidgetEditorField>

              <WidgetEditorField label="Description">
                <WidgetEditorTextarea
                  value={item.description}
                  onChange={(event) => {
                    const value = event.target.value;
                    setItems((current) => current.map((entry) => entry.id === item.id ? { ...entry, description: value } : entry));
                  }}
                  className="min-h-[88px]"
                />
              </WidgetEditorField>
            </div>
          ))}

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              className="rounded-[12px] border border-dashed border-[#d6c8b7] px-4 py-2.5 text-sm font-semibold text-[#6b4d3a]"
              onClick={() => {
                setItems((current) => [
                  ...current,
                  {
                    id: `document-${Date.now()}`,
                    label: "",
                    description: "",
                    href: "",
                    kind: current.length === 0 ? "deck" : "document",
                  },
                ]);
              }}
            >
              Add document row
            </button>
            <button
              type="button"
              className="rounded-[12px] border border-[#d6c8b7] px-4 py-2.5 text-sm font-semibold text-[#171715]"
              onClick={() => fileInputRef.current?.click()}
            >
              Upload file
            </button>
          </div>

          {demoEditing.statusMessage ? (
            <div className="text-sm text-[#5f5547]">
              {demoEditing.statusMessage}
            </div>
          ) : null}

          <WidgetEditorActions
            saving={demoEditing.savingWidgetId === "documents"}
            onSave={() => {
              void demoEditing.saveDocuments({ items }).then(() => {
                setIsEditing(false);
              });
            }}
          />
        </div>
      ) : (
        <div className="grid gap-5">
          <DocumentsExplorerView
            items={widget.drilldownState.items}
            explorer={widget.drilldownState.explorer}
            controllerContext={controllerContext}
            layout="drilldown"
            enableUploads={false}
          />

          {widget.drilldownState.quality.gapSignals.length > 0 ? (
            <NotesBlock
              title="Quality signals"
              values={widget.drilldownState.quality.gapSignals.map((signal) => signal.reason)}
            />
          ) : null}

          <NotesBlock title="Editing notes" values={widget.drilldownState.editingNotes} />
          <NotesBlock title="Provenance" values={widget.drilldownState.provenanceNotes} />
        </div>
      )}
    </WidgetChrome>
  );
}
