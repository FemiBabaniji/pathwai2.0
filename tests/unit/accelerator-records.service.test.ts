import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { buildBfnSamplePortalDataPack } from "@/lib/accelerator/demo/bfn-sample-portal";

const {
  processAcceleratorDocumentContextMock,
  resolvePortfolioContextSourceMock,
} = vi.hoisted(() => ({
  processAcceleratorDocumentContextMock: vi.fn(),
  resolvePortfolioContextSourceMock: vi.fn(),
}));

vi.mock("@/lib/accelerator/document-context", () => ({
  processAcceleratorDocumentContext: processAcceleratorDocumentContextMock,
}));

vi.mock("@/lib/accelerator/portfolio/resolve-context-source", () => ({
  resolvePortfolioContextSource: resolvePortfolioContextSourceMock,
}));

import {
  applyAcceleratorFieldAccessGate,
  buildAcceleratorRecordCanonicalAiContext,
  buildAcceleratorRecordCanonicalAiSummary,
  ensureAcceleratorRecordIdentityLink,
  loadAcceleratorRecordSnapshotForPortal,
  syncAcceleratorRecordFromPortalSnapshot,
  processAcceleratorRecordCrawlSource,
  revokeAcceleratorFieldAccessGate,
  reviewAcceleratorRecordProposal,
  patchAcceleratorRecordVentureAggregate,
} from "@/lib/accelerator/records";

type Row = Record<string, unknown>;
type Tables = Record<string, Row[]>;

type QueryFilter = (row: Row) => boolean;

class FakeQuery {
  private readonly filters: QueryFilter[] = [];
  private readonly orders: Array<{
    column: string;
    ascending: boolean;
    nullsFirst: boolean;
  }> = [];
  private action: "select" | "insert" | "update" | "upsert" = "select";
  private patch: Row | null = null;
  private payloadRows: Row[] = [];
  private conflictTarget: string | null = null;
  private limitCount: number | null = null;

  constructor(
    private readonly tableName: string,
    private readonly tables: Tables,
  ) {}

  select() {
    return this;
  }

  insert(payload: Row | Row[]) {
    this.action = "insert";
    this.payloadRows = Array.isArray(payload) ? payload : [payload];
    return this;
  }

  update(patch: Row) {
    this.action = "update";
    this.patch = patch;
    return this;
  }

  upsert(payload: Row | Row[], options?: { onConflict?: string }) {
    this.action = "upsert";
    this.payloadRows = Array.isArray(payload) ? payload : [payload];
    this.conflictTarget = options?.onConflict ?? "id";
    return this;
  }

  eq(column: string, value: unknown) {
    this.filters.push((row) => row[column] === value);
    return this;
  }

  in(column: string, values: readonly unknown[]) {
    this.filters.push((row) => values.includes(row[column]));
    return this;
  }

  is(column: string, value: unknown) {
    this.filters.push((row) => value === null ? row[column] == null : row[column] === value);
    return this;
  }

  order(column: string, options?: { ascending?: boolean; nullsFirst?: boolean }) {
    this.orders.push({
      column,
      ascending: options?.ascending ?? true,
      nullsFirst: options?.nullsFirst ?? false,
    });
    return this;
  }

  limit(count: number) {
    this.limitCount = count;
    return this;
  }

  async maybeSingle() {
    const result = this.execute();
    return {
      data: Array.isArray(result.data) ? result.data[0] ?? null : result.data ?? null,
      error: result.error,
    };
  }

  async single() {
    const result = this.execute();
    return {
      data: Array.isArray(result.data) ? result.data[0] ?? null : result.data ?? null,
      error: result.error,
    };
  }

  then(
    resolve: (value: { data: Row[] | null; error: { message: string } | null }) => unknown,
    reject?: (reason: unknown) => unknown,
  ) {
    return Promise.resolve(this.execute()).then(resolve, reject);
  }

  private getTable() {
    if (!this.tables[this.tableName]) {
      this.tables[this.tableName] = [];
    }
    return this.tables[this.tableName]!;
  }

  private getRows() {
    let rows = [...this.getTable()].filter((row) => this.filters.every((filter) => filter(row)));
    for (const order of this.orders) {
      rows = rows.sort((left, right) => {
        const leftValue = left[order.column];
        const rightValue = right[order.column];
        if (leftValue == null && rightValue == null) return 0;
        if (leftValue == null) return order.nullsFirst ? -1 : 1;
        if (rightValue == null) return order.nullsFirst ? 1 : -1;
        if (leftValue === rightValue) return 0;
        const comparison = String(leftValue).localeCompare(String(rightValue));
        return order.ascending ? comparison : -comparison;
      });
    }
    if (typeof this.limitCount === "number") {
      rows = rows.slice(0, this.limitCount);
    }
    return rows;
  }

  private execute() {
    if (this.action === "insert") {
      return this.executeInsert();
    }

    if (this.action === "update") {
      const rows = this.getRows();
      rows.forEach((row) => {
        Object.assign(row, this.patch ?? {});
      });
      return { data: rows, error: null };
    }

    if (this.action === "upsert") {
      return this.executeUpsert();
    }

    return {
      data: this.getRows(),
      error: null,
    };
  }

