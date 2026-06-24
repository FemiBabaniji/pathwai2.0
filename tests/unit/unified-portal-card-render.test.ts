import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { UnifiedPortalCard } from "@/components/accelerator/identity/UnifiedPortalCard";
import { applyFounderProfileDraftToUnifiedPortalCard } from "@/lib/accelerator/identity-card-model";
import { resolveAcceleratorIdentityCardTone } from "@/lib/accelerator/identity-card-tone";

function buildCard() {
  const tone = resolveAcceleratorIdentityCardTone("amina yusuf:northline carbon labs");
  return {
    actions: [{
      external: false,
      href: "/portal/amina-yusuf",
      kind: "portal" as const,
      label: "Portal",
    }],
    brandLabel: "BFN directory card",
    cohort: "New",
    contextChips: ["Has profile"],
    detailHighlight: {
      label: "Why this match",
      body: "A strong warm-introduction angle is available for this member.",
    },
    footerMeta: ["Member card"],
    founderName: "Amina Yusuf",
    heroMetrics: [],
    imageUrl: null,
    identityGradientKey: "bfn_blue" as const,
    initials: "AY",
    location: "Toronto, ON",
    logoAlt: "University of Toronto Black Founders Network",
    logoSrc: "/brand/bfn-logo-colour.png",
    portalAccess: {
      helper: null,
      href: "/portal/amina-yusuf",
      label: "Portal access",
      qrValue: null,
    },
    socials: [],
    startupName: "Northline Carbon Labs",
    statusLabel: "New",
    summary: "Northline Carbon Labs helps manufacturers measure emissions across purchasing, production, and fulfillment.",
    title: "Founder",
    tone,
  };
}

describe("unified portal card render", () => {
  it("renders flat card surfaces without box-shadow", () => {
    const html = renderToStaticMarkup(createElement(UnifiedPortalCard, {
      variant: "directory",
      card: buildCard(),
    }));

    expect(html).toContain("box-shadow:none");
    expect(html).not.toContain("rgba(15, 35, 67");
  });

  it("applies live founder draft changes to the unified card model", () => {
    const nextCard = applyFounderProfileDraftToUnifiedPortalCard(buildCard(), {
      founderName: "Amina Yusuf",
      founderRole: "Founder",
      founderLocation: "Toronto, ON",
      founderImageUrl: "data:image/webp;base64,updated-avatar",
      pitchSummary: "Updated summary",
      startupName: "Northline Carbon Labs",
    });

    expect(nextCard.imageUrl).toBe("data:image/webp;base64,updated-avatar");
    expect(nextCard.summary).toBe("Updated summary");
    expect(nextCard.title).toBe("Founder, Northline Carbon Labs");
  });

  it("shows a visible avatar edit affordance when the unified card photo is editable", () => {
    const html = renderToStaticMarkup(createElement(UnifiedPortalCard, {
      variant: "widget",
      card: buildCard(),
      onAvatarClick: () => undefined,
    }));

    expect(html).toContain("Click avatar to change photo");
    expect(html).toContain("Edit");
    expect(html).toContain("Update Amina Yusuf&#x27;s photo");
  });

  it("resolves identity card tones without gradient glow accents", () => {
    const avatarSurfaces = new Set<string>();
    const shellSurfaces = new Set<string>();

    for (let index = 0; index < 36; index += 1) {
      const tone = resolveAcceleratorIdentityCardTone(`seed-${index}`);
      avatarSurfaces.add(tone.avatarSurface);
      shellSurfaces.add(tone.shellSurface);
    }

    expect(avatarSurfaces.size).toBeGreaterThanOrEqual(3);
    expect(shellSurfaces.size).toBeGreaterThanOrEqual(2);

    for (const shellSurface of shellSurfaces) {
      expect(shellSurface).not.toContain("linear-gradient");
    }

    for (const avatarSurface of avatarSurfaces) {
      expect(avatarSurface).not.toContain("#C6A76C");
    }
  });
});
