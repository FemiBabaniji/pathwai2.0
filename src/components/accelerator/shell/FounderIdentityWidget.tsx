"use client";

import { useRef, type ChangeEvent } from "react";
import {
  CalendarDays,
  Camera,
  Compass,
  Globe2,
  Instagram,
  Link2,
  Linkedin,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Share2,
  Twitter,
} from "lucide-react";
import type { PortalControllerContext } from "@/lib/controller/types";
import { prepareFounderIdentityImageDataUrl } from "@/lib/accelerator/founder-identity-image";
import type { BfnPortfolioViewModel, BfnSocialLink } from "./bfn-view-model";
import { useFounderPortalEditing } from "./FounderPortalEditingContext";
import { InlineEditableText } from "./FounderWidgetEditorPrimitives";
import { SocialLink, WidgetLabel } from "./PortfolioPrimitives";
import { usePortalControllerDispatch } from "./usePortalControllerDispatch";

function renderSocialIcon(kind: BfnSocialLink["kind"]) {
  if (kind === "linkedin") return <Linkedin size={17} />;
  if (kind === "instagram") return <Instagram size={17} />;
  if (kind === "twitter") return <Twitter size={17} />;
  return <Share2 size={17} />;
}

function renderContactIcon(kind: BfnPortfolioViewModel["contact"][number]["kind"]) {
  if (kind === "email") return <Mail size={17} />;
  if (kind === "phone") return <Phone size={17} />;
  if (kind === "linkedin") return <Linkedin size={17} />;
  if (kind === "schedule") return <CalendarDays size={17} />;
  if (kind === "website") return <Globe2 size={17} />;
  return <Link2 size={17} />;
}

function initialsFromName(value: string) {
  return value
    .split(/\s+/g)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("") || "BF";
}

