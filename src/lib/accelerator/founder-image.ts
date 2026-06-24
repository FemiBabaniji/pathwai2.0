import type { AcceleratorDataPack } from "./packet/types";

export function resolveAcceleratorFounderImageUrl(dataPack: AcceleratorDataPack) {
  if (dataPack.founder.imageUrl) {
    return dataPack.founder.imageUrl;
  }

  const imageResource = dataPack.documents.resources.find((resource) => {
    const href = (resource.href ?? "").toLowerCase();
    const label = `${(resource.label ?? "").toLowerCase()} ${(resource.description ?? "").toLowerCase()}`;

    return Boolean(href)
      && (
        href.endsWith(".png")
        || href.endsWith(".jpg")
        || href.endsWith(".jpeg")
        || href.endsWith(".webp")
        || href.includes("images.unsplash.com")
      )
      && (
        label.includes("headshot")
        || label.includes("profile")
        || label.includes("photo")
        || label.includes("avatar")
      );
  });

  return imageResource?.href ?? dataPack.startup.logoUrl ?? null;
}
