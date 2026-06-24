import { defineScopeOwnershipRow } from "@/lib/hospitality/scope/categories";
import type { Audience } from "@/lib/hospitality/scope/audience";
import type { PropertyContext } from "@/lib/hospitality/scope/property-context";
import { resolveLayered } from "@/lib/hospitality/scope/resolver";

const validAudience: Audience = "owners";
void validAudience;

const validAudienceRow = defineScopeOwnershipRow({
  key: "surface.documents",
  kind: "surface",
  label: "Documents",
  category: "audience",
  ownerScope: "template",
  placeableAt: ["template", "fleet", "portal"] as const,
  overridePolicy: "cascade",
  locked: false,
  notes: "Audience-aware placement remains overrideable by fleet.",
});
void validAudienceRow;

// @ts-expect-error property fields are not part of the layered ownership table
defineScopeOwnershipRow({
  key: "field.fleet.stage_labels",
  kind: "field",
  label: "Bad property row",
  category: "property",
  ownerScope: "fleet",
  placeableAt: ["fleet"] as const,
  overridePolicy: "fleet_only",
  locked: false,
  notes: "Property data must never land in the layered ownership table.",
});

// @ts-expect-error brand fields cannot be portal-owned
defineScopeOwnershipRow({
  key: "surface.consultation_summary",
  kind: "surface",
  label: "Bad brand row",
  category: "brand",
  ownerScope: "portal",
  placeableAt: ["portal"] as const,
  overridePolicy: "portal_only",
  locked: false,
  notes: "Brand should not be portal-owned.",
});

// @ts-expect-error audience fields must remain placeable at fleet scope
defineScopeOwnershipRow({
  key: "surface.delivery_summary",
  kind: "surface",
  label: "Bad audience row",
  category: "audience",
  ownerScope: "template",
  placeableAt: ["template"] as const,
  overridePolicy: "cascade",
  locked: false,
  notes: "Audience rows must include fleet scope in placeableAt.",
});

// @ts-expect-error Audience is a closed union seeded from migration 053
const badAudience: Audience = "guests";
void badAudience;

// @ts-expect-error PropertyContext is not consumable by the layered resolver
resolveLayered<PropertyContext>({});
