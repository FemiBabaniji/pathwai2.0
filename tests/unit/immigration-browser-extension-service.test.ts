import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  ensureImmigrationWorkspaceSeedForPortalMock,
  loadSmartIntakeBankWorkspaceMock,
  searchImmigrationDocumentContextChunksMock,
  generateJsonCompletionMock,
} = vi.hoisted(() => ({
  ensureImmigrationWorkspaceSeedForPortalMock: vi.fn().mockResolvedValue(undefined),
  loadSmartIntakeBankWorkspaceMock: vi.fn(),
  searchImmigrationDocumentContextChunksMock: vi.fn(),
  generateJsonCompletionMock: vi.fn(),
}));

vi.mock("@/lib/immigration/workspace/service", () => ({
  ensureImmigrationWorkspaceSeedForPortal: ensureImmigrationWorkspaceSeedForPortalMock,
}));

vi.mock("@/lib/immigration/smart-intakes/bank-service", () => ({
  loadSmartIntakeBankWorkspace: loadSmartIntakeBankWorkspaceMock,
}));

vi.mock("@/lib/immigration/document-context", () => ({
  searchImmigrationDocumentContextChunks: searchImmigrationDocumentContextChunksMock,
}));

vi.mock("@/lib/ai/client", () => ({
  generateJsonCompletion: generateJsonCompletionMock,
}));

import { sha256Hex } from "@/lib/security/webhook-signatures";
import {
  buildFieldContextFingerprint,
  buildNearbyTextHash,
  buildOptionSignature,
} from "@/lib/immigration/browser-extension/registry";
import {
  completeImmigrationBrowserExtensionPairing,
  confirmImmigrationBrowserExtensionFields,
  loadImmigrationBrowserExtensionSessionContext,
  recordImmigrationBrowserExtensionFillEvent,
  resolveImmigrationBrowserExtensionPage,
  startImmigrationBrowserExtensionPairing,
} from "@/lib/immigration/browser-extension/service";
import type {
  IrccFieldKind,
  IrccPageFieldSnapshot,
  IrccPageSnapshot,
} from "@/lib/immigration/browser-extension/types";

type QueryFilter = (row: Record<string, unknown>) => boolean;

class FakeQuery {
  private readonly filters: QueryFilter[] = [];
  private readonly sorts: Array<{ column: string; ascending: boolean }> = [];
  private action: "select" | "update" | "insert" = "select";
  private patch: Record<string, unknown> | null = null;
  private insertPayload: Record<string, unknown>[] = [];

  constructor(
    private readonly tableName: string,
    private readonly tables: Record<string, Record<string, unknown>[]>,
  ) {}

  select() {
    this.action = "select";
    return this;
  }

  insert(payload: Record<string, unknown> | Record<string, unknown>[]) {
    this.action = "insert";
    this.insertPayload = Array.isArray(payload) ? payload : [payload];
    return this;
  }

  update(patch: Record<string, unknown>) {
    this.action = "update";
    this.patch = patch;
    return this;
  }

  eq(column: string, value: unknown) {
    this.filters.push((row) => row[column] === value);
    return this;
  }

  is(column: string, value: unknown) {
    this.filters.push((row) => row[column] === value);
    return this;
  }

  in(column: string, values: readonly unknown[]) {
    const allowed = new Set(values);
    this.filters.push((row) => allowed.has(row[column]));
    return this;
  }

  order(column: string, options?: { ascending?: boolean }) {
    this.sorts.push({ column, ascending: options?.ascending !== false });
    return this;
  }

  async maybeSingle() {
    const rows = this.getRows();
    return {
      data: rows[0] ?? null,
      error: null,
    };
  }

  then(resolve: (value: { data: Record<string, unknown>[]; error: null }) => unknown) {
    resolve(this.execute());
  }

  private getRows() {
    const rows = [...(this.tables[this.tableName] ?? [])].filter((row) => this.filters.every((filter) => filter(row)));
    this.sorts.forEach((sort) => {
      rows.sort((left, right) => {
        const leftValue = left[sort.column];
        const rightValue = right[sort.column];
        if (leftValue === rightValue) {
          return 0;
        }
        if (leftValue == null) {
          return sort.ascending ? -1 : 1;
        }
        if (rightValue == null) {
          return sort.ascending ? 1 : -1;
        }
        const comparison = String(leftValue).localeCompare(String(rightValue));
        return sort.ascending ? comparison : -comparison;
      });
    });
    return rows;
  }

