import type { AcceleratorDataPack } from "@/lib/accelerator/packet/types";
import type { BfnPortfolioViewModel } from "@/components/accelerator/shell/bfn-view-model";
import { compact, domainLabel } from "./helpers";

export function isDocumentLikeResource(resource: AcceleratorDataPack["documents"]["resources"][number]) {
  const href = (resource.href ?? "").toLowerCase();
  const label = `${(resource.label ?? "").toLowerCase()} ${(resource.description ?? "").toLowerCase()}`;

  return Boolean(resource.documentClassification)
    || resource.kind === "deck"
    || resource.kind === "document"
    || href.endsWith(".pdf")
    || href.endsWith(".doc")
    || href.endsWith(".docx")
    || href.endsWith(".ppt")
    || href.endsWith(".pptx")
    || label.includes("deck")
    || label.includes("one pager")
    || label.includes("one-pager")
    || label.includes("brief")
    || label.includes("pdf");
}

export function isVideoUrl(value: string | null | undefined) {
  const href = (value ?? "").toLowerCase();
  return href.includes("youtube.com")
    || href.includes("youtu.be")
    || href.includes("vimeo.com")
    || href.includes("loom.com");
}

export function findIntroVideoResource(dataPack: AcceleratorDataPack) {
  return dataPack.documents.resources.find((resource) => {
    const label = `${(resource.label ?? "").toLowerCase()} ${(resource.description ?? "").toLowerCase()}`;
    return isVideoUrl(resource.href) || label.includes("video") || label.includes("demo");
  }) ?? null;
}

export function buildDocumentsFromPacket(dataPack: AcceleratorDataPack) {
  const items = compact([
    dataPack.documents.deck
      ? {
          label: dataPack.documents.deck.label,
          description: dataPack.documents.deck.description ?? null,
          href: dataPack.documents.deck.href ?? null,
          ...(typeof dataPack.documents.deck.thumbnailUrl === "string"
            ? {
                thumbnailUrl: dataPack.documents.deck.thumbnailUrl,
              }
            : {}),
          kind: dataPack.documents.deck.kind,
          ...(dataPack.documents.deck.documentClassification
            ? {
                documentClassification: dataPack.documents.deck.documentClassification,
              }
            : {}),
          ...(dataPack.documents.deck.portalGroup
            ? {
                portalGroup: dataPack.documents.deck.portalGroup,
              }
            : {}),
          ...(dataPack.documents.deck.contentOrigin
            ? {
                contentOrigin: dataPack.documents.deck.contentOrigin,
              }
            : {}),
          ...(typeof dataPack.documents.deck.contentType === "string"
            ? {
                contentType: dataPack.documents.deck.contentType,
              }
            : {}),
        }
      : null,
    ...dataPack.documents.resources
      .filter((resource) => isDocumentLikeResource(resource))
      .map((resource) => ({
        label: resource.label,
        description: resource.description ?? null,
        href: resource.href ?? null,
        ...(typeof resource.thumbnailUrl === "string"
          ? {
              thumbnailUrl: resource.thumbnailUrl,
            }
          : {}),
        kind: resource.kind,
        ...(resource.documentClassification
          ? {
              documentClassification: resource.documentClassification,
            }
          : {}),
        ...(resource.portalGroup
          ? {
              portalGroup: resource.portalGroup,
            }
          : {}),
        ...(resource.contentOrigin
          ? {
              contentOrigin: resource.contentOrigin,
            }
          : {}),
        ...(typeof resource.contentType === "string"
          ? {
              contentType: resource.contentType,
            }
          : {}),
      })),
  ]) as BfnPortfolioViewModel["assets"]["documents"];

  return items
    .filter((item, index, collection) => (
      collection.findIndex((candidate) => (
        candidate.label.toLowerCase() === item.label.toLowerCase()
        && (candidate.href ?? "").toLowerCase() === (item.href ?? "").toLowerCase()
      )) === index
    ))
    .slice(0, 3);
}

export function buildWebsiteAssetFromPacket(dataPack: AcceleratorDataPack) {
  if (!dataPack.startup.website) return null;

  const focus = compact([
    dataPack.startup.industries[0],
    dataPack.startup.market,
  ]).find(Boolean) ?? null;

  return {
    href: dataPack.startup.website,
    domain: domainLabel(dataPack.startup.website),
    headline: dataPack.startup.oneLiner ?? dataPack.startup.overview ?? dataPack.startup.vision ?? dataPack.startup.name,
    subheadline: dataPack.startup.overview ?? dataPack.pitch.summary ?? null,
    meta: compact([
      dataPack.startup.name ? { label: "Venture", value: dataPack.startup.name } : null,
      dataPack.startup.stage ? { label: "Stage", value: dataPack.startup.stage } : null,
      focus ? { label: "Focus", value: focus } : null,
    ]).slice(0, 3),
  } satisfies NonNullable<BfnPortfolioViewModel["assets"]["website"]>;
}

export function normalizeVideoProviderLabel(href: string | null) {
  const value = (href ?? "").toLowerCase();
  if (value.includes("youtube.com") || value.includes("youtu.be")) return "YouTube";
  if (value.includes("vimeo.com")) return "Vimeo";
  if (value.includes("loom.com")) return "Loom";
  return domainLabel(href);
}

export function toEmbedVideoUrl(href: string | null) {
  if (!href) return null;

  try {
    const url = new URL(href);
    if (url.hostname.includes("youtu.be")) {
      const id = url.pathname.replace("/", "");
      return id ? `https://www.youtube.com/embed/${id}` : null;
    }

    if (url.hostname.includes("youtube.com")) {
      const id = url.searchParams.get("v");
      return id ? `https://www.youtube.com/embed/${id}` : null;
    }

    if (url.hostname.includes("vimeo.com")) {
      const id = url.pathname.split("/").filter(Boolean).pop();
      return id ? `https://player.vimeo.com/video/${id}` : null;
    }

    if (url.hostname.includes("loom.com")) {
      const id = url.pathname.split("/").filter(Boolean).pop();
      return id ? `https://www.loom.com/embed/${id}` : null;
    }
  } catch {
    return null;
  }

  return null;
}
