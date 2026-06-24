"use client";

import { Instagram, Linkedin, Link2, Share2, Twitter } from "lucide-react";
import type { ChangeEvent, RefObject } from "react";
import type { FounderIdentityRenderEntry } from "@/lib/accelerator/portfolio";
import {
  WidgetEditorActions,
  WidgetEditorField,
  WidgetEditorInput,
  WidgetEditorTextarea,
} from "@/components/accelerator/shell/FounderWidgetEditorPrimitives";
import { DetailSections } from "../shared";

export type FounderIdentityDrilldownForm = {
  founderName: string;
  founderRole: string;
  founderImageUrl: string;
  founderLocation: string;
  pitchSummary: string;
  founderLink: string;
  startupLinkedin: string;
  startupInstagram: string;
  startupTwitter: string;
};

type UpdateForm = (updates: Partial<FounderIdentityDrilldownForm>) => void;

function renderSocialIcon(kind: FounderIdentityRenderEntry["drilldownState"]["socials"][number]["kind"]) {
  if (kind === "linkedin") return <Linkedin size={16} />;
  if (kind === "instagram") return <Instagram size={16} />;
  if (kind === "twitter") return <Twitter size={16} />;
  if (kind === "link") return <Share2 size={16} />;
  return <Link2 size={16} />;
}

function FounderIdentityImageField(args: {
  form: FounderIdentityDrilldownForm;
  founderNameFallback: string;
  imageInputRef: RefObject<HTMLInputElement | null>;
  initials: string;
  onAvatarFileChange: (event: ChangeEvent<HTMLInputElement>) => void;
  onRemoveImage: () => void;
}) {
  const { form, founderNameFallback, imageInputRef, initials, onAvatarFileChange, onRemoveImage } = args;

  return (
    <>
      <input ref={imageInputRef} type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="hidden" onChange={onAvatarFileChange} />
      <WidgetEditorField label="Founder photo" hint="Upload a square-friendly headshot. This becomes the canonical identity image across the portal and directory.">
        <div className="flex flex-wrap items-center gap-4">
          <div className="h-20 w-20 overflow-hidden rounded-[20px] bg-[#173f8a] text-white">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {form.founderImageUrl ? <img src={form.founderImageUrl} alt={form.founderName || founderNameFallback} className="h-full w-full object-cover" /> : <div className="grid h-full w-full place-items-center text-[28px] font-bold">{initials}</div>}
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="rounded-full border border-[#d6c8b7] px-3 py-2 text-sm font-semibold text-[#2b241d] transition hover:border-[#6b4d3a]" onClick={() => imageInputRef.current?.click()}>
              Upload image
            </button>
            {form.founderImageUrl ? <button type="button" className="rounded-full border border-[#d6c8b7] px-3 py-2 text-sm font-semibold text-[#6b4d3a] transition hover:border-[#6b4d3a]" onClick={onRemoveImage}>Remove image</button> : null}
          </div>
        </div>
      </WidgetEditorField>
    </>
  );
}

function FounderIdentityFormFields({ form, onUpdate }: { form: FounderIdentityDrilldownForm; onUpdate: UpdateForm }) {
  return (
    <>
      <WidgetEditorField label="Founder name">
        <WidgetEditorInput value={form.founderName} onChange={(event) => onUpdate({ founderName: event.target.value })} />
      </WidgetEditorField>
      <WidgetEditorField label="Founder role">
        <WidgetEditorInput value={form.founderRole} onChange={(event) => onUpdate({ founderRole: event.target.value })} />
      </WidgetEditorField>
      <WidgetEditorField label="Location">
        <WidgetEditorInput value={form.founderLocation} onChange={(event) => onUpdate({ founderLocation: event.target.value })} />
      </WidgetEditorField>
      <WidgetEditorField label="Founder summary">
        <WidgetEditorTextarea value={form.pitchSummary} onChange={(event) => onUpdate({ pitchSummary: event.target.value })} />
      </WidgetEditorField>
      <div className="grid gap-4 md:grid-cols-2">
        <WidgetEditorField label="Primary link">
          <WidgetEditorInput value={form.founderLink} onChange={(event) => onUpdate({ founderLink: event.target.value })} />
        </WidgetEditorField>
        <WidgetEditorField label="LinkedIn">
          <WidgetEditorInput value={form.startupLinkedin} onChange={(event) => onUpdate({ startupLinkedin: event.target.value })} />
        </WidgetEditorField>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <WidgetEditorField label="Instagram">
          <WidgetEditorInput value={form.startupInstagram} onChange={(event) => onUpdate({ startupInstagram: event.target.value })} />
        </WidgetEditorField>
        <WidgetEditorField label="Twitter or X">
          <WidgetEditorInput value={form.startupTwitter} onChange={(event) => onUpdate({ startupTwitter: event.target.value })} />
        </WidgetEditorField>
      </div>
    </>
  );
}