  private executeInsert() {
    const table = this.getTable();
    if (this.tableName === "accelerator_crawl_snapshots") {
      for (const row of this.payloadRows) {
        if (
          row.content_hash != null
          && table.some((existing) => (
            existing.crawl_source_id === row.crawl_source_id
            && existing.content_hash === row.content_hash
          ))
        ) {
          return {
            data: null,
            error: {
              message: "duplicate key value violates unique constraint accelerator_crawl_snapshots_source_hash_key",
            },
          };
        }
      }
    }

    const insertedRows = this.payloadRows.map((row, index) => ({
      id: row.id ?? `${this.tableName}-${table.length + index + 1}`,
      ...row,
    }));
    table.push(...insertedRows);
    return { data: insertedRows, error: null };
  }

  private executeUpsert() {
    const table = this.getTable();
    const conflictColumns = (this.conflictTarget ?? "id")
      .split(",")
      .map((column) => column.trim())
      .filter(Boolean);
    const affectedRows = this.payloadRows.map((row, index) => {
      const existing = table.find((candidate) => conflictColumns.every((column) => candidate[column] === row[column]));
      if (existing) {
        Object.assign(existing, row);
        return existing;
      }

      const insertedRow = {
        id: row.id ?? `${this.tableName}-${table.length + index + 1}`,
        ...row,
      };
      table.push(insertedRow);
      return insertedRow;
    });

    return { data: affectedRows, error: null };
  }
}

function createFakeDb(tables: Tables) {
  return {
    from(tableName: string) {
      return new FakeQuery(tableName, tables);
    },
  };
}

const PROPOSAL_ID = "11111111-1111-1111-1111-111111111111";
const CONTEXT_ID = "22222222-2222-2222-2222-222222222222";
const FOUNDER_ID = "33333333-3333-3333-3333-333333333333";
const VENTURE_ID = "44444444-4444-4444-4444-444444444444";

