import fs from "node:fs";
import type { ConnectionOptions } from "@temporalio/client";
import { ACCELERATOR_TEMPORAL_TASK_QUEUE } from "./contracts";

export type AcceleratorTemporalConfig = {
  address: string;
  namespace: string;
  taskQueue: string;
  tlsEnabled: boolean;
  clientCertPath: string | null;
  clientKeyPath: string | null;
  workerIdentity: string;
  supabaseUrl: string | null;
  hasSupabaseServiceRoleKey: boolean;
  portalAppObjectStoreDir: string | null;
};

export function loadAcceleratorTemporalConfig(env: Record<string, string | undefined> = process.env) {
  return {
    address: env.TEMPORAL_ADDRESS?.trim() || "localhost:7233",
    namespace: env.TEMPORAL_NAMESPACE?.trim() || "default",
    taskQueue: env.TEMPORAL_TASK_QUEUE?.trim() || ACCELERATOR_TEMPORAL_TASK_QUEUE,
    tlsEnabled: env.TEMPORAL_TLS_ENABLED === "1" || env.TEMPORAL_TLS_ENABLED === "true",
    clientCertPath: env.TEMPORAL_CLIENT_CERT_PATH?.trim() || null,
    clientKeyPath: env.TEMPORAL_CLIENT_KEY_PATH?.trim() || null,
    workerIdentity: env.TEMPORAL_WORKER_IDENTITY?.trim() || `accelerator-temporal-worker-${process.pid}`,
    supabaseUrl: env.NEXT_PUBLIC_SUPABASE_URL?.trim() || null,
    hasSupabaseServiceRoleKey: Boolean(env.SUPABASE_SERVICE_ROLE_KEY?.trim()),
    portalAppObjectStoreDir: env.ACCELERATOR_PORTAL_APP_OBJECT_STORE_DIR?.trim() || null,
  } satisfies AcceleratorTemporalConfig;
}

export function assertAcceleratorTemporalWorkerConfig(config: AcceleratorTemporalConfig) {
  const missing = [
    config.address ? null : "TEMPORAL_ADDRESS",
    config.namespace ? null : "TEMPORAL_NAMESPACE",
    config.taskQueue ? null : "TEMPORAL_TASK_QUEUE",
    config.workerIdentity ? null : "TEMPORAL_WORKER_IDENTITY",
    config.supabaseUrl ? null : "NEXT_PUBLIC_SUPABASE_URL",
    config.hasSupabaseServiceRoleKey ? null : "SUPABASE_SERVICE_ROLE_KEY",
    config.portalAppObjectStoreDir ? null : "ACCELERATOR_PORTAL_APP_OBJECT_STORE_DIR",
    config.tlsEnabled && !config.clientCertPath ? "TEMPORAL_CLIENT_CERT_PATH" : null,
    config.tlsEnabled && !config.clientKeyPath ? "TEMPORAL_CLIENT_KEY_PATH" : null,
  ].filter((entry): entry is string => Boolean(entry));

  if (missing.length > 0) {
    throw new Error(`Accelerator Temporal worker config missing: ${missing.join(", ")}`);
  }

  return config;
}

export function buildAcceleratorTemporalConnectionOptions(
  config: AcceleratorTemporalConfig,
): ConnectionOptions {
  return {
    address: config.address,
    tls: buildTlsConfig(config),
  };
}

function buildTlsConfig(config: AcceleratorTemporalConfig): ConnectionOptions["tls"] {
  if (!config.tlsEnabled) return false;
  if (!config.clientCertPath || !config.clientKeyPath) return true;
  return {
    clientCertPair: {
      crt: fs.readFileSync(config.clientCertPath),
      key: fs.readFileSync(config.clientKeyPath),
    },
  };
}