  private execute() {
    if (this.action === "insert") {
      const table = this.tables[this.tableName] ?? [];
      this.insertPayload.forEach((row, index) => {
        table.push({
          id: row.id ?? `${this.tableName}-${table.length + index + 1}`,
          ...row,
        });
      });
      this.tables[this.tableName] = table;
      return { data: this.insertPayload, error: null };
    }

    if (this.action === "update") {
      const rows = this.getRows();
      rows.forEach((row) => {
        Object.assign(row, this.patch ?? {});
      });
      return { data: rows, error: null };
    }

    return {
      data: this.getRows(),
      error: null,
    };
  }
}

class BrokenQuery {
  constructor(private readonly error: Error) {}

  select() {
    return this;
  }

  insert() {
    return this;
  }

  update() {
    return this;
  }

  eq() {
    return this;
  }

  is() {
    return this;
  }

  in() {
    return this;
  }

  order() {
    return this;
  }

  async maybeSingle() {
    return {
      data: null,
      error: {
        message: this.error.message,
      },
    };
  }

  then(_resolve: unknown, reject?: (reason: Error) => unknown) {
    reject?.(this.error);
  }
}

function createFakeDb(
  tables: Record<string, Record<string, unknown>[]>,
  options?: { brokenTables?: readonly string[] },
) {
  const brokenTables = new Set(options?.brokenTables ?? []);
  return {
    tables,
    from(tableName: string) {
      if (brokenTables.has(tableName)) {
        return new BrokenQuery(new TypeError("fetch failed"));
      }
      return new FakeQuery(tableName, tables);
    },
  };
}

function buildCanonicalRecord(args: {
  id: string;
  matterId?: string;
  personId?: string | null;
  canonicalPath: string;
  answer: unknown;
  sourceKind?: "questionnaire_submission" | "consultant_override";
  confirmationState?: "confirmed_by_client" | "confirmed_by_rcic";
}) {
  return {
    id: args.id,
    matter_id: args.matterId ?? "matter-1",
    person_id: args.personId ?? null,
    request_id: null,
    source_submission_id: null,
    source_document_id: null,
    source_key: args.id,
    source_kind: args.sourceKind ?? "questionnaire_submission",
    question_id: null,
    canonical_path: args.canonicalPath,
    answer_json: args.answer,
    confirmation_state: args.confirmationState ?? "confirmed_by_client",
    extracted_confidence: null,
    metadata: {},
    created_at: "2026-05-08T10:00:00.000Z",
    updated_at: "2026-05-08T10:00:00.000Z",
  };
}

function buildField(args: {
  fieldKey: string;
  label: string;
  kind: IrccFieldKind;
  options?: Array<{ value: string; text: string }>;
}) : IrccPageFieldSnapshot {
  const nearby = [args.label];
  const options = args.options ?? [];
  return {
    fieldKey: args.fieldKey,
    label: args.label,
    normalizedLabel: args.label.toLowerCase(),
    kind: args.kind,
    locator: { selector: `[name="${args.fieldKey}"]`, selectorType: "css" },
    section: "Family member profile",
    nearby,
    nearbyTextHash: buildNearbyTextHash(nearby),
    optionSignature: buildOptionSignature(options),
    maxLength: null,
    options,
    isRequired: true,
    present: true,
    isBlank: true,
    currentValue: null,
  };
}

function buildPageSnapshot(fields: readonly IrccPageFieldSnapshot[]): IrccPageSnapshot {
  return {
    pageUrl: "https://onlineservices-servicesenligne.cic.gc.ca/express-entry/family-member/profile",
    pageTitle: "Family member profile",
    pageSignature: "ircc::family-member-profile",
    pageContentHash: "content-hash-1",
    hostAllowed: true,
    headings: ["Family member profile"],
    fields,
  };
}

function buildScopedPageSignature(pageSignature: string, field: IrccPageFieldSnapshot) {
  return `${pageSignature}::${buildFieldContextFingerprint({
    kind: field.kind,
    nearbyTextHash: field.nearbyTextHash,
    optionSignature: field.optionSignature,
  })}`;
}