export function FounderIdentityDrilldownEditor(args: {
  form: FounderIdentityDrilldownForm;
  founderNameFallback: string;
  imageInputRef: RefObject<HTMLInputElement | null>;
  initials: string;
  isSaving: boolean;
  onAvatarFileChange: (event: ChangeEvent<HTMLInputElement>) => void;
  onRemoveImage: () => void;
  onSave: () => void;
  onUpdate: UpdateForm;
}) {
  const { form, founderNameFallback, imageInputRef, initials, isSaving, onAvatarFileChange, onRemoveImage, onSave, onUpdate } = args;

  return (
    <div className="grid gap-4">
      <FounderIdentityImageField form={form} founderNameFallback={founderNameFallback} imageInputRef={imageInputRef} initials={initials} onAvatarFileChange={onAvatarFileChange} onRemoveImage={onRemoveImage} />
      <FounderIdentityFormFields form={form} onUpdate={onUpdate} />
      <WidgetEditorActions saving={isSaving} onSave={onSave} />
    </div>
  );
}

export function FounderIdentityDrilldownAside({ onSocialOpen, widget }: { onSocialOpen: (social: FounderIdentityRenderEntry["drilldownState"]["socials"][number]) => void; widget: FounderIdentityRenderEntry }) {
  return (
    <div className="rounded-[18px] bg-white/86 p-4">
      <div className="flex items-center gap-4">
        <div className="h-16 w-16 overflow-hidden rounded-[18px] bg-[#173f8a] text-white">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {widget.drilldownState.imageUrl ? <img src={widget.drilldownState.imageUrl} alt={widget.defaultState.founderName} className="h-full w-full object-cover" /> : <div className="grid h-full w-full place-items-center text-[22px] font-bold">{widget.drilldownState.initials}</div>}
        </div>

        <div>
          <div className="text-[15px] font-semibold text-[#171b22]">{widget.defaultState.founderName}</div>
          <div className="text-[13px] text-[#5a616b]">{widget.defaultState.founderTitle}</div>
        </div>
      </div>

      {widget.drilldownState.socials.length > 0 ? (
        <div className="mt-4 flex flex-wrap gap-3">
          {widget.drilldownState.socials.map((social) => (
            <a key={`${social.kind}:${social.href}`} href={social.href} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-full bg-[#f5f7fb] px-3 py-2 text-[12px] font-semibold text-[#171b22]" onClick={() => onSocialOpen(social)}>
              {renderSocialIcon(social.kind)}
              {social.label}
            </a>
          ))}
        </div>
      ) : null}
    </div>
  );
}

export function FounderIdentityDrilldownReadOnly({ onSocialOpen, widget }: { onSocialOpen: (social: FounderIdentityRenderEntry["drilldownState"]["socials"][number]) => void; widget: FounderIdentityRenderEntry }) {
  return (
    <DetailSections
      sections={widget.drilldownState.sections}
      editingNotes={widget.drilldownState.editingNotes}
      provenanceNotes={widget.drilldownState.provenanceNotes}
      gapSignals={widget.drilldownState.quality.gapSignals}
      aside={<FounderIdentityDrilldownAside widget={widget} onSocialOpen={onSocialOpen} />}
    />
  );
}
