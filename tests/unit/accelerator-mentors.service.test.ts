import { afterEach, describe, expect, it, vi } from "vitest";
import { loadTenantMentorRegistry } from "@/lib/accelerator/mentors";
import { createSupabaseMock } from "../helpers/supabase";

describe("accelerator mentor registry service", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("falls back to an empty registry when the mentor tables are not migrated yet", async () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const db = createSupabaseMock((state) => {
      if (state.table === "accelerator_tenant_mentors" && state.action === "select") {
        return {
          data: null,
          error: {
            message: "Could not find the table 'public.accelerator_tenant_mentors' in the schema cache",
          },
        };
      }

      if (state.table === "accelerator_tenant_mentor_assignments" && state.action === "select") {
        return {
          data: null,
          error: {
            message: "Could not find the table 'public.accelerator_tenant_mentor_assignments' in the schema cache",
          },
        };
      }

      return { data: null, error: null };
    });

    await expect(loadTenantMentorRegistry({
      db: db as never,
      tenantId: "tenant-1",
    })).resolves.toEqual({
      mentors: [],
      assignments: [],
    });

    expect(warnSpy).toHaveBeenCalledWith(
      expect.stringContaining('Missing relation "accelerator_tenant_mentors"'),
      expect.stringContaining("accelerator_tenant_mentors"),
    );
  });

  it("keeps mentor rows when only the assignment table is missing", async () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const db = createSupabaseMock((state) => {
      if (state.table === "accelerator_tenant_mentors" && state.action === "select") {
        return {
          data: [
            {
              id: "mentor-1",
              tenant_id: "tenant-1",
              name: "Jordan Lee",
              headline: "Fundraising mentor",
              industries: ["Health Tech"],
              expertise: ["Fundraising"],
              strengths: [],
              topics: [],
              compatible_stages: ["Seed"],
              availability: "available",
              capacity: 3,
              notes: null,
              created_by: null,
              updated_by: null,
              created_at: "2026-05-01T00:00:00.000Z",
              updated_at: "2026-05-01T00:00:00.000Z",
            },
          ],
          error: null,
        };
      }

      if (state.table === "accelerator_tenant_mentor_assignments" && state.action === "select") {
        return {
          data: null,
          error: {
            message: "Could not find the table 'public.accelerator_tenant_mentor_assignments' in the schema cache",
          },
        };
      }

      return { data: null, error: null };
    });

    const registry = await loadTenantMentorRegistry({
      db: db as never,
      tenantId: "tenant-1",
    });

    expect(registry.mentors).toHaveLength(1);
    expect(registry.mentors[0]?.name).toBe("Jordan Lee");
    expect(registry.assignments).toEqual([]);
    expect(warnSpy).toHaveBeenCalledWith(
      expect.stringContaining('Missing relation "accelerator_tenant_mentor_assignments"'),
      expect.stringContaining("accelerator_tenant_mentor_assignments"),
    );
  });
});
