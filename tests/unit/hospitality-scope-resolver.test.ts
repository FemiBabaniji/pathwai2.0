import { describe, expect, it } from "vitest";
import { resolveLayered } from "@/lib/hospitality/scope/resolver";

describe("hospitality scope resolver", () => {
  it("resolves template-only values with template provenance", () => {
    const result = resolveLayered<{
      title: string;
    }>({
      template: {
        title: {
          value: "Template title",
          scope: "template",
          locked: false,
          derived: false,
        },
      },
    });

    expect(result.value.title).toBe("Template title");
    expect(result.provenance.title?.scope).toBe("template");
  });

  it("lets fleet override template values when the template field is not locked", () => {
    const result = resolveLayered<{
      title: string;
    }>({
      template: {
        title: {
          value: "Template title",
          scope: "template",
          locked: false,
          derived: false,
        },
      },
      fleet: {
        title: {
          value: "Fleet title",
          scope: "fleet",
          locked: false,
          derived: false,
        },
      },
    });

    expect(result.value.title).toBe("Fleet title");
    expect(result.provenance.title?.scope).toBe("fleet");
  });

  it("keeps locked template values and records ignored lower-scope overrides", () => {
    const result = resolveLayered<{
      title: string;
    }>({
      template: {
        title: {
          value: "Locked template title",
          scope: "template",
          locked: true,
          derived: false,
        },
      },
      portal: {
        title: {
          value: "Portal override",
          scope: "portal",
          locked: false,
          derived: false,
        },
      },
    });

    expect(result.value.title).toBe("Locked template title");
    expect(result.provenance.title?.scope).toBe("template");
    expect(result.provenance.title?.ignoredScopes).toEqual(["portal"]);
  });

  it("resolves correctly when template and portal exist without a fleet layer", () => {
    const result = resolveLayered<{
      summary: string;
    }>({
      template: {
        summary: {
          value: "Template summary",
          scope: "template",
          locked: false,
          derived: false,
        },
      },
      portal: {
        summary: {
          value: "Portal summary",
          scope: "portal",
          locked: false,
          derived: true,
        },
      },
    });

    expect(result.value.summary).toBe("Portal summary");
    expect(result.provenance.summary?.scope).toBe("portal");
    expect(result.provenance.summary?.derived).toBe(true);
  });
});
