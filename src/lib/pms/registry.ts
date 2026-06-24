import { createHostawayClient } from "./providers/hostaway";
import { createGuestyClient } from "./providers/guesty";
import type { PmsClient, PmsClientFactory, PmsProvider, ProviderCredentials } from "./types";

const FACTORIES: Record<PmsProvider, PmsClientFactory> = {
  hostaway: createHostawayClient,
  guesty: createGuestyClient,
};

export function buildPmsClient(args: {
  provider: PmsProvider;
  credentials: ProviderCredentials;
  webhookSecret: string;
}): PmsClient {
  const factory = FACTORIES[args.provider];
  if (!factory) {
    throw new Error(`unsupported PMS provider: ${args.provider}`);
  }
  return factory({ credentials: args.credentials, webhookSecret: args.webhookSecret });
}

export function listSupportedProviders(): PmsProvider[] {
  return Object.keys(FACTORIES) as PmsProvider[];
}
