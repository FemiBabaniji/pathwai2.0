import { describe, expect, it } from "vitest";
import { mapHospitalityLifecycleDefinitionVersion } from "@/lib/hospitality/repositories/lifecycle-definition-repository";
import { mapHospitalityLifecycleRecordRow } from "@/lib/hospitality/repositories/lifecycle-record-repository";
import { mapHospitalityLifecycleEventRow } from "@/lib/hospitality/repositories/lifecycle-event-repository";
import { mapHospitalityPortalInstanceRow } from "@/lib/hospitality/repositories/portal-instance-repository";

describe("hospitality lifecycle repository mappers", () => {
  it("maps lifecycle definition rows into loaded lifecycle definitions", () => {
    const definition = mapHospitalityLifecycleDefinitionVersion({
      definitionRow: {
        id: "definition-1",
        tenant_id: "tenant-1",
        fleet_id: "fleet-owners",
        slug: "owner",
        name: "Owner Hospitality Lifecycle",
        record_type: "owner_property",
        description: "Owner lifecycle",
        is_system: true,
        active_version_id: "version-1",
      },
      versionRow: {
        id: "version-1",
        lifecycle_definition_id: "definition-1",
        tenant_id: "tenant-1",
        version: 2,
        status: "published",
        definition_json: {
          stages: [{ key: "inquiry", label: "Inquiry" }],
        },
        schema_version: 3,
        published_at: "2026-04-24T00:00:00.000Z",
      },
    });

    expect(definition.slug).toBe("owner");
    expect(definition.version).toBe(2);
    expect(definition.status).toBe("published");
    expect(definition.definition).toMatchObject({
      stages: [{ key: "inquiry", label: "Inquiry" }],
    });
    expect(definition.fleetId).toBe("fleet-owners");
  });

  it("maps lifecycle record rows into domain lifecycle records", () => {
    const record = mapHospitalityLifecycleRecordRow({
      id: "record-1",
      tenant_id: "tenant-1",
      engagement_id: "engagement-1",
      lifecycle_definition_version_id: "definition-version-1",
      record_type: "owner_property",
      current_stage_key: "revenue_fit",
      qualification_status: "qualified",
      readiness_status: "ready_with_inputs",
      priority_score: 80,
      blocked_reason: null,
      next_action_json: {
        type: "book",
        label: "Confirm strategy call",
      },
      assigned_operator_id: "user-1",
      state_json: {
        blockers: [],
        documents: [{ kind: "owner_brief", status: "approved", visibleToCustomer: true }],
        bookingState: "held",
        signatureState: "not_sent",
      },
      created_at: "2026-04-24T00:00:00.000Z",
      updated_at: "2026-04-24T01:00:00.000Z",
    });

    expect(record.stage).toBe("revenue_fit");
    expect(record.nextAction?.label).toBe("Confirm strategy call");
    expect(record.documents[0]).toMatchObject({ kind: "owner_brief", status: "approved" });
    expect(record.bookingState).toBe("held");
  });

  it("maps lifecycle event rows into loaded lifecycle events", () => {
    const event = mapHospitalityLifecycleEventRow({
      id: "event-1",
      tenant_id: "tenant-1",
      engagement_id: "engagement-1",
      lifecycle_record_id: "record-1",
      event_code: "proposal_generated",
      event_scope: "system",
      transition_from_stage: "revenue_fit",
      transition_to_stage: "management_agreement",
      payload_json: { deliverableId: "deliverable-1" },
      created_at: "2026-04-24T00:00:00.000Z",
    });

    expect(event.eventScope).toBe("system");
    expect(event.transitionToStage).toBe("management_agreement");
    expect(event.payload).toMatchObject({ deliverableId: "deliverable-1" });
  });

  it("maps portal instance rows into loaded portal instances", () => {
    const instance = mapHospitalityPortalInstanceRow({
      id: "instance-1",
      tenant_id: "tenant-1",
      engagement_id: "engagement-1",
      lifecycle_record_id: "record-1",
      portal_template_version_id: "template-version-1",
      status: "published",
      current_version: 4,
        published_snapshot_json: {
          hospitalityLifecycle: {
            record: {
              stage: "management_agreement",
            },
          },
        },
      last_projected_at: "2026-04-24T00:00:00.000Z",
    });

    expect(instance.status).toBe("published");
    expect(instance.currentVersion).toBe(4);
    expect(instance.snapshot).toMatchObject({
      hospitalityLifecycle: {
        record: {
          stage: "management_agreement",
        },
      },
    });
  });
});
