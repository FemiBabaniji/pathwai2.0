import { describe, expect, it } from "vitest";
import { buildAcceleratorFounderOnePagerBundle } from "@/lib/accelerator/results-export/bundle";
import type { AcceleratorResultsExportTemplatePayload } from "@/lib/accelerator/results-export/types";
import { buildAcceleratorPublishedSnapshot } from "./tenant-portfolio-index.fixtures";

function buildPayload(): AcceleratorResultsExportTemplatePayload {
  return {
    generatedAt: "2026-05-14T12:00:00.000Z",
    tenantId: "tenant-1",
    tenantSlug: "bfn-uoft",
    documentType: "founder_one_pager_pdf",
    members: [
      {
        portalId: "portal-2",
        memberSlug: "northline-carbon",
        founderName: "Nadia Cho",
        startupName: "Northline Carbon",
        runtime: {
          publishedSnapshot: buildAcceleratorPublishedSnapshot({
            founderName: "Nadia Cho",
            startupName: "Northline Carbon",
          }),
        } as never,
      },
      {
        portalId: "portal-1",
        memberSlug: "sora-health",
        founderName: "Naomi Clarke",
        startupName: "Sora Health",
        runtime: {
          publishedSnapshot: buildAcceleratorPublishedSnapshot({
            founderName: "Naomi Clarke",
            startupName: "Sora Health",
          }),
        } as never,
      },
    ],
  };
}

function readBundleText(bundle: ReturnType<typeof buildAcceleratorFounderOnePagerBundle>, path: string) {
  const file = bundle.files.find((entry) => entry.path === path);
  expect(file).toBeTruthy();
  return new TextDecoder().decode(file?.bytes);
}

describe("accelerator founder one-pager bundle", () => {
  it("builds the expected file layout in member order", () => {
    const bundle = buildAcceleratorFounderOnePagerBundle(buildPayload());

    expect(bundle.files.map((file) => file.path)).toEqual([
      "prompt.md",
      "canon-bank.json",
      "manifest.json",
      "generate_flyer.py",
      "members/01-northline-carbon/data-pack.json",
      "members/01-northline-carbon/ledger.json",
      "members/02-sora-health/data-pack.json",
      "members/02-sora-health/ledger.json",
    ]);
  });

  it("writes a stable manifest with ordered member entries and file metadata", () => {
    const bundle = buildAcceleratorFounderOnePagerBundle(buildPayload());
    const manifest = JSON.parse(readBundleText(bundle, "manifest.json")) as {
      members: Array<{ folder: string; memberSlug: string; order: number; portalId: string }>;
      files: Array<{ path: string }>;
    };

    expect(manifest.members).toEqual([
      {
        order: 1,
        portalId: "portal-2",
        memberSlug: "northline-carbon",
        folder: "members/01-northline-carbon",
      },
      {
        order: 2,
        portalId: "portal-1",
        memberSlug: "sora-health",
        folder: "members/02-sora-health",
      },
    ]);
    expect(manifest.files.map((file) => file.path)).toEqual([
      "prompt.md",
      "canon-bank.json",
      "generate_flyer.py",
      "members/01-northline-carbon/data-pack.json",
      "members/01-northline-carbon/ledger.json",
      "members/02-sora-health/data-pack.json",
      "members/02-sora-health/ledger.json",
    ]);
  });

  it("includes the BFN flyer PDF prompt rules", () => {
    const prompt = readBundleText(
      buildAcceleratorFounderOnePagerBundle(buildPayload()),
      "prompt.md",
    );

    expect(prompt).toContain("single BFN one-page flyer PDF");
    expect(prompt).toContain("list the selected founders and describe each founder's startup");
    expect(prompt).toContain("Do not create one page per founder");
    expect(prompt).toContain("python bundle/generate_flyer.py");
    expect(prompt).toContain("Return that generated export.pdf file");
    expect(prompt).toContain("Preserve the input order");
    expect(prompt).toContain("Do not rank, sort, score, or compare founders");
    expect(prompt).toContain("Produce PDF output only as one polished, print-ready flyer");
    expect(prompt).toContain("Return exactly one PDF artifact");
  });

  it("includes a deterministic flyer generator script", () => {
    const script = readBundleText(
      buildAcceleratorFounderOnePagerBundle(buildPayload()),
      "generate_flyer.py",
    );

    expect(script).toContain("def main()");
    expect(script).toContain("canon-bank.json");
    expect(script).toContain("export.pdf");
    expect(script).toContain("BFN Founder Flyer");
  });
});
