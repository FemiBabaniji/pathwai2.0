import { acceleratorQueueCronDefinitions, acceleratorQueueJobDefinitions } from "./families/accelerator";
import { sharedQueueCronDefinitions, sharedQueueJobDefinitions } from "./families/shared";
import type { KnownQueueJobName, QueueCronDefinition, QueueJobDefinition } from "@/lib/queue/types";

export type QueueJobRuntimeFamily = "accelerator" | "shared";
type AnyQueueJobDefinition = {
  [Name in KnownQueueJobName]: QueueJobDefinition<Name>;
}[KnownQueueJobName];

export const queueJobDefinitionsByFamily = {
  accelerator: acceleratorQueueJobDefinitions,
  shared: sharedQueueJobDefinitions,
} as const satisfies Record<QueueJobRuntimeFamily, readonly AnyQueueJobDefinition[]>;

const definitions = Object.values(queueJobDefinitionsByFamily).flat() as AnyQueueJobDefinition[];
const definitionByName = new Map<string, AnyQueueJobDefinition>();

for (const definition of definitions) {
  definitionByName.set(definition.jobName, definition);
  for (const alias of definition.aliases ?? []) {
    definitionByName.set(alias, definition);
  }
}

export function resolveQueueJobRuntimeFamily(jobName: string): QueueJobRuntimeFamily {
  if (jobName.startsWith("accelerator.")) {
    return "accelerator";
  }

  return "shared";
}

export function getQueueJobDefinition(jobName: string): AnyQueueJobDefinition | null {
  return definitionByName.get(jobName) ?? null;
}

export const supportedQueueJobNames = Array.from(definitionByName.keys()) as KnownQueueJobName[];

export const queueCronDefinitions: QueueCronDefinition[] = [
  ...acceleratorQueueCronDefinitions,
  ...sharedQueueCronDefinitions,
];