describe("immigration browser extension service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    loadSmartIntakeBankWorkspaceMock.mockResolvedValue({
      questions: [
        { canonicalIdentifier: "spouse.full_name", prompt: "Full name", inputType: "text", options: [] },
        { canonicalIdentifier: "spouse.country_of_birth", prompt: "Country of birth", inputType: "select", options: [] },
        { canonicalIdentifier: "matter.ircc_extension_acknowledged", prompt: "Declaration accepted", inputType: "boolean", options: [] },
      ],
    });
    searchImmigrationDocumentContextChunksMock.mockResolvedValue([]);
    generateJsonCompletionMock.mockRejectedValue(new Error("AI disabled for deterministic unit test"));
  });

  it("starts a case-bound pairing session and revokes the prior active session", async () => {
    const db = createFakeDb({
      immigration_matters: [{
        id: "matter-1",
        portal_id: "portal-1",
        tenant_id: "tenant-1",
      }],
      immigration_browser_extension_sessions: [{
        id: "session-old",
        tenant_id: "tenant-1",
        portal_id: "portal-1",
        matter_id: "matter-1",
        connected_output_id: null,
        session_token_hash: "old-token",
        session_expires_at: "2026-05-15T12:00:00.000Z",
        revoked_at: null,
      }],
    });

    const result = await startImmigrationBrowserExtensionPairing({
      db: db as never,
      portalId: "portal-1",
      tenantId: "tenant-1",
      actorUserId: "user-1",
      actorLabel: "consultant@example.com",
      now: new Date("2026-05-08T12:00:00.000Z"),
      pairingCode: "PAIR1234",
    });

    expect(result).toMatchObject({
      pairingCode: "PAIR1234",
      pairingExpiresAt: "2026-05-08T12:10:00.000Z",
    });
    expect(db.tables.immigration_browser_extension_sessions).toHaveLength(2);
    expect(db.tables.immigration_browser_extension_sessions[0]?.revoked_at).toBe("2026-05-08T12:00:00.000Z");
    expect(db.tables.immigration_browser_extension_sessions[1]?.connected_output_id).toBeNull();
  });

  it("completes pairing and returns a case-scoped extension context", async () => {
    const db = createFakeDb({
      immigration_browser_extension_sessions: [{
        id: "session-1",
        tenant_id: "tenant-1",
        portal_id: "portal-1",
        matter_id: "matter-1",
        connected_output_id: null,
        pairing_code_hash: sha256Hex("PAIR1234"),
        pairing_expires_at: "2026-05-08T12:10:00.000Z",
        revoked_at: null,
        metadata: {},
        paired_by_user_id: "user-1",
      }],
      immigration_matters: [{
        id: "matter-1",
        portal_id: "portal-1",
        tenant_id: "tenant-1",
        display_name: "Priya Singh Immigration Workspace",
        pathway: "Express Entry",
        stream: "Federal Skilled Worker",
        file_number: "EE-1",
      }],
      immigration_people: [{
        id: "person-principal",
        matter_id: "matter-1",
        display_name: "Priya Singh",
        role_key: "principal_applicant",
        relationship_label: "Principal applicant",
        is_primary_contact: true,
        accompanying: true,
      }],
      immigration_activity_events: [],
    });

    const result = await completeImmigrationBrowserExtensionPairing({
      db: db as never,
      pairingCode: "PAIR1234",
      sessionToken: "session-token",
      now: new Date("2026-05-08T12:00:00.000Z"),
    });

    expect(result.sessionToken).toBe("session-token");
    expect(result.context.caseSummary.displayName).toBe("Priya Singh Immigration Workspace");
    expect(result.context.defaultPersonId).toBe("person-principal");
    expect(db.tables.immigration_activity_events).toHaveLength(1);
    expect(db.tables.immigration_activity_events[0]?.event_type).toBe("browser_extension_paired");
  });

  it("accepts pairing codes pasted from the formatted portal display", async () => {
    const db = createFakeDb({
      immigration_browser_extension_sessions: [{
        id: "session-1",
        tenant_id: "tenant-1",
        portal_id: "portal-1",
        matter_id: "matter-1",
        connected_output_id: null,
        pairing_code_hash: sha256Hex("PAIR1234"),
        pairing_expires_at: "2026-05-08T12:10:00.000Z",
        revoked_at: null,
        metadata: {},
        paired_by_user_id: "user-1",
      }],
      immigration_matters: [{
        id: "matter-1",
        portal_id: "portal-1",
        tenant_id: "tenant-1",
        display_name: "Priya Singh Immigration Workspace",
        pathway: "Express Entry",
        stream: "Federal Skilled Worker",
        file_number: "EE-1",
      }],
      immigration_people: [{
        id: "person-principal",
        matter_id: "matter-1",
        display_name: "Priya Singh",
        role_key: "principal_applicant",
        relationship_label: "Principal applicant",
        is_primary_contact: true,
        accompanying: true,
      }],
      immigration_activity_events: [],
    });

    const result = await completeImmigrationBrowserExtensionPairing({
      db: db as never,
      pairingCode: "PAIR 1234",
      sessionToken: "session-token",
      now: new Date("2026-05-08T12:00:00.000Z"),
    });

    expect(result.sessionToken).toBe("session-token");
    expect(result.context.defaultPersonId).toBe("person-principal");
  });

  it("rejects invalid extension session tokens", async () => {
    const db = createFakeDb({
      immigration_browser_extension_sessions: [],
    });

    await expect(loadImmigrationBrowserExtensionSessionContext({
      db: db as never,
      sessionToken: "missing-token",
      now: new Date("2026-05-08T12:00:00.000Z"),
    })).rejects.toThrow("Invalid browser extension session.");
  });

  it("resolves suggestions for the selected person, supports matter fallback, and avoids leaking another person's answers", async () => {
    const familyNameField = buildField({ fieldKey: "familyName", label: "Family name", kind: "text" });
    const givenNamesField = buildField({ fieldKey: "givenNames", label: "Given names", kind: "text" });
    const countryField = buildField({
      fieldKey: "countryOfBirth",
      label: "Country of birth",
      kind: "select",
      options: [
        { value: "India", text: "India" },
        { value: "Canada", text: "Canada" },
      ],
    });
    const declarationField = buildField({ fieldKey: "declarationAccepted", label: "Declaration accepted", kind: "checkbox" });
    const page = buildPageSnapshot([familyNameField, givenNamesField, countryField, declarationField]);

    const db = createFakeDb({
      immigration_browser_extension_sessions: [{
        id: "session-1",
        tenant_id: "tenant-1",
        portal_id: "portal-1",
        matter_id: "matter-1",
        connected_output_id: null,
        session_token_hash: sha256Hex("session-token"),
        session_expires_at: "2026-05-15T12:00:00.000Z",
        revoked_at: null,
        metadata: {},
        paired_by_user_id: "user-1",
      }],
      immigration_matters: [{
        id: "matter-1",
        portal_id: "portal-1",
        tenant_id: "tenant-1",
        display_name: "Priya Singh Immigration Workspace",
        pathway: "Express Entry",
        stream: "Federal Skilled Worker",
        file_number: null,
      }],
      immigration_people: [
        {
          id: "person-principal",
          matter_id: "matter-1",
          display_name: "Priya Singh",
          role_key: "principal_applicant",
          relationship_label: "Principal applicant",
          is_primary_contact: true,
          accompanying: true,
        },
        {
          id: "person-spouse",
          matter_id: "matter-1",
          display_name: "Amit Singh",
          role_key: "spouse",
          relationship_label: "Spouse",
          is_primary_contact: false,
          accompanying: true,
        },
        {
          id: "person-child",
          matter_id: "matter-1",
          display_name: "Kabir Singh",
          role_key: "child",
          relationship_label: "Child",
          is_primary_contact: false,
          accompanying: false,
        },
      ],
      immigration_canonical_answers: [
        buildCanonicalRecord({ id: "principal-name", personId: "person-principal", canonicalPath: "client.full_name", answer: "Priya Singh" }),
        buildCanonicalRecord({ id: "spouse-name", personId: "person-spouse", canonicalPath: "spouse.full_name", answer: "Amit Singh" }),
        buildCanonicalRecord({ id: "spouse-country", personId: "person-spouse", canonicalPath: "spouse.country_of_birth", answer: "India" }),
        buildCanonicalRecord({ id: "child-name", personId: "person-child", canonicalPath: "child.full_name", answer: "Kabir Singh" }),
        buildCanonicalRecord({ id: "child-country", personId: "person-child", canonicalPath: "child.country_of_birth", answer: "India" }),
        buildCanonicalRecord({
          id: "matter-ack",
          personId: null,
          canonicalPath: "matter.ircc_extension_acknowledged",
          answer: "yes",
          sourceKind: "consultant_override",
          confirmationState: "confirmed_by_rcic",
        }),
      ],
      immigration_portal_assist_label_mappings: [
        {
          id: "map-family-name",
          tenant_id: "tenant-1",
          portal_key: "browser_extension_ircc",
          normalized_label: "family name",
          page_signature: buildScopedPageSignature(page.pageSignature, familyNameField),
          canonical_path: "spouse.full_name",
          confidence: 0.96,
          source_kind: "accepted_suggestion",
          mapping_json: {},
          acceptance_count: 3,
        },
        {
          id: "map-given-names",
          tenant_id: "tenant-1",
          portal_key: "browser_extension_ircc",
          normalized_label: "given names",
          page_signature: buildScopedPageSignature(page.pageSignature, givenNamesField),
          canonical_path: "spouse.full_name",
          confidence: 0.95,
          source_kind: "accepted_suggestion",
          mapping_json: {},
          acceptance_count: 3,
        },
        {
          id: "map-country",
          tenant_id: "tenant-1",
          portal_key: "browser_extension_ircc",
          normalized_label: "country of birth",
          page_signature: buildScopedPageSignature(page.pageSignature, countryField),
          canonical_path: "spouse.country_of_birth",
          confidence: 0.93,
          source_kind: "accepted_suggestion",
          mapping_json: {},
          acceptance_count: 2,
        },
        {
          id: "map-declaration",
          tenant_id: "tenant-1",
          portal_key: "browser_extension_ircc",
          normalized_label: "declaration accepted",
          page_signature: buildScopedPageSignature(page.pageSignature, declarationField),
          canonical_path: "matter.ircc_extension_acknowledged",
          confidence: 0.99,
          source_kind: "accepted_suggestion",
          mapping_json: {},
          acceptance_count: 2,
        },
      ],
      immigration_activity_events: [],
    });

    const result = await resolveImmigrationBrowserExtensionPage({
      db: db as never,
      sessionToken: "session-token",
      request: {
        personId: "person-child",
        page,
      },
      now: new Date("2026-05-08T12:00:00.000Z"),
    });

    expect(result.fillReadyCount).toBe(4);
    expect(result.suggestions.familyName?.displayValue).toBe("Singh");
    expect(result.suggestions.givenNames?.displayValue).toBe("Kabir");
    expect(result.suggestions.countryOfBirth?.displayValue).toBe("India");
    expect(result.suggestions.declarationAccepted?.value).toBe(true);
    expect(result.suggestions.familyName?.sourceCanonicalPath).toBe("child.full_name");
    expect(result.suggestions.declarationAccepted?.usedMatterFallback).toBe(true);
    expect(searchImmigrationDocumentContextChunksMock).toHaveBeenCalledWith(expect.objectContaining({
      matterId: "matter-1",
      personId: "person-child",
      includeMatterWide: true,
    }));
    expect(db.tables.immigration_activity_events.at(-1)?.event_type).toBe("browser_extension_previewed");
  });

  it("degrades to unresolved suggestions when page resolution cannot complete", async () => {
    const familyNameField = buildField({ fieldKey: "familyName", label: "Family name", kind: "text" });
    const countryField = buildField({
      fieldKey: "countryOfBirth",
      label: "Country of birth",
      kind: "select",
      options: [
        { value: "India", text: "India" },
        { value: "Canada", text: "Canada" },
      ],
    });
    const page = buildPageSnapshot([familyNameField, countryField]);

    const db = createFakeDb({
      immigration_browser_extension_sessions: [{
        id: "session-1",
        tenant_id: "tenant-1",
        portal_id: "portal-1",
        matter_id: "matter-1",
        connected_output_id: null,
        session_token_hash: sha256Hex("session-token"),
        session_expires_at: "2026-05-15T12:00:00.000Z",
        revoked_at: null,
        metadata: {},
        paired_by_user_id: "user-1",
      }],
      immigration_matters: [],
      immigration_people: [{
        id: "person-child",
        matter_id: "matter-1",
        display_name: "Kabir Singh",
        role_key: "child",
        relationship_label: "Child",
        is_primary_contact: false,
        accompanying: false,
      }],
      immigration_canonical_answers: [],
      immigration_portal_assist_label_mappings: [],
      immigration_activity_events: [],
    });

    const result = await resolveImmigrationBrowserExtensionPage({
      db: db as never,
      sessionToken: "session-token",
      request: {
        personId: "person-child",
        page,
      },
      now: new Date("2026-05-08T12:00:00.000Z"),
    });

    expect(result.fillReadyCount).toBe(0);
    expect(result.suggestOnlyCount).toBe(0);
    expect(result.unresolvedCount).toBe(2);
    expect(result.orderedFieldKeys).toEqual(["familyName", "countryOfBirth"]);
    expect(result.suggestions.familyName?.status).toBe("unresolved");
    expect(result.suggestions.familyName?.reason).toBeTruthy();
    expect(db.tables.immigration_activity_events.at(-1)?.event_type).toBe("browser_extension_previewed");
  });

  it("batches learned label mapping lookups for large IRCC pages", async () => {
    const fields = Array.from({ length: 15 }, (_, index) => buildField({
      fieldKey: `field-${index}`,
      label: `Field ${index + 1}`,
      kind: "text",
    }));
    const page = buildPageSnapshot(fields);

    const baseDb = createFakeDb({
      immigration_browser_extension_sessions: [{
        id: "session-1",
        tenant_id: "tenant-1",
        portal_id: "portal-1",
        matter_id: "matter-1",
        connected_output_id: null,
        session_token_hash: sha256Hex("session-token"),
        session_expires_at: "2026-05-15T12:00:00.000Z",
        revoked_at: null,
        metadata: {},
        paired_by_user_id: "user-1",
      }],
      immigration_matters: [],
      immigration_people: [{
        id: "person-child",
        matter_id: "matter-1",
        display_name: "Kabir Singh",
        role_key: "child",
        relationship_label: "Child",
        is_primary_contact: false,
        accompanying: false,
      }],
      immigration_canonical_answers: [],
      immigration_portal_assist_label_mappings: [],
      immigration_activity_events: [],
    });

    const pageSignatureBatchSizes: number[] = [];
    const db = {
      tables: baseDb.tables,
      from(tableName: string) {
        const query = baseDb.from(tableName) as FakeQuery;
        if (tableName !== "immigration_portal_assist_label_mappings") {
          return query;
        }

        let pageSignatureBatchSize = 0;
        const originalIn = query.in.bind(query);
        query.in = ((column: string, values: readonly unknown[]) => {
          if (column === "page_signature") {
            pageSignatureBatchSize = values.length;
          }
          return originalIn(column, values);
        }) as typeof query.in;

        const originalThen = query.then.bind(query);
        query.then = ((resolve: (value: { data: Record<string, unknown>[]; error: null }) => unknown) => {
          pageSignatureBatchSizes.push(pageSignatureBatchSize);
          return originalThen(resolve);
        }) as typeof query.then;

        return query;
      },
    };

    const result = await resolveImmigrationBrowserExtensionPage({
      db: db as never,
      sessionToken: "session-token",
      request: {
        personId: "person-child",
        page,
      },
      now: new Date("2026-05-08T12:00:00.000Z"),
    });

    expect(result.unresolvedCount).toBe(15);
    expect(pageSignatureBatchSizes.length).toBeGreaterThan(1);
    expect(Math.max(...pageSignatureBatchSizes)).toBeLessThanOrEqual(12);
  });

  it("falls back to seeded metadata when canonical-answer loading fails", async () => {
    loadSmartIntakeBankWorkspaceMock.mockResolvedValueOnce({
      questions: [
        { canonicalIdentifier: "client.family_name", prompt: "What is your family name?", inputType: "text", options: [] },
        { canonicalIdentifier: "client.given_names", prompt: "What are your given names?", inputType: "text", options: [] },
        { canonicalIdentifier: "client.sex", prompt: "What is your sex?", inputType: "select", options: [{ id: "male", label: "Male" }, { id: "female", label: "Female" }] },
        { canonicalIdentifier: "client.passport_number", prompt: "What is your current passport number?", inputType: "text", options: [] },
        { canonicalIdentifier: "client.country_of_citizenship", prompt: "What is your country of citizenship?", inputType: "select", options: [{ id: "Nigeria", label: "Nigeria" }] },
        { canonicalIdentifier: "client.preferred_correspondence_language", prompt: "Which language should IRCC use when corresponding with you?", inputType: "select", options: [{ id: "English", label: "English" }] },
        { canonicalIdentifier: "client.phone_primary", prompt: "What is your primary phone number?", inputType: "text", options: [] },
        { canonicalIdentifier: "client.email", prompt: "What email address should we use for this application?", inputType: "text", options: [] },
        { canonicalIdentifier: "client.family_size", prompt: "How many family members does this person have?", inputType: "select", options: [{ id: "4", label: "4" }] },
      ],
    });

    const familyNameField = buildField({ fieldKey: "familyName", label: "Last name(s)", kind: "text" });
    const givenNamesField = buildField({ fieldKey: "givenNames", label: "First name(s)", kind: "text" });
    const genderField = buildField({
      fieldKey: "gender",
      label: "Gender",
      kind: "select",
      options: [
        { value: "Female", text: "Female" },
        { value: "Male", text: "Male" },
      ],
    });
    const passportField = buildField({ fieldKey: "passportNumber", label: "Document Number (exactly as shown on the document)", kind: "text" });
    const citizenshipField = buildField({
      fieldKey: "citizenshipOne",
      label: "Country(ies) of citizenship - entry 1",
      kind: "select",
      options: [{ value: "Nigeria", text: "Nigeria" }],
    });
    const languageField = buildField({
      fieldKey: "languageOfCorrespondence",
      label: "Language of correspondence",
      kind: "select",
      options: [{ value: "English", text: "English" }],
    });
    const phoneField = buildField({ fieldKey: "phoneNumber", label: "Telephone number", kind: "text" });
    const emailField = buildField({ fieldKey: "emailAddress", label: "Email address", kind: "text" });
    const familySizeField = buildField({
      fieldKey: "familyMemberCount",
      label: "How many family members does this person have?",
      kind: "select",
      options: [{ value: "4", text: "4" }],
    });
    const page = buildPageSnapshot([
      familyNameField,
      givenNamesField,
      genderField,
      passportField,
      citizenshipField,
      languageField,
      phoneField,
      emailField,
      familySizeField,
    ]);

    const db = createFakeDb({
      immigration_browser_extension_sessions: [{
        id: "session-1",
        tenant_id: "tenant-1",
        portal_id: "portal-1",
        matter_id: "matter-1",
        connected_output_id: null,
        session_token_hash: sha256Hex("session-token"),
        session_expires_at: "2026-05-15T12:00:00.000Z",
        revoked_at: null,
        metadata: {},
        paired_by_user_id: "user-1",
      }],
      immigration_matters: [{
        id: "matter-1",
        portal_id: "portal-1",
        tenant_id: "tenant-1",
        display_name: "Chinedu Okafor Immigration Workspace",
        pathway: "Express Entry",
        stream: "Federal Skilled Worker",
        file_number: "EE-8841",
        client_name: "Chinedu Okafor",
        metadata: {
          canonicalSeed: {
            applicationFeePaid: "yes",
          },
        },
      }],
      immigration_people: [{
        id: "person-principal",
        matter_id: "matter-1",
        display_name: "Chinedu Okafor",
        role_key: "principal_applicant",
        relationship_label: "Principal applicant",
        is_primary_contact: true,
        accompanying: true,
        email: "chinedu.okafor@example.com",
        citizenship: "Nigeria",
        date_of_birth: "1989-11-08",
        metadata: {
          canonicalSeed: {
            sex: "male",
            passportNumber: "A1234567",
            preferredCorrespondenceLanguage: "english",
            phonePrimary: "+234 803 555 0148",
            familySize: "4",
          },
        },
      }],
      immigration_canonical_answers: [],
      immigration_portal_assist_label_mappings: [],
      immigration_activity_events: [],
    }, {
      brokenTables: ["immigration_canonical_answers"],
    });

    const result = await Promise.race([
      resolveImmigrationBrowserExtensionPage({
        db: db as never,
        sessionToken: "session-token",
        request: {
          personId: "person-principal",
          page,
        },
        now: new Date("2026-05-08T12:00:00.000Z"),
      }),
      new Promise<never>((_, reject) => {
        setTimeout(() => reject(new Error("Timed out resolving seeded metadata fallback.")), 2000);
      }),
    ]);

    expect(result.fillReadyCount).toBe(9);
    expect(result.suggestions.familyName?.displayValue).toBe("Okafor");
    expect(result.suggestions.givenNames?.displayValue).toBe("Chinedu");
    expect(result.suggestions.gender?.displayValue).toBe("Male");
    expect(result.suggestions.passportNumber?.displayValue).toBe("A1234567");
    expect(result.suggestions.citizenshipOne?.displayValue).toBe("Nigeria");
    expect(result.suggestions.languageOfCorrespondence?.displayValue).toBe("English");
    expect(result.suggestions.phoneNumber?.displayValue).toBe("+234 803 555 0148");
    expect(result.suggestions.emailAddress?.displayValue).toBe("chinedu.okafor@example.com");
    expect(result.suggestions.familyMemberCount?.value).toBe("4");
  });

  it("records confirmations and creates learned browser-extension mappings", async () => {
    const familyNameField = buildField({ fieldKey: "familyName", label: "Family name", kind: "text" });
    const pageSignature = "ircc::family-member-profile";
    const db = createFakeDb({
      immigration_browser_extension_sessions: [{
        id: "session-1",
        tenant_id: "tenant-1",
        portal_id: "portal-1",
        matter_id: "matter-1",
        connected_output_id: null,
        session_token_hash: sha256Hex("session-token"),
        session_expires_at: "2026-05-15T12:00:00.000Z",
        revoked_at: null,
        metadata: {},
        paired_by_user_id: "user-1",
      }],
      immigration_people: [{
        id: "person-child",
        matter_id: "matter-1",
        display_name: "Kabir Singh",
        role_key: "child",
        relationship_label: "Child",
        is_primary_contact: false,
        accompanying: false,
      }],
      immigration_portal_assist_label_mappings: [],
      immigration_portal_assist_audit_events: [],
    });

    const result = await confirmImmigrationBrowserExtensionFields({
      db: db as never,
      sessionToken: "session-token",
      request: {
        personId: "person-child",
        pageUrl: "https://onlineservices-servicesenligne.cic.gc.ca/express-entry/family-member/profile",
        pageSignature,
        confirmations: [{
          fieldKey: "familyName",
          label: "Family name",
          fieldKind: familyNameField.kind,
          normalizedLabel: "family name",
          nearbyTextHash: familyNameField.nearbyTextHash,
          optionSignature: familyNameField.optionSignature,
          canonicalPath: "child.full_name",
          acceptedValue: "Singh",
          confidence: 0.94,
          modification: "accepted",
          evidence: [],
        }],
      },
      now: new Date("2026-05-08T12:00:00.000Z"),
    });

    expect(result).toMatchObject({ ok: true, confirmedCount: 1 });
    expect(db.tables.immigration_portal_assist_audit_events).toHaveLength(1);
    expect(db.tables.immigration_portal_assist_label_mappings).toHaveLength(1);
    expect(db.tables.immigration_portal_assist_label_mappings[0]?.page_signature).toBe(
      buildScopedPageSignature(pageSignature, familyNameField),
    );
    expect(db.tables.immigration_portal_assist_label_mappings[0]?.canonical_path).toBe("child.full_name");
  });

  it("records fill events for the active case member", async () => {
    const db = createFakeDb({
      immigration_browser_extension_sessions: [{
        id: "session-1",
        tenant_id: "tenant-1",
        portal_id: "portal-1",
        matter_id: "matter-1",
        connected_output_id: null,
        session_token_hash: sha256Hex("session-token"),
        session_expires_at: "2026-05-15T12:00:00.000Z",
        revoked_at: null,
        metadata: {},
        paired_by_user_id: "user-1",
      }],
      immigration_activity_events: [],
    });

    const result = await recordImmigrationBrowserExtensionFillEvent({
      db: db as never,
      sessionToken: "session-token",
      request: {
        personId: "person-child",
        pageUrl: "https://onlineservices-servicesenligne.cic.gc.ca/express-entry/family-member/profile",
        pageSignature: "ircc::family-member-profile",
        eventType: "filled",
        attemptedCount: 4,
        filledCount: 4,
        skippedCount: 0,
        failedCount: 0,
      },
      now: new Date("2026-05-08T12:00:00.000Z"),
    });

    expect(result).toMatchObject({ ok: true });
    expect(db.tables.immigration_activity_events).toHaveLength(1);
    expect(db.tables.immigration_activity_events[0]?.event_type).toBe("browser_extension_filled");
    expect(db.tables.immigration_activity_events[0]?.person_id).toBe("person-child");
  });
});
