import { describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createSupabaseMock, findRpcCall } from "../helpers/supabase";
import { createTextBundleFile } from "@/lib/documents/binary";
import { generateDocument } from "@/lib/documents/generator";
import { createStaticPdfEngine } from "@/lib/documents/providers/static-pdf";
import { managementAgreementTemplate, type ManagementAgreementPayload } from "@/lib/documents/templates/management-agreement";
import { getTemplate, listTemplates } from "@/lib/documents/registry";
import { buildStoragePath } from "@/lib/documents/storage";
import type { DocumentEngine, DocumentStorage, DocumentTemplate } from "@/lib/documents/types";

const TENANT_ID = "00000000-0000-0000-0000-000000000123";

const SAMPLE_PAYLOAD: ManagementAgreementPayload = {
  agreementNumber: "MA-2026-0001",
  effectiveDate: "2026-05-01",
  termMonths: 24,
  operator: {
    legalName: "Santiago Hospitality Inc.",
    address: "100 Bay St, Toronto, ON",
    contactEmail: "ops@example.invalid",
  },
  owner: {
    legalName: "Fife Holdings Ltd.",
    address: "200 Princes St, Edinburgh",
    contactEmail: "owner@example.invalid",
  },
  property: {
    label: "Fife Apartment",
    address: "10 Castle View, Fife KY16",
    bedrooms: 2,
    pmsListingId: "HOSTAWAY-12345",
  },
  commercials: {
    managementFeePercent: 0.18,
    minimumMonthlyFeeMajor: 1500,
    currency: "CAD",
    payoutCadence: "monthly",
  },
  jurisdictionLabel: "CA-ON",
};

function buildMockStorage(): { storage: DocumentStorage; uploads: Array<{ tenantId: string; templateId: string; bucket: string; path: string }> } {
  const uploads: Array<{ tenantId: string; templateId: string; bucket: string; path: string }> = [];
  const storage: DocumentStorage = {
    async upload({ tenantId, templateId, binary }) {
      const path = buildStoragePath({ tenantId, templateId, contentHash: binary.contentHash });
      const bucket = "documents";
      uploads.push({ tenantId, templateId, bucket, path });
      return { bucket, path };
    },
    async signedUrl({ bucket, path }) {
      return `https://storage.example.invalid/${bucket}/${path}?token=abc`;
    },
  };
  return { storage, uploads };
}

describe("documents: registry", () => {
  it("registers the management agreement template", () => {
    const tpl = getTemplate("hospitality-management-agreement");
    expect(tpl).not.toBeNull();
    expect(tpl?.version).toMatch(/^v\d/);
  });

  it("returns null for unknown template", () => {
    expect(getTemplate("nope")).toBeNull();
  });

  it("lists registered templates", () => {
    const list = listTemplates();
    expect(list.find((t) => t.id === "hospitality-management-agreement")).toBeTruthy();
  });
});

describe("documents: management-agreement template", () => {
  it("renders all party + property + commercials fields", () => {
    const html = managementAgreementTemplate.render(SAMPLE_PAYLOAD);
    expect(html).toContain("MA-2026-0001");
    expect(html).toContain("Santiago Hospitality Inc.");
    expect(html).toContain("Fife Holdings Ltd.");
    expect(html).toContain("Fife Apartment");
    expect(html).toContain("HOSTAWAY-12345");
    expect(html).toContain("18.00%");
    expect(html).toContain("CA-ON");
  });

  it("escapes HTML entities in user-supplied fields", () => {
    const malicious: ManagementAgreementPayload = {
      ...SAMPLE_PAYLOAD,
      operator: {
        ...SAMPLE_PAYLOAD.operator,
        legalName: "<script>alert('x')</script>",
      },
    };
    const html = managementAgreementTemplate.render(malicious);
    expect(html).not.toContain("<script>alert");
    expect(html).toContain("&lt;script&gt;");
  });
});