describe("accelerator records service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resolvePortfolioContextSourceMock.mockResolvedValue({
      contentType: "text/html",
    });
    processAcceleratorDocumentContextMock.mockResolvedValue({
      contextId: CONTEXT_ID,
      status: "ready",
      chunkCount: 1,
      contentHash: "hash-1",
      sourceKind: "web_page",
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("only auto-links identities on strong founder and venture identifiers", async () => {
    const tables: Tables = {
      accelerator_founders: [{
        id: "existing-founder-id",
        tenant_id: "tenant-1",
        display_name: "Alex Chen",
        normalized_display_name: "alex chen",
        email: null,
        normalized_email: null,
      }],
      accelerator_ventures: [{
        id: "existing-venture-id",
        tenant_id: "tenant-1",
        display_name: "Nimbus Labs",
        normalized_display_name: "nimbus labs",
        website: null,
        normalized_website: null,
      }],
      accelerator_founder_venture_roles: [],
      accelerator_portal_identity_links: [],
    };
    const db = createFakeDb(tables);
    const dataPack = buildBfnSamplePortalDataPack();
    dataPack.founder.name = "Alex Chen";
    dataPack.founder.email = null;
    dataPack.startup.name = "Nimbus Labs";
    dataPack.startup.website = null;

    const randomUuidSpy = vi.spyOn(globalThis.crypto, "randomUUID")
      .mockReturnValueOnce("new-founder-id")
      .mockReturnValueOnce("new-venture-id");

    const link = await ensureAcceleratorRecordIdentityLink({
      db: db as never,
      tenantId: "tenant-1",
      portalId: "portal-1",
      portalSlug: "nimbus-labs",
      portalName: "Nimbus Labs",
      dataPack,
    });

    expect(randomUuidSpy).toHaveBeenCalledTimes(2);
    expect(link.founderId).toBe("new-founder-id");
    expect(link.ventureId).toBe("new-venture-id");
    expect(tables.accelerator_founders).toEqual(expect.arrayContaining([
      expect.objectContaining({ id: "existing-founder-id" }),
      expect.objectContaining({ id: "new-founder-id" }),
    ]));
    expect(tables.accelerator_ventures).toEqual(expect.arrayContaining([
      expect.objectContaining({ id: "existing-venture-id" }),
      expect.objectContaining({ id: "new-venture-id" }),
    ]));
  });

  it("preserves the stored proposal patch when save-edit arrives without actual changes", async () => {
    const originalPatch = {
      venture: {
        businessModel: "Subscription plus enterprise clinics",
      },
    };
    const tables: Tables = {
      accelerator_field_proposals: [{
        id: PROPOSAL_ID,
        tenant_id: "tenant-1",
        proposal_status: "proposed",
        proposed_patch_json: originalPatch,
        proposed_field_paths: ["venture.businessModel"],
        metadata_json: {},
      }],
    };
    const db = createFakeDb(tables);

    const proposal = await reviewAcceleratorRecordProposal({
      db: db as never,
      tenantId: "tenant-1",
      proposalId: PROPOSAL_ID,
      decision: {
        action: "save_edit",
        actorUserId: "user-1",
        approvedPatchJson: {},
      },
    });

    expect(proposal.proposalStatus).toBe("edited");
    expect(proposal.proposedPatchJson).toEqual(originalPatch);
    expect(proposal.proposedFieldPaths).toEqual(["venture.businessModel"]);
    expect(tables.accelerator_field_proposals[0]?.proposed_patch_json).toEqual(originalPatch);
  });

  it("reverts canonical current state back to the previously applied values", async () => {
    const tables: Tables = {
      accelerator_field_proposals: [{
        id: PROPOSAL_ID,
        tenant_id: "tenant-1",
        portal_id: "portal-1",
        founder_id: FOUNDER_ID,
        venture_id: VENTURE_ID,
        proposal_status: "confirmed",
        proposed_patch_json: {
          venture: {
            businessModel: "Subscription plus enterprise clinics",
          },
        },
        proposed_field_paths: ["venture.businessModel"],
        metadata_json: {},
      }],
      accelerator_founder_profiles_current: [{
        founder_id: FOUNDER_ID,
        tenant_id: "tenant-1",
        portal_id: "portal-1",
        current_json: {},
      }],
      accelerator_venture_profiles_current: [{
        venture_id: VENTURE_ID,
        tenant_id: "tenant-1",
        portal_id: "portal-1",
        current_json: {
          venture: {
            startupName: "Sora Health",
            businessModel: "Subscription plus enterprise clinics",
          },
        },
      }],
      accelerator_program_context_current: [{
        portal_id: "portal-1",
        tenant_id: "tenant-1",
        founder_id: FOUNDER_ID,
        venture_id: VENTURE_ID,
        current_json: {},
      }],
      accelerator_relationship_context_current: [{
        portal_id: "portal-1",
        tenant_id: "tenant-1",
        founder_id: FOUNDER_ID,
        venture_id: VENTURE_ID,
        current_json: {},
      }],
      accelerator_field_mutations: [{
        id: "mutation-1",
        tenant_id: "tenant-1",
        portal_id: "portal-1",
        founder_id: FOUNDER_ID,
        venture_id: VENTURE_ID,
        evidence_id: PROPOSAL_ID,
        field_path: "venture.businessModel",
        value_json: "Subscription plus enterprise clinics",
        previous_value_json: "Marketplace pilot licensing",
        mutation_source: "proposal_review",
        mutation_status: "applied",
        created_at: "2026-05-01T12:00:00.000Z",
      }],
      accelerator_context_evidence: [],
    };
    const db = createFakeDb(tables);

    const proposal = await reviewAcceleratorRecordProposal({
      db: db as never,
      tenantId: "tenant-1",
      proposalId: PROPOSAL_ID,
      decision: {
        action: "revert",
        actorUserId: "operator-1",
      },
    });

    expect(proposal.proposalStatus).toBe("reverted");
    expect(tables.accelerator_venture_profiles_current[0]?.current_json).toEqual({
      venture: {
        startupName: "Sora Health",
        businessModel: "Marketplace pilot licensing",
      },
    });
    expect(tables.accelerator_field_mutations).toEqual(expect.arrayContaining([
      expect.objectContaining({
        mutation_status: "reverted",
        field_path: "venture.businessModel",
        value_json: "Marketplace pilot licensing",
      }),
    ]));
  });

  it("dedupes unchanged crawl snapshots and still advances crawl bookkeeping", async () => {
    const tables: Tables = {
      accelerator_crawl_sources: [{
        id: "source-1",
        tenant_id: "tenant-1",
        portal_id: "portal-1",
        founder_id: FOUNDER_ID,
        venture_id: VENTURE_ID,
        label: "Founder website",
        source_url: "https://example.com",
        status: "active",
        next_crawl_at: null,
      }],
      accelerator_document_contexts: [{
        id: CONTEXT_ID,
        tenant_id: "tenant-1",
        portal_id: "portal-1",
        file_ref: "https://example.com",
        label: "Founder website",
        content_hash: "hash-1",
        extracted_title: "Example",
        extracted_text: "Updated venture summary text.",
        content_type: "text/html",
        processed_at: "2026-05-10T12:00:00.000Z",
        processing_status: "ready",
      }],
      accelerator_crawl_snapshots: [{
        id: "snapshot-1",
        tenant_id: "tenant-1",
        portal_id: "portal-1",
        founder_id: FOUNDER_ID,
        venture_id: VENTURE_ID,
        crawl_source_id: "source-1",
        content_hash: "hash-1",
        status: "ready",
        title: "Example",
        content_text: "Updated venture summary text.",
        content_type: "text/html",
        fetched_at: "2026-05-09T12:00:00.000Z",
        processed_at: "2026-05-09T12:00:00.000Z",
        metadata_json: {},
      }],
      accelerator_context_evidence: [],
    };
    const db = createFakeDb(tables);

    const snapshot = await processAcceleratorRecordCrawlSource({
      db: db as never,
      tenantId: "tenant-1",
      crawlSourceId: "source-1",
    });

    expect(snapshot?.id).toBe("snapshot-1");
    expect(tables.accelerator_crawl_snapshots).toHaveLength(1);
    expect(tables.accelerator_crawl_sources[0]?.last_crawled_at).toEqual(expect.any(String));
    expect(tables.accelerator_crawl_sources[0]?.next_crawl_at).toEqual(expect.any(String));
    expect(tables.accelerator_document_contexts[0]).toMatchObject({
      founder_id: FOUNDER_ID,
      venture_id: VENTURE_ID,
      evidence_id: CONTEXT_ID,
      crawl_source_id: "source-1",
    });
    expect(tables.accelerator_context_evidence).toEqual([
      expect.objectContaining({
        id: CONTEXT_ID,
        source_kind: "crawl_snapshot",
        source_url: "https://example.com",
      }),
    ]);
  });

  it("threads latest applied field provenance into the AI canonical summary", async () => {
    const tables: Tables = {
      accelerator_portal_identity_links: [{
        tenant_id: "tenant-1",
        portal_id: "portal-1",
        portal_slug: "sora-health",
        portal_name: "Sora Health",
        founder_id: FOUNDER_ID,
        venture_id: VENTURE_ID,
      }],
      accelerator_founders: [{
        id: FOUNDER_ID,
        tenant_id: "tenant-1",
        display_name: "Naomi Clarke",
        email: "naomi@example.com",
      }],
      accelerator_ventures: [{
        id: VENTURE_ID,
        tenant_id: "tenant-1",
        display_name: "Sora Health",
        website: "https://sora.example",
      }],
      accelerator_founder_profiles_current: [{
        founder_id: FOUNDER_ID,
        tenant_id: "tenant-1",
        portal_id: "portal-1",
        current_json: {
          identity: {
            name: "Naomi Clarke",
            role: "CEO",
          },
        },
      }],
      accelerator_venture_profiles_current: [{
        venture_id: VENTURE_ID,
        tenant_id: "tenant-1",
        portal_id: "portal-1",
        current_json: {
          venture: {
            startupName: "Sora Health",
            stage: "Series A",
            oneLiner: "Care coordination for underserved patients.",
            website: "https://sora.example",
          },
          traction: {
            summary: "Expanded from 4 pilots to 11 clinics.",
          },
        },
      }],
      accelerator_program_context_current: [{
        portal_id: "portal-1",
        tenant_id: "tenant-1",
        founder_id: FOUNDER_ID,
        venture_id: VENTURE_ID,
        current_json: {
          program: {
            cohort: "Spring 2026",
          },
          networkIntent: {
            supportAreas: ["Clinical distribution", "Fundraising"],
            openTo: ["Operator mentors"],
          },
        },
      }],
      accelerator_relationship_context_current: [{
        portal_id: "portal-1",
        tenant_id: "tenant-1",
        founder_id: FOUNDER_ID,
        venture_id: VENTURE_ID,
        current_json: {},
      }],
      accelerator_context_evidence: [],
      accelerator_field_mutations: [
        {
          id: "mutation-stage-latest",
          tenant_id: "tenant-1",
          portal_id: "portal-1",
          founder_id: FOUNDER_ID,
          venture_id: VENTURE_ID,
          field_path: "venture.stage",
          value_json: "Series A",
          previous_value_json: "Seed",
          mutation_source: "portal_profile_update",
          mutation_status: "applied",
          applied_at: "2026-04-12T12:00:00.000Z",
          created_at: "2026-04-12T12:00:00.000Z",
        },
        {
          id: "mutation-stage-old",
          tenant_id: "tenant-1",
          portal_id: "portal-1",
          founder_id: FOUNDER_ID,
          venture_id: VENTURE_ID,
          field_path: "venture.stage",
          value_json: "Seed",
          previous_value_json: "Pre-seed",
          mutation_source: "manual_crud",
          mutation_status: "applied",
          applied_at: "2026-03-10T12:00:00.000Z",
          created_at: "2026-03-10T12:00:00.000Z",
        },
        {
          id: "mutation-website",
          tenant_id: "tenant-1",
          portal_id: "portal-1",
          founder_id: FOUNDER_ID,
          venture_id: VENTURE_ID,
          field_path: "venture.website",
          value_json: "https://sora.example",
          previous_value_json: null,
          mutation_source: "manual_crud",
          mutation_status: "applied",
          applied_at: "2026-04-01T09:30:00.000Z",
          created_at: "2026-04-01T09:30:00.000Z",
        },
        {
          id: "mutation-open-to",
          tenant_id: "tenant-1",
          portal_id: "portal-1",
          founder_id: FOUNDER_ID,
          venture_id: VENTURE_ID,
          field_path: "networkIntent.openTo",
          value_json: ["Operator mentors"],
          previous_value_json: [],
          mutation_source: "questionnaire_submission",
          mutation_status: "applied",
          applied_at: "2026-04-11T08:00:00.000Z",
          created_at: "2026-04-11T08:00:00.000Z",
        },
      ],
      accelerator_field_proposals: [],
      accelerator_crawl_sources: [],
    };
    const db = createFakeDb(tables);

    const snapshot = await loadAcceleratorRecordSnapshotForPortal({
      db: db as never,
      tenantId: "tenant-1",
      portalId: "portal-1",
    });

    expect(snapshot?.latestAppliedFieldSources["venture.stage"]).toEqual({
      mutationSource: "portal_profile_update",
      appliedAt: "2026-04-12T12:00:00.000Z",
      verificationStatus: "unverified",
    });

    const canonicalContext = buildAcceleratorRecordCanonicalAiContext(snapshot);
    const summary = buildAcceleratorRecordCanonicalAiSummary(snapshot);
    expect(canonicalContext.canonSyncedAt).toBe("2026-04-12T12:00:00.000Z");
    expect(summary).toContain("\"venture.stage\": \"Series A\" [founder, 2026-04-12, unverified]");
    expect(summary).toContain("\"venture.website\": \"https://sora.example\" [operator, 2026-04-01, verified]");
    expect(summary).toContain("\"networkIntent.openTo\": [\"Operator mentors\"] [founder questionnaire, 2026-04-11, unverified]");
  });

  it("retroactively gates a canonical field into gated_json and records the access gate provenance", async () => {
    const tables: Tables = {
      accelerator_portal_identity_links: [{
        tenant_id: "tenant-1",
        portal_id: "portal-1",
        portal_slug: "sora-health",
        portal_name: "Sora Health",
        founder_id: FOUNDER_ID,
        venture_id: VENTURE_ID,
      }],
      accelerator_founder_profiles_current: [{
        founder_id: FOUNDER_ID,
        tenant_id: "tenant-1",
        portal_id: "portal-1",
        current_json: {},
        gated_json: {},
      }],
      accelerator_venture_profiles_current: [{
        venture_id: VENTURE_ID,
        tenant_id: "tenant-1",
        portal_id: "portal-1",
        current_json: {
          venture: {
            startupName: "Sora Health",
            oneLiner: "Care coordination for underserved patients.",
          },
        },
        gated_json: {},
      }],
      accelerator_program_context_current: [{
        portal_id: "portal-1",
        tenant_id: "tenant-1",
        founder_id: FOUNDER_ID,
        venture_id: VENTURE_ID,
        current_json: {},
        gated_json: {},
      }],
      accelerator_relationship_context_current: [{
        portal_id: "portal-1",
        tenant_id: "tenant-1",
        founder_id: FOUNDER_ID,
        venture_id: VENTURE_ID,
        current_json: {},
        gated_json: {},
      }],
      accelerator_field_mutations: [{
        id: "mutation-source-1",
        tenant_id: "tenant-1",
        portal_id: "portal-1",
        founder_id: FOUNDER_ID,
        venture_id: VENTURE_ID,
        evidence_id: "evidence-source-1",
        field_path: "venture.oneLiner",
        value_json: "Care coordination for underserved patients.",
        previous_value_json: null,
        mutation_source: "portal_profile_update",
        mutation_status: "applied",
        applied_at: "2026-05-10T09:00:00.000Z",
        created_at: "2026-05-10T09:00:00.000Z",
      }],
      accelerator_context_evidence: [],
      accelerator_field_access_gates: [],
    };
    const db = createFakeDb(tables);

    const result = await applyAcceleratorFieldAccessGate({
      db: db as never,
      tenantId: "tenant-1",
      fieldPath: "venture.oneLiner",
      actorId: "migration-1",
      actorType: "system",
      reason: "policy tightened after publication",
    });

    expect(result.gatedCount).toBe(1);
    expect(tables.accelerator_venture_profiles_current[0]?.current_json).toEqual({
      venture: {
        startupName: "Sora Health",
      },
    });
    expect(tables.accelerator_venture_profiles_current[0]?.gated_json).toEqual({
      venture: {
        oneLiner: "Care coordination for underserved patients.",
      },
    });
    expect(tables.accelerator_field_access_gates[0]).toMatchObject({
      tenant_id: "tenant-1",
      portal_id: "portal-1",
      field_path: "venture.oneLiner",
      aggregate_owner: "venture",
      reason: "policy_blocked_post_hoc",
      actor_id: "migration-1",
      actor_type: "system",
      metadata_json: expect.objectContaining({
        latestMutationId: "mutation-source-1",
        latestEvidenceId: "evidence-source-1",
        latestMutationSource: "portal_profile_update",
      }),
    });
    expect(tables.accelerator_context_evidence).toEqual(expect.arrayContaining([
      expect.objectContaining({
        source_kind: "field_gating_apply",
        portal_id: "portal-1",
        summary: "Canonical field retroactively gated by policy.",
      }),
    ]));
    expect(tables.accelerator_field_mutations).toEqual(expect.arrayContaining([
      expect.objectContaining({
        mutation_source: "field_gating_apply",
        field_path: "venture.oneLiner",
        previous_value_json: "Care coordination for underserved patients.",
        value_json: null,
      }),
    ]));
  });

  it("restores gated values back into canonical current state and clears the access gate", async () => {
    const tables: Tables = {
      accelerator_portal_identity_links: [{
        tenant_id: "tenant-1",
        portal_id: "portal-1",
        portal_slug: "sora-health",
        portal_name: "Sora Health",
        founder_id: FOUNDER_ID,
        venture_id: VENTURE_ID,
      }],
      accelerator_founder_profiles_current: [{
        founder_id: FOUNDER_ID,
        tenant_id: "tenant-1",
        portal_id: "portal-1",
        current_json: {},
        gated_json: {},
      }],
      accelerator_venture_profiles_current: [{
        venture_id: VENTURE_ID,
        tenant_id: "tenant-1",
        portal_id: "portal-1",
        current_json: {
          venture: {
            startupName: "Sora Health",
          },
        },
        gated_json: {
          venture: {
            oneLiner: "Care coordination for underserved patients.",
          },
        },
      }],
      accelerator_program_context_current: [{
        portal_id: "portal-1",
        tenant_id: "tenant-1",
        founder_id: FOUNDER_ID,
        venture_id: VENTURE_ID,
        current_json: {},
        gated_json: {},
      }],
      accelerator_relationship_context_current: [{
        portal_id: "portal-1",
        tenant_id: "tenant-1",
        founder_id: FOUNDER_ID,
        venture_id: VENTURE_ID,
        current_json: {},
        gated_json: {},
      }],
      accelerator_context_evidence: [],
      accelerator_field_mutations: [],
      accelerator_field_access_gates: [{
        id: "access-gate-1",
        tenant_id: "tenant-1",
        portal_id: "portal-1",
        field_path: "venture.oneLiner",
        aggregate_owner: "venture",
        reason: "policy_blocked_post_hoc",
        metadata_json: {},
        created_at: "2026-05-11T12:00:00.000Z",
        updated_at: "2026-05-11T12:00:00.000Z",
        cleared_at: null,
      }],
    };
    const db = createFakeDb(tables);

    const result = await revokeAcceleratorFieldAccessGate({
      db: db as never,
      tenantId: "tenant-1",
      fieldPath: "venture.oneLiner",
      actorId: "operator-1",
      actorType: "operator",
      reason: "Founder approved publishing this line",
    });

    expect(result.revokedCount).toBe(1);
    expect(result.operations[0]?.restored).toBe(true);
    expect(tables.accelerator_venture_profiles_current[0]?.current_json).toEqual({
      venture: {
        startupName: "Sora Health",
        oneLiner: "Care coordination for underserved patients.",
      },
    });
    expect(tables.accelerator_venture_profiles_current[0]?.gated_json).toEqual({});
    expect(tables.accelerator_field_access_gates[0]).toMatchObject({
      id: "access-gate-1",
      cleared_reason: "Founder approved publishing this line",
      cleared_by_actor_id: "operator-1",
      cleared_by_actor_type: "operator",
    });
    expect(tables.accelerator_context_evidence).toEqual(expect.arrayContaining([
      expect.objectContaining({
        source_kind: "field_gating_revoke",
        portal_id: "portal-1",
        summary: "Previously gated field published back to canonical state.",
      }),
    ]));
    expect(tables.accelerator_field_mutations).toEqual(expect.arrayContaining([
      expect.objectContaining({
        mutation_source: "field_gating_revoke",
        field_path: "venture.oneLiner",
        previous_value_json: null,
        value_json: "Care coordination for underserved patients.",
      }),
    ]));
  });

  it("keeps canonical state stable and avoids duplicate evidence when the same field gate is applied twice", async () => {
    const tables: Tables = {
      accelerator_portal_identity_links: [{
        tenant_id: "tenant-1",
        portal_id: "portal-1",
        portal_slug: "sora-health",
        portal_name: "Sora Health",
        founder_id: FOUNDER_ID,
        venture_id: VENTURE_ID,
      }],
      accelerator_founder_profiles_current: [{
        founder_id: FOUNDER_ID,
        tenant_id: "tenant-1",
        portal_id: "portal-1",
        current_json: {},
        gated_json: {},
      }],
      accelerator_venture_profiles_current: [{
        venture_id: VENTURE_ID,
        tenant_id: "tenant-1",
        portal_id: "portal-1",
        current_json: {
          venture: {
            startupName: "Sora Health",
            oneLiner: "Care coordination for underserved patients.",
          },
        },
        gated_json: {},
      }],
      accelerator_program_context_current: [{
        portal_id: "portal-1",
        tenant_id: "tenant-1",
        founder_id: FOUNDER_ID,
        venture_id: VENTURE_ID,
        current_json: {},
        gated_json: {},
      }],
      accelerator_relationship_context_current: [{
        portal_id: "portal-1",
        tenant_id: "tenant-1",
        founder_id: FOUNDER_ID,
        venture_id: VENTURE_ID,
        current_json: {},
        gated_json: {},
      }],
      accelerator_field_mutations: [{
        id: "mutation-source-1",
        tenant_id: "tenant-1",
        portal_id: "portal-1",
        founder_id: FOUNDER_ID,
        venture_id: VENTURE_ID,
        evidence_id: "evidence-source-1",
        field_path: "venture.oneLiner",
        value_json: "Care coordination for underserved patients.",
        previous_value_json: null,
        mutation_source: "portal_profile_update",
        mutation_status: "applied",
        applied_at: "2026-05-10T09:00:00.000Z",
        created_at: "2026-05-10T09:00:00.000Z",
      }],
      accelerator_context_evidence: [],
      accelerator_field_access_gates: [],
    };
    const db = createFakeDb(tables);

    const first = await applyAcceleratorFieldAccessGate({
      db: db as never,
      tenantId: "tenant-1",
      fieldPath: "venture.oneLiner",
      actorId: "migration-1",
      actorType: "system",
      reason: "policy tightened after publication",
    });
    const stateAfterFirst = JSON.parse(JSON.stringify(tables.accelerator_venture_profiles_current[0]));
    const evidenceCountAfterFirst = tables.accelerator_context_evidence.length;
    const mutationCountAfterFirst = tables.accelerator_field_mutations.length;

    const second = await applyAcceleratorFieldAccessGate({
      db: db as never,
      tenantId: "tenant-1",
      fieldPath: "venture.oneLiner",
      actorId: "migration-1",
      actorType: "system",
      reason: "policy tightened after publication",
    });

    expect(first.gatedCount).toBe(1);
    expect(second.gatedCount).toBe(0);
    expect(tables.accelerator_venture_profiles_current[0]).toEqual(stateAfterFirst);
    expect(tables.accelerator_context_evidence).toHaveLength(evidenceCountAfterFirst);
    expect(tables.accelerator_field_mutations).toHaveLength(mutationCountAfterFirst);
    expect(
      tables.accelerator_context_evidence.filter((row) => row.source_kind === "field_gating_apply"),
    ).toHaveLength(1);
  });

  it("keeps canonical state stable and avoids duplicate evidence when the same field gate is revoked twice", async () => {
    const tables: Tables = {
      accelerator_portal_identity_links: [{
        tenant_id: "tenant-1",
        portal_id: "portal-1",
        portal_slug: "sora-health",
        portal_name: "Sora Health",
        founder_id: FOUNDER_ID,
        venture_id: VENTURE_ID,
      }],
      accelerator_founder_profiles_current: [{
        founder_id: FOUNDER_ID,
        tenant_id: "tenant-1",
        portal_id: "portal-1",
        current_json: {},
        gated_json: {},
      }],
      accelerator_venture_profiles_current: [{
        venture_id: VENTURE_ID,
        tenant_id: "tenant-1",
        portal_id: "portal-1",
        current_json: {
          venture: {
            startupName: "Sora Health",
          },
        },
        gated_json: {
          venture: {
            oneLiner: "Care coordination for underserved patients.",
          },
        },
      }],
      accelerator_program_context_current: [{
        portal_id: "portal-1",
        tenant_id: "tenant-1",
        founder_id: FOUNDER_ID,
        venture_id: VENTURE_ID,
        current_json: {},
        gated_json: {},
      }],
      accelerator_relationship_context_current: [{
        portal_id: "portal-1",
        tenant_id: "tenant-1",
        founder_id: FOUNDER_ID,
        venture_id: VENTURE_ID,
        current_json: {},
        gated_json: {},
      }],
      accelerator_context_evidence: [],
      accelerator_field_mutations: [],
      accelerator_field_access_gates: [{
        id: "access-gate-1",
        tenant_id: "tenant-1",
        portal_id: "portal-1",
        field_path: "venture.oneLiner",
        aggregate_owner: "venture",
        reason: "policy_blocked_post_hoc",
        metadata_json: {},
        created_at: "2026-05-11T12:00:00.000Z",
        updated_at: "2026-05-11T12:00:00.000Z",
        cleared_at: null,
      }],
    };
    const db = createFakeDb(tables);

    const first = await revokeAcceleratorFieldAccessGate({
      db: db as never,
      tenantId: "tenant-1",
      fieldPath: "venture.oneLiner",
      actorId: "operator-1",
      actorType: "operator",
      reason: "Founder approved publishing this line",
    });
    const stateAfterFirst = JSON.parse(JSON.stringify(tables.accelerator_venture_profiles_current[0]));
    const evidenceCountAfterFirst = tables.accelerator_context_evidence.length;
    const mutationCountAfterFirst = tables.accelerator_field_mutations.length;

    const second = await revokeAcceleratorFieldAccessGate({
      db: db as never,
      tenantId: "tenant-1",
      fieldPath: "venture.oneLiner",
      actorId: "operator-1",
      actorType: "operator",
      reason: "Founder approved publishing this line",
    });

    expect(first.revokedCount).toBe(1);
    expect(second.revokedCount).toBe(0);
    expect(tables.accelerator_venture_profiles_current[0]).toEqual(stateAfterFirst);
    expect(tables.accelerator_context_evidence).toHaveLength(evidenceCountAfterFirst);
    expect(tables.accelerator_field_mutations).toHaveLength(mutationCountAfterFirst);
    expect(
      tables.accelerator_context_evidence.filter((row) => row.source_kind === "field_gating_revoke"),
    ).toHaveLength(1);
  });

  it("keeps active field gates enforced during later venture aggregate edits", async () => {
    const tables: Tables = {
      accelerator_founders: [{
        id: FOUNDER_ID,
        tenant_id: "tenant-1",
        primary_portal_id: "portal-1",
        display_name: "Naomi Clarke",
      }],
      accelerator_ventures: [{
        id: VENTURE_ID,
        tenant_id: "tenant-1",
        primary_portal_id: "portal-1",
        display_name: "Sora Health",
      }],
      accelerator_portal_identity_links: [{
        tenant_id: "tenant-1",
        portal_id: "portal-1",
        portal_slug: "sora-health",
        portal_name: "Sora Health",
        founder_id: FOUNDER_ID,
        venture_id: VENTURE_ID,
      }],
      accelerator_founder_profiles_current: [{
        founder_id: FOUNDER_ID,
        tenant_id: "tenant-1",
        portal_id: "portal-1",
        current_json: {},
        gated_json: {},
      }],
      accelerator_venture_profiles_current: [{
        venture_id: VENTURE_ID,
        tenant_id: "tenant-1",
        portal_id: "portal-1",
        current_json: {
          venture: {
            startupName: "Sora Health",
          },
        },
        gated_json: {
          venture: {
            oneLiner: "Original gated line.",
          },
        },
      }],
      accelerator_program_context_current: [{
        portal_id: "portal-1",
        tenant_id: "tenant-1",
        founder_id: FOUNDER_ID,
        venture_id: VENTURE_ID,
        current_json: {},
        gated_json: {},
      }],
      accelerator_relationship_context_current: [{
        portal_id: "portal-1",
        tenant_id: "tenant-1",
        founder_id: FOUNDER_ID,
        venture_id: VENTURE_ID,
        current_json: {},
        gated_json: {},
      }],
      accelerator_field_access_gates: [{
        id: "access-gate-1",
        tenant_id: "tenant-1",
        portal_id: "portal-1",
        field_path: "venture.oneLiner",
        aggregate_owner: "venture",
        reason: "policy_blocked_post_hoc",
        metadata_json: {},
        created_at: "2026-05-11T12:00:00.000Z",
        updated_at: "2026-05-11T12:00:00.000Z",
        cleared_at: null,
      }],
      accelerator_context_evidence: [],
      accelerator_field_mutations: [],
    };
    const db = createFakeDb(tables);

    await patchAcceleratorRecordVentureAggregate({
      db: db as never,
      tenantId: "tenant-1",
      ventureId: VENTURE_ID,
      actorUserId: "operator-1",
      patch: {
        venture: {
          oneLiner: "Attempted published update.",
        },
      },
    });

    expect(tables.accelerator_venture_profiles_current[0]?.current_json).toEqual({
      venture: {
        startupName: "Sora Health",
      },
    });
    expect(tables.accelerator_venture_profiles_current[0]?.gated_json).toEqual({
      venture: {
        oneLiner: "Attempted published update.",
      },
    });
  });

  it("keeps active field access gates enforced during projection syncs", async () => {
    const dataPack = buildBfnSamplePortalDataPack();
    dataPack.startup.oneLiner = "Care coordination for underserved patients.";
    const tables: Tables = {
      accelerator_founders: [],
      accelerator_ventures: [],
      accelerator_founder_venture_roles: [],
      accelerator_portal_identity_links: [],
      accelerator_founder_profiles_current: [],
      accelerator_venture_profiles_current: [],
      accelerator_program_context_current: [],
      accelerator_relationship_context_current: [],
      accelerator_context_evidence: [],
      accelerator_field_mutations: [],
      accelerator_field_access_gates: [{
        id: "access-gate-1",
        tenant_id: "tenant-1",
        portal_id: "portal-1",
        field_path: "venture.oneLiner",
        aggregate_owner: "venture",
        reason: "policy_blocked_post_hoc",
        metadata_json: {},
        created_at: "2026-05-11T12:00:00.000Z",
        updated_at: "2026-05-11T12:00:00.000Z",
        cleared_at: null,
      }],
    };
    const db = createFakeDb(tables);

    await syncAcceleratorRecordFromPortalSnapshot({
      db: db as never,
      tenantId: "tenant-1",
      portalId: "portal-1",
      portalSlug: "sora-health",
      portalName: "Sora Health",
      dataPack,
      source: "projection_refresh",
      writeAudit: false,
    });

    expect((tables.accelerator_venture_profiles_current[0]?.current_json as Record<string, unknown>)?.venture).toEqual(expect.not.objectContaining({
      oneLiner: "Care coordination for underserved patients.",
    }));
    expect((tables.accelerator_venture_profiles_current[0]?.gated_json as Record<string, unknown>)?.venture).toEqual(expect.objectContaining({
      oneLiner: "Care coordination for underserved patients.",
    }));
  });
});
