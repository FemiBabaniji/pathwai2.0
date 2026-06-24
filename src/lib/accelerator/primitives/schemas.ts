import { z } from "zod";
import {
  listAcceleratorPrimitiveContracts,
  type AcceleratorPrimitiveContract,
} from "@/lib/accelerator/packet/primitive-contracts";
import { getAcceleratorControlPlaneZodSchema } from "@/lib/accelerator/control-plane";

export const ACCELERATOR_PRIMITIVE_SCHEMA_REGISTRY_SCHEMA = "accelerator.primitive_zod_schema_registry";
export const ACCELERATOR_PRIMITIVE_SCHEMA_REGISTRY_VERSION = 1;

const PrimitivePayloadSchema = z.object({
  primitiveId: z.string().optional(),
  tenantId: z.string().optional(),
  portalId: z.string().nullable().optional(),
  sourceEventId: z.string().nullable().optional(),
}).passthrough();

export type AcceleratorPrimitiveZodSchemaEntry = {
  schemaName: string;
  schemaFormat: "zod";
  schemaVersion: number;
  direction: "input" | "output";
  primitiveId: string;
  parser: z.ZodType<unknown>;
};

export function buildAcceleratorPrimitiveZodSchemaRegistry(args: {
  contracts?: readonly AcceleratorPrimitiveContract[];
} = {}) {
  const contracts = args.contracts ?? listAcceleratorPrimitiveContracts();
  const entries = contracts.flatMap((contract) => [{
    schemaName: contract.lifecycle.inputSchema,
    schemaFormat: contract.lifecycle.schemaFormat,
    schemaVersion: contract.lifecycle.schemaVersion,
    direction: "input" as const,
    primitiveId: contract.primitiveId,
    parser: getAcceleratorControlPlaneZodSchema(contract.lifecycle.inputSchema) ?? PrimitivePayloadSchema,
  }, {
    schemaName: contract.lifecycle.outputSchema,
    schemaFormat: contract.lifecycle.schemaFormat,
    schemaVersion: contract.lifecycle.schemaVersion,
    direction: "output" as const,
    primitiveId: contract.primitiveId,
    parser: getAcceleratorControlPlaneZodSchema(contract.lifecycle.outputSchema) ?? PrimitivePayloadSchema,
  } satisfies AcceleratorPrimitiveZodSchemaEntry]);

  return {
    schema: ACCELERATOR_PRIMITIVE_SCHEMA_REGISTRY_SCHEMA,
    version: ACCELERATOR_PRIMITIVE_SCHEMA_REGISTRY_VERSION,
    entries,
    schemaNames: entries.map((entry) => entry.schemaName).sort(),
  };
}

export function getAcceleratorPrimitiveZodSchema(schemaName: string) {
  return buildAcceleratorPrimitiveZodSchemaRegistry().entries
    .find((entry) => entry.schemaName === schemaName)
    ?? null;
}

export function parseAcceleratorPrimitiveSchema(schemaName: string, value: unknown) {
  const entry = getAcceleratorPrimitiveZodSchema(schemaName);
  if (!entry) {
    throw new Error(`Unknown accelerator primitive schema: ${schemaName}`);
  }
  return entry.parser.parse(value);
}

export function buildAcceleratorPrimitiveMcpSchemaMetadata(contract: AcceleratorPrimitiveContract) {
  return {
    schemaFormat: contract.lifecycle.schemaFormat,
    schemaVersion: contract.lifecycle.schemaVersion,
    inputSchema: contract.lifecycle.inputSchema,
    outputSchema: contract.lifecycle.outputSchema,
  };
}