describe("documents: generator end-to-end (with static engine)", () => {
  it("inserts a run, renders, uploads, inserts the document, and returns a signed URL", async () => {
    const client = createSupabaseMock(
      () => ({ data: null, error: null }),
      (state) => {
        if (state.fn === "document_generation_start_run") {
          return {
            data: {
              id: "run-1",
              tenant_id: TENANT_ID,
              template_id: managementAgreementTemplate.id,
              template_version: managementAgreementTemplate.version,
              subject_kind: "engagement",
              subject_id: "eng-1",
              status: "in_progress",
              document_id: null,
              triggered_at: "2026-04-27T20:00:00Z",
              started_at: "2026-04-27T20:00:00Z",
              completed_at: null,
              duration_ms: null,
              error_message: null,
              provider: "puppeteer",
            },
            error: null,
          };
        }

        if (state.fn === "document_generation_complete_run") {
          return {
            data: {
              run: {
                id: "run-1",
                tenant_id: TENANT_ID,
                template_id: managementAgreementTemplate.id,
                template_version: managementAgreementTemplate.version,
                subject_kind: "engagement",
                subject_id: "eng-1",
                status: "success",
                document_id: "doc-1",
                triggered_at: "2026-04-27T20:00:00Z",
                started_at: "2026-04-27T20:00:00Z",
                completed_at: "2026-04-27T20:00:05Z",
                duration_ms: 5000,
                error_message: null,
                provider: "puppeteer",
              },
              document: {
                id: "doc-1",
                tenant_id: TENANT_ID,
                template_id: managementAgreementTemplate.id,
                template_version: managementAgreementTemplate.version,
                subject_kind: "engagement",
                subject_id: "eng-1",
                storage_path: "documents/path.pdf",
                storage_bucket: "documents",
                content_hash: "hash",
                byte_size: 123,
                format: "pdf",
                generated_at: "2026-04-27T20:00:05Z",
                payload_snapshot: {},
                metadata: {},
              },
            },
            error: null,
          };
        }

        return { data: null, error: null };
      },
    );

    const { storage, uploads } = buildMockStorage();
    const ctx = {
      db: client as unknown as SupabaseClient,
      engines: { puppeteer: createStaticPdfEngine() },
      storage,
    };

    const outcome = await generateDocument(ctx, {
      tenantId: TENANT_ID,
      template: managementAgreementTemplate,
      payload: SAMPLE_PAYLOAD,
      subject: { kind: "engagement", id: "eng-1" },
      triggeredBy: "user-1",
    });

    expect(outcome.document.id).toBe("doc-1");
    expect(outcome.signedUrl).toContain("storage.example.invalid");
    expect(uploads).toHaveLength(1);
    expect(uploads[0]?.path).toMatch(/^00000000-0000-0000-0000-000000000123\/hospitality-management-agreement\/[a-f0-9]{64}\.pdf$/);
    expect(client.rpcCalls.map((call) => call.fn)).toEqual([
      "document_generation_start_run",
      "document_generation_complete_run",
    ]);
    expect(findRpcCall(client.rpcCalls, "document_generation_start_run")?.args).toMatchObject({
      p_provider: "puppeteer",
    });
    expect(findRpcCall(client.rpcCalls, "document_generation_complete_run")?.args).toMatchObject({
      p_format: "pdf",
      p_metadata: {},
    });
  });

  it("marks run failed when storage rejects upload", async () => {
    const client = createSupabaseMock(
      () => ({ data: null, error: null }),
      (state) => {
        if (state.fn === "document_generation_start_run") {
          return {
            data: {
              id: "run-2",
              tenant_id: TENANT_ID,
              template_id: managementAgreementTemplate.id,
              template_version: managementAgreementTemplate.version,
              subject_kind: "engagement",
              subject_id: "eng-2",
              status: "in_progress",
              document_id: null,
              triggered_at: "2026-04-27T20:00:00Z",
              started_at: "2026-04-27T20:00:00Z",
              completed_at: null,
              duration_ms: null,
              error_message: null,
              provider: "puppeteer",
            },
            error: null,
          };
        }

        if (state.fn === "document_generation_fail_run") {
          const args = state.args as Record<string, unknown>;
          return {
            data: {
              id: "run-2",
              tenant_id: TENANT_ID,
              template_id: managementAgreementTemplate.id,
              template_version: managementAgreementTemplate.version,
              subject_kind: "engagement",
              subject_id: "eng-2",
              status: "failed",
              document_id: null,
              triggered_at: "2026-04-27T20:00:00Z",
              started_at: "2026-04-27T20:00:00Z",
              completed_at: args.p_completed_at,
              duration_ms: args.p_duration_ms,
              error_message: args.p_error_message,
              provider: "puppeteer",
            },
            error: null,
          };
        }

        return { data: null, error: null };
      },
    );

    const explodingStorage: DocumentStorage = {
      async upload() { throw new Error("storage rejected upload"); },
      async signedUrl() { return ""; },
    };

    const ctx = {
      db: client as unknown as SupabaseClient,
      engines: { puppeteer: createStaticPdfEngine() },
      storage: explodingStorage,
    };

    await expect(
      generateDocument(ctx, {
        tenantId: TENANT_ID,
        template: managementAgreementTemplate,
        payload: SAMPLE_PAYLOAD,
        subject: { kind: "engagement", id: "eng-2" },
      }),
    ).rejects.toThrow(/storage rejected/);

    const failCall = client.rpcCalls.find((call) => call.fn === "document_generation_fail_run");
    expect(failCall).toBeTruthy();
    expect((failCall?.args as { p_error_message?: string }).p_error_message).toContain("storage rejected");
  });

  it.each(["claude", "manus"] as const)("routes bundle generation through the %s engine and stores selection metadata", async (provider) => {
    const client = createSupabaseMock(
      () => ({ data: null, error: null }),
      (state) => state.fn === "document_generation_start_run"
        ? { data: { id: "run-bundle", tenant_id: TENANT_ID, template_id: "bundle-template", template_version: "v1", subject_kind: "engagement", subject_id: "eng-bundle", status: "in_progress", document_id: null, triggered_at: "2026-04-27T20:00:00Z", started_at: "2026-04-27T20:00:00Z", completed_at: null, duration_ms: null, error_message: null, provider }, error: null }
        : { data: { run: { id: "run-bundle", tenant_id: TENANT_ID, template_id: "bundle-template", template_version: "v1", subject_kind: "engagement", subject_id: "eng-bundle", status: "success", document_id: "doc-bundle", triggered_at: "2026-04-27T20:00:00Z", started_at: "2026-04-27T20:00:00Z", completed_at: "2026-04-27T20:00:05Z", duration_ms: 5000, error_message: null, provider }, document: { id: "doc-bundle", tenant_id: TENANT_ID, template_id: "bundle-template", template_version: "v1", subject_kind: "engagement", subject_id: "eng-bundle", storage_path: "documents/path.pdf", storage_bucket: "documents", content_hash: "hash", byte_size: 123, format: "pdf", generated_at: "2026-04-27T20:00:05Z", payload_snapshot: {}, metadata: {} } }, error: null },
    );
    const bundleTemplate: DocumentTemplate<{ founder: string }> = { id: "bundle-template", version: "v1", bundle: ({ founder }) => ({ files: [createTextBundleFile({ path: "prompt.md", text: founder })] }) };
    const bundleEngine: DocumentEngine = { bundle: vi.fn(async (bundle) => ({ bytes: new TextEncoder().encode(bundle.files[0]?.path ?? provider), contentHash: `${provider}-hash`, byteSize: 8 })) };

    await generateDocument({ db: client as unknown as SupabaseClient, engines: { [provider]: bundleEngine }, storage: buildMockStorage().storage }, {
      tenantId: TENANT_ID,
      template: bundleTemplate,
      payload: { founder: "Naomi Clarke" },
      provider,
      subject: { kind: "engagement", id: "eng-bundle" },
      metadata: { selection: { members: [{ portalId: "portal-1", label: "Naomi Clarke - Sora Health" }] } },
    });

    expect(bundleEngine.bundle).toHaveBeenCalledOnce();
    expect(findRpcCall(client.rpcCalls, "document_generation_start_run")?.args).toMatchObject({ p_provider: provider });
    expect(findRpcCall(client.rpcCalls, "document_generation_complete_run")?.args).toMatchObject({
      p_format: "pdf",
      p_metadata: expect.objectContaining({
        selection: { members: [{ portalId: "portal-1", label: "Naomi Clarke - Sora Health" }] },
        bundle: expect.objectContaining({ fileCount: 1, files: [expect.objectContaining({ path: "prompt.md" })] }),
      }),
    });
  });

  it("fails when a bundle-only provider is chosen for a render-only template", async () => {
    const bundleEngine: DocumentEngine = { bundle: vi.fn() };
    await expect(generateDocument({
      db: createSupabaseMock(() => ({ data: null, error: null }), () => ({ data: { id: "run-3", tenant_id: TENANT_ID, template_id: managementAgreementTemplate.id, template_version: managementAgreementTemplate.version, subject_kind: "engagement", subject_id: "eng-3", status: "in_progress", document_id: null, triggered_at: "2026-04-27T20:00:00Z", started_at: "2026-04-27T20:00:00Z", completed_at: null, duration_ms: null, error_message: null, provider: "claude" }, error: null })) as unknown as SupabaseClient,
      engines: { claude: bundleEngine },
      storage: buildMockStorage().storage,
    }, {
      tenantId: TENANT_ID,
      template: managementAgreementTemplate,
      payload: SAMPLE_PAYLOAD,
      provider: "claude",
      subject: { kind: "engagement", id: "eng-3" },
    })).rejects.toThrow("does not implement bundle()");
  });
});

describe("documents: storage path", () => {
  it("namespaces by tenant + template + content hash", () => {
    const path = buildStoragePath({
      tenantId: "tenant-1",
      templateId: "hospitality-management-agreement",
      contentHash: "abc123",
    });
    expect(path).toBe("tenant-1/hospitality-management-agreement/abc123.pdf");
  });
});