export function FounderIdentityWidget({
  founder,
  contact,
  headingFont,
  directoryHref,
  controllerContext,
}: {
  founder: BfnPortfolioViewModel["founder"];
  contact: BfnPortfolioViewModel["contact"];
  headingFont?: string;
  directoryHref: string;
  controllerContext?: PortalControllerContext | null;
}) {
  const { pendingAction, dispatchInteraction } = usePortalControllerDispatch(controllerContext);
  const founderEditing = useFounderPortalEditing();
  const profile = founderEditing.profile;
  const imageInputRef = useRef<HTMLInputElement | null>(null);

  const displayFounder = {
    name: profile?.founderName || founder.name,
    title: profile?.founderRole || founder.title || "",
    location: profile?.founderLocation || founder.location || "",
    summary: profile?.pitchSummary || founder.summary || "",
    imageUrl: profile?.founderImageUrl || founder.imageUrl,
    initials: profile?.founderName ? initialsFromName(profile.founderName) : founder.initials,
    cohort: founder.cohort,
    socials: founder.socials,
  };

  async function handleAvatarFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null;
    event.currentTarget.value = "";

    if (!file || !founderEditing.canEdit) return;

    try {
      founderEditing.publishStatusMessage("Preparing founder photo…");
      const founderImageUrl = await prepareFounderIdentityImageDataUrl(file);
      await founderEditing.saveWidget({
        widgetId: "founder_identity",
        updates: {
          founderImageUrl,
        },
        successMessage: "Founder photo updated.",
      });
    } catch (error) {
      founderEditing.publishStatusMessage(
        error instanceof Error ? error.message : "Failed to update founder photo.",
      );
    }
  }

  return (
    <section className="overflow-hidden rounded-[26px] bg-[#f4f4f4]">
      <input
        ref={imageInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        className="hidden"
        onChange={handleAvatarFileChange}
      />
      <div className="grid gap-3 p-4 sm:p-5 lg:p-5">
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-[96px_minmax(0,1fr)_210px] lg:grid-cols-[96px_minmax(0,1fr)_224px]">
          <div className="flex flex-col items-center gap-2.5 md:items-start">
            <button
              type="button"
              disabled={!founderEditing.canEdit || founderEditing.savingWidgetId === "founder_identity"}
              onClick={() => imageInputRef.current?.click()}
              aria-label={`Update ${displayFounder.name}'s photo`}
              className="relative h-20 w-20 overflow-hidden rounded-[20px] bg-white/72 text-left transition focus:outline-none focus:ring-2 focus:ring-[#1c4f9b]/20 disabled:cursor-default disabled:opacity-100 sm:h-24 sm:w-24"
            >
              {displayFounder.imageUrl ? (
                <img
                  src={displayFounder.imageUrl}
                  alt={displayFounder.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="grid h-full w-full place-items-center bg-[#173f8a] text-[30px] font-bold text-white">
                  {displayFounder.initials}
                </div>
              )}
              {founderEditing.canEdit ? (
                <span className="pointer-events-none absolute bottom-1.5 right-1.5 inline-flex items-center gap-1 rounded-full border border-[#d6dfef] bg-white/95 px-2 py-1 text-[10px] font-semibold text-[#173f8a]">
                  <Camera size={10} strokeWidth={2} />
                  <span className="hidden sm:inline">Edit</span>
                </span>
              ) : null}
            </button>
            {founderEditing.canEdit ? (
              <div className="text-center text-[11px] font-medium text-[#5e6571] md:text-left">
                Click photo to change
              </div>
            ) : null}
          </div>

          <div className="flex min-w-0 flex-col justify-center">
            {founderEditing.canEdit ? (
              <div className="mb-3 text-[11px] font-medium text-[#5e6571]">
                Click text to edit
              </div>
            ) : null}

            <div className="mb-1 flex flex-wrap items-center gap-2">
              <div className="min-w-0 flex-1">
                <InlineEditableText
                  canEdit={founderEditing.canEdit}
                  placeholder="Add founder name"
                  saving={founderEditing.savingWidgetId === "founder_identity"}
                  value={displayFounder.name}
                  viewClassName="text-[24px] font-semibold leading-[0.98] tracking-[-0.04em] text-[#171b22] sm:text-[28px]"
                  inputClassName="text-[24px] font-semibold leading-[0.98] tracking-[-0.04em] sm:text-[28px]"
                  onSave={async (nextValue) => {
                    await founderEditing.saveWidget({
                      widgetId: "founder_identity",
                      updates: {
                        founderName: nextValue,
                      },
                      successMessage: "Founder name updated.",
                    });
                  }}
                />
              </div>

              {displayFounder.cohort ? (
                <span className="rounded-full bg-white/72 px-2.5 py-1 text-[11px] font-semibold text-[#4e5560]">
                  {displayFounder.cohort}
                </span>
              ) : null}
            </div>

            <InlineEditableText
              canEdit={founderEditing.canEdit}
              placeholder="Add founder role"
              saving={founderEditing.savingWidgetId === "founder_identity"}
              value={displayFounder.title}
              viewClassName="text-[14px] font-semibold text-[#171b22] sm:text-[15px]"
              inputClassName="text-[14px] font-semibold sm:text-[15px]"
              onSave={async (nextValue) => {
                await founderEditing.saveWidget({
                  widgetId: "founder_identity",
                  updates: {
                    founderRole: nextValue,
                  },
                  successMessage: "Founder role updated.",
                });
              }}
            />

            <div className="mt-2 flex items-start gap-2 text-[12px] font-medium text-[#5e6571]">
              <MapPin size={14} className="mt-0.5 shrink-0 text-[#171b22]" />
              <InlineEditableText
                canEdit={founderEditing.canEdit}
                placeholder="Add founder location"
                saving={founderEditing.savingWidgetId === "founder_identity"}
                value={displayFounder.location}
                viewClassName="text-[12px] font-medium text-[#5e6571]"
                inputClassName="text-[12px] font-medium text-[#171b22]"
                onSave={async (nextValue) => {
                  await founderEditing.saveWidget({
                    widgetId: "founder_identity",
                    updates: {
                      founderLocation: nextValue,
                    },
                    successMessage: "Location updated.",
                  });
                }}
              />
            </div>

            <div className="mt-2.5 max-w-[42ch]">
              <InlineEditableText
                canEdit={founderEditing.canEdit}
                multiline
                placeholder="Add a short founder summary"
                rows={4}
                saving={founderEditing.savingWidgetId === "founder_identity"}
                value={displayFounder.summary}
                viewClassName="text-[12px] leading-5 text-[#4e5560] sm:text-[13px]"
                onSave={async (nextValue) => {
                  await founderEditing.saveWidget({
                    widgetId: "founder_identity",
                    updates: {
                      pitchSummary: nextValue,
                    },
                    successMessage: "Founder summary updated.",
                  });
                }}
              />
            </div>

            <div className="mt-3">
              <a
                href={directoryHref}
                className="inline-flex items-center gap-2 rounded-full bg-white/82 px-3 py-1.5 text-[11px] font-semibold text-[#171b22] transition hover:bg-white hover:text-black"
              >
                <Compass size={14} />
                Open directory
              </a>
            </div>

            {displayFounder.socials.length > 0 ? (
              <div className="mt-5 flex flex-wrap items-center gap-4 sm:gap-5">
                {displayFounder.socials.map((social) => (
                  <SocialLink
                    key={`${social.kind}:${social.href}`}
                    href={social.href}
                    icon={renderSocialIcon(social.kind)}
                    label={social.label}
                    onClick={() => {
                      void dispatchInteraction({
                        interaction: "social_opened",
                        payload: {
                          label: social.label,
                          href: social.href,
                          kind: social.kind,
                        },
                      });
                    }}
                  />
                ))}
              </div>
            ) : null}
          </div>

          <div className="rounded-[18px] bg-white/82 p-3 md:self-start">
            <WidgetLabel>Contact</WidgetLabel>
            {contact.length > 0 ? (
              <div className="mt-2.5 grid gap-2">
                {contact.map((item) => (
                  item.href ? (
                    <a
                      key={`${item.kind}:${item.value}`}
                      href={item.href}
                      target={item.href.startsWith("http") ? "_blank" : undefined}
                      rel={item.href.startsWith("http") ? "noreferrer" : undefined}
                      className="flex items-start gap-2 text-left text-[12px] font-semibold text-[#171b22] transition hover:text-black"
                    >
                      <span className="mt-0.5 text-[#5e6571]">{renderContactIcon(item.kind)}</span>
                      <span className="min-w-0">
                        <span className="block text-[11px] font-black uppercase tracking-[0.16em] text-[#646b74]">
                          {item.label}
                        </span>
                        <span className="block break-all text-[12px] font-medium text-[#171b22]">
                          {item.value}
                        </span>
                      </span>
                    </a>
                  ) : (
                    <div
                      key={`${item.kind}:${item.value}`}
                      className="flex items-start gap-2 text-left text-[12px] font-semibold text-[#171b22]"
                    >
                      <span className="mt-0.5 text-[#5e6571]">{renderContactIcon(item.kind)}</span>
                      <span className="min-w-0">
                        <span className="block text-[11px] font-black uppercase tracking-[0.16em] text-[#646b74]">
                          {item.label}
                        </span>
                        <span className="block break-all text-[12px] font-medium text-[#171b22]">
                          {item.value}
                        </span>
                      </span>
                    </div>
                  )
                ))}
              </div>
            ) : (
              <div className="mt-2.5 rounded-[14px] bg-white px-3 py-2.5 text-[12px] text-[#5e6571]">
                No public contact methods are listed yet.
              </div>
            )}
          </div>
        </div>
      </div>

      <aside className="bg-[#efefef] px-4 py-3.5 sm:px-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0">
            <WidgetLabel>Social profiles</WidgetLabel>
            {founder.socials.length > 0 ? (
              <div className="mt-2 flex flex-wrap items-center gap-3">
                {founder.socials.map((social) => (
                  <a
                    key={`action:${social.kind}:${social.href}`}
                    href={social.href}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-2 text-left text-[12px] font-semibold text-[#171b22] transition hover:text-black"
                    onClick={() => {
                      void dispatchInteraction({
                        interaction: "social_opened",
                        payload: {
                          label: social.label,
                          href: social.href,
                          kind: social.kind,
                        },
                      });
                    }}
                  >
                    <span className="text-[#5e6571]">{renderSocialIcon(social.kind)}</span>
                    {social.label}
                  </a>
                ))}
              </div>
            ) : (
              <div className="mt-2 text-[12px] text-[#5e6571]">
                No public social profiles linked yet.
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              className="inline-flex items-center gap-2 rounded-full bg-white/82 px-3 py-1.5 text-[11px] font-semibold text-[#171b22] transition hover:bg-white"
              disabled={pendingAction === "share_profile"}
              onClick={() => {
                void dispatchInteraction({
                  interaction: "share_profile",
                  payload: {
                    founderName: founder.name,
                  },
                });
              }}
            >
              <Share2 size={14} />
              Share
            </button>
            <button
              type="button"
              className="inline-flex items-center gap-2 rounded-full bg-white/82 px-3 py-1.5 text-[11px] font-semibold text-[#171b22] transition hover:bg-white"
              disabled={pendingAction === "message_clicked"}
              onClick={() => {
                void dispatchInteraction({
                  interaction: "message_clicked",
                  payload: {
                    founderName: founder.name,
                  },
                });
              }}
            >
              <MessageCircle size={14} />
              Message
            </button>
            <button
              type="button"
              className="inline-flex items-center gap-2 rounded-full bg-[#173f8a] px-3 py-1.5 text-[11px] font-semibold text-white transition hover:bg-[#12306b]"
              disabled={pendingAction === "connect_clicked"}
              onClick={() => {
                void dispatchInteraction({
                  interaction: "connect_clicked",
                  payload: {
                    founderName: founder.name,
                  },
                });
              }}
            >
              <Compass size={14} />
              Connect
            </button>
          </div>
        </div>
      </aside>
    </section>
  );
}
