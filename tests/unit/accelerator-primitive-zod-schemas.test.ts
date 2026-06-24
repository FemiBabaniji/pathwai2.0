import { describe, expect, it } from "vitest";
import {
  buildAcceleratorPrimitiveZodSchemaRegistry,
  listAcceleratorPrimitiveMcpTools,
  parseAcceleratorPrimitiveSchema,
} from "@/lib/accelerator/primitives";
import { listAcceleratorPrimitiveContracts } from "@/lib/accelerator/packet/primitive-contracts";

describe("accelerator primitive Zod schemas", () => {
  it("assigns Zod schema metadata to every primitive contract", () => {
    const contracts = listAcceleratorPrimitiveContracts();

    expect(contracts.every((contract) => contract.lifecycle.schemaFormat === "zod")).toBe(true);
    expect(contracts.every((contract) => contract.lifecycle.schemaVersion === 1)).toBe(true);
    expect(contracts.map((contract) => contract.lifecycle.inputSchema)).toEqual(expect.arrayContaining([
      "accelerator.ingest.document_upload.input",
      "accelerator.index.document_context.input",
      "accelerator.route.mcp_context.input",
    ]));
  });

  it("builds a registry that covers every contract input and output schema name", () => {
    const contracts = listAcceleratorPrimitiveContracts();
    const registry = buildAcceleratorPrimitiveZodSchemaRegistry({ contracts });
    const contractSchemaNames = contracts.flatMap((contract) => [
      contract.lifecycle.inputSchema,
      contract.lifecycle.outputSchema,
    ]).sort();

    expect(registry).toMatchObject({
      schema: "accelerator.primitive_zod_schema_registry",
      version: 1,
    });
    expect(registry.schemaNames).toEqual(contractSchemaNames);
    expect(registry.entries.every((entry) => entry.schemaFormat === "zod" && entry.schemaVersion === 1)).toBe(true);
    expect(parseAcceleratorPrimitiveSchema("accelerator.ingest.document_upload.input", {
      tenantId: "tenant-1",
      portalId: "portal-1",
      fileRef: "deck.pdf",
    })).toMatchObject({
      tenantId: "tenant-1",
      fileRef: "deck.pdf",
    });
  });

  it("generates MCP schema metadata from the same primitive schemas", () => {
    const tool = listAcceleratorPrimitiveMcpTools({
      actorPermissionClasses: ["accelerator.document.write"],
      generatedAt: "2026-05-16T00:00:00.000Z",
    }).find((entry) => entry.primitiveId === "accelerator.ingest.document_upload");

    expect(tool).toMatchObject({
      inputSchema: "accelerator.ingest.document_upload.input",
      outputSchema: "accelerator.ingest.document_upload.output",
      schemaFormat: "zod",
      schemaVersion: 1,
    });
  });
});
