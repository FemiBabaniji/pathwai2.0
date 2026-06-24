import { describe, expect, it } from "vitest";
import {
  getManagedObjectArchetype,
  listManagedObjectArchetypes,
  validateManagedObjectArchetype,
} from "@/lib/accelerator/managed-objects";
import {
  listAcceleratorPrimitiveContracts,
  listAcceleratorPrimitiveContractAliases,
} from "@/lib/accelerator/packet/primitive-contracts";

describe("accelerator managed object archetype registry", () => {
  it("loads and validates the BFN founder/member managed object archetype", () => {
    const archetype = getManagedObjectArchetype("bfn_founder_member_object");

    expect(archetype).toBeTruthy();
    expect(archetype).toMatchObject({
      schema: "accelerator.managed_object_archetype",
      version: 1,
      archetypeId: "bfn_founder_member_object",
      objectClass: "member_profile",
    });
    expect(listManagedObjectArchetypes()).toHaveLength(1);
    expect(() => validateManagedObjectArchetype(archetype!)).not.toThrow();
    expect(archetype!.lifecycle.map((state) => state.state)).toEqual([
      "created",
      "intake_partial",
      "intake_complete",
      "ready_for_enrichment",
      "enrichment_running",
      "awaiting_review",
      "ready_to_emit",
      "portal_live",
      "active_cycle",
      "stale_or_revision_requested",
      "archived",
    ]);
  });

  it("keeps questionnaire intake bindings inside declared object fields", () => {
    const archetype = getManagedObjectArchetype("bfn_founder_member_object")!;
    const fields = new Set(archetype.fields.map((field) => field.field));
    const mappedFields = archetype.questionnaireIntake.flatMap((intake) => (
      intake.fieldBindings.map((binding) => binding.objectField)
    ));

    expect(mappedFields.length).toBeGreaterThan(8);
    expect(mappedFields.every((field) => fields.has(field))).toBe(true);
  });

  it("binds every archetype primitive to a runtime contract or explicit alias", () => {
    const contractIds = new Set(listAcceleratorPrimitiveContracts().map((contract) => contract.primitiveId));
    const aliases = new Map(listAcceleratorPrimitiveContractAliases().map((alias) => [alias.aliasId, alias]));
    const unbound = listManagedObjectArchetypes().flatMap((archetype) => (
      archetype.primitives.flatMap((primitiveDef) => {
        if (contractIds.has(primitiveDef.primitiveId)) return [];
        const alias = aliases.get(primitiveDef.primitiveId);
        if (alias && contractIds.has(alias.canonicalPrimitiveId)) return [];
        return [`${archetype.archetypeId}:${primitiveDef.primitiveId}`];
      })
    ));

    expect(unbound).toEqual([]);
  });
});
