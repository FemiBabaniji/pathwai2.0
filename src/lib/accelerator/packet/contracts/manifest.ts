import {
  ACCELERATOR_DOCUMENT_CONTEXT_PRIMITIVE_CONTRACTS,
  ACCELERATOR_SHARED_INDEX_ROUTE_PRIMITIVE_CONTRACTS,
} from "./core-index-route";
import {
  ACCELERATOR_DOCUMENT_INGEST_PRIMITIVE_CONTRACTS,
  ACCELERATOR_PORTAL_MUTATION_PRIMITIVE_CONTRACTS,
} from "./core-ingest";
import { ACCELERATOR_CONTROL_PLANE_PRIMITIVE_CONTRACTS } from "./control-plane";
import {
  ACCELERATOR_MANAGED_OBJECT_RUNTIME_PRIMITIVE_CONTRACTS,
  listAcceleratorPrimitiveContractAliases,
} from "./managed-object-runtime";
import { ACCELERATOR_SOURCE_OBJECT_PRIMITIVE_CONTRACTS } from "./object-primitives";
import { ACCELERATOR_PLATFORM_OPERATION_PRIMITIVE_CONTRACTS } from "./platform-operations";
import { ACCELERATOR_PORTAL_RUNTIME_PRIMITIVE_CONTRACTS } from "./portal-runtime";
import { listAcceleratorWidgetPrimitiveContracts } from "./widget-contracts";
import {
  ACCELERATOR_PRIMITIVE_CONTRACT_MANIFEST_SCHEMA,
  ACCELERATOR_PRIMITIVE_CONTRACT_MANIFEST_VERSION,
  type AcceleratorPrimitiveContract,
  type AcceleratorPrimitiveContractManifest,
  type WidgetSetInput,
} from "./types";

export const ACCELERATOR_CORE_PRIMITIVE_CONTRACTS: readonly AcceleratorPrimitiveContract[] = [
  ...ACCELERATOR_PORTAL_RUNTIME_PRIMITIVE_CONTRACTS,
  ...ACCELERATOR_CONTROL_PLANE_PRIMITIVE_CONTRACTS,
  ...ACCELERATOR_MANAGED_OBJECT_RUNTIME_PRIMITIVE_CONTRACTS,
  ...ACCELERATOR_PLATFORM_OPERATION_PRIMITIVE_CONTRACTS,
  ...ACCELERATOR_DOCUMENT_INGEST_PRIMITIVE_CONTRACTS,
  ...ACCELERATOR_DOCUMENT_CONTEXT_PRIMITIVE_CONTRACTS,
  ...ACCELERATOR_PORTAL_MUTATION_PRIMITIVE_CONTRACTS,
  ...ACCELERATOR_SHARED_INDEX_ROUTE_PRIMITIVE_CONTRACTS,
  ...ACCELERATOR_SOURCE_OBJECT_PRIMITIVE_CONTRACTS,
];

export function listAcceleratorPrimitiveContracts(widgetSet?: WidgetSetInput) {
  return [
    ...ACCELERATOR_CORE_PRIMITIVE_CONTRACTS,
    ...listAcceleratorWidgetPrimitiveContracts(widgetSet),
  ];
}

export function buildAcceleratorPrimitiveContractManifest(args: {
  widgetSet?: WidgetSetInput;
  generatedAt?: string | null;
} = {}): AcceleratorPrimitiveContractManifest {
  const widgetContracts = listAcceleratorWidgetPrimitiveContracts(args.widgetSet);
  const aliases = listAcceleratorPrimitiveContractAliases();
  const contracts = [...ACCELERATOR_CORE_PRIMITIVE_CONTRACTS, ...widgetContracts];
  return {
    schema: ACCELERATOR_PRIMITIVE_CONTRACT_MANIFEST_SCHEMA,
    version: ACCELERATOR_PRIMITIVE_CONTRACT_MANIFEST_VERSION,
    generatedAt: args.generatedAt ?? null,
    counts: {
      core: ACCELERATOR_CORE_PRIMITIVE_CONTRACTS.length,
      widget: widgetContracts.length,
      aliases: aliases.length,
      total: contracts.length,
    },
    contracts,
    aliases,
  };
}
