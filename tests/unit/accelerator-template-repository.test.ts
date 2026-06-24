import { describe, expect, it } from "vitest";
import {
  mapAcceleratorTemplateRowToListItem,
  loadAcceleratorTemplateForTenant,
} from "@/lib/accelerator/repositories/template-repository";
import { normalizeAcceleratorTemplateDraft } from "@/lib/accelerator/templates";

function createDb(args: {
  templateRow?: Record<string, unknown> | null;
}) {
  return {
    from(table: string) {
      const filters = new Map<string, unknown>();
      const builder = {
        select() {
          return builder;
        },
        eq(column: string, value: unknown) {
          filters.set(column, value);
          return builder;
        },
        order() {
          return builder;
        },
        async maybeSingle() {
          if (table !== "portal_templates") {
            return { data: null, error: null };
          }

          const row = args.templateRow;
          if (!row) {
            return { data: null, error: null };
          }

          const tenantId = filters.get("tenant_id");
          const slug = filters.get("slug");
          const matches = row.tenant_id === tenantId && row.slug === slug;
          return { data: matches ? row : null, error: null };
        },
      };

      return builder;
    },
  };
}

describe("accelerator template repository", () => {
  it("normalizes accelerator template rows from portal_templates", () => {
    const item = mapAcceleratorTemplateRowToListItem({
      id: "template-1",
      tenant_id: "tenant-1",
      slug: "startup_portfolio",
      name: "Startup Portfolio",
      summary: "Portfolio page",
      fleet_id: "fleet-1",
      version: 3,
      draft: {
        sections: [
          { id: "hero", kind: "hero", fieldKeys: ["startup_name"] },
        ],
      },
      published: {
        sections: [
          { id: "hero", kind: "hero", fieldKeys: ["startup_name", "one_liner"] },
        ],
      },
    });

    expect(item.slug).toBe("startup_portfolio");
    expect(item.draft.sections[0]?.kind).toBe("hero");
    expect(item.published.sections[0]?.fieldKeys).toContain("one_liner");
    expect(item.hasUnpublishedChanges).toBe(true);
  });

  it("loads the seeded startup_portfolio template for a tenant", async () => {
    const loaded = await loadAcceleratorTemplateForTenant(createDb({
      templateRow: {
        id: "template-1",
        tenant_id: "tenant-1",
        slug: "startup_portfolio",
        name: "Startup Portfolio",
        summary: "Portfolio page",
        fleet_id: "fleet-portfolio",
        version: 1,
        published: {
          sections: [
            { id: "hero", kind: "hero", fieldKeys: ["startup_name", "one_liner"] },
          ],
        },
        draft: {
          sections: [
            { id: "hero", kind: "hero", fieldKeys: ["startup_name", "one_liner"] },
          ],
        },
        active_published_version_id: "version-1",
      },
    }) as never, "tenant-1", "startup_portfolio");

    expect(loaded?.slug).toBe("startup_portfolio");
    expect(loaded?.versionId).toBe("version-1");
    expect(loaded?.draft.sections[0]?.fieldKeys).toContain("startup_name");
  });

  it("fills missing accelerator template fields with the default draft", () => {
    const normalized = normalizeAcceleratorTemplateDraft({
      sections: [{ id: "hero", kind: "hero", fieldKeys: ["startup_name"] }],
      theme: { accent: "#123456" },
    });

    expect(normalized.sections[0]?.kind).toBe("hero");
    expect(normalized.theme.accent).toBe("#123456");
    expect(normalized.widgetFamily.metricStyle).toBe("cards");
    expect(normalized.labels.resources).toBe("Resources");
  });
});
