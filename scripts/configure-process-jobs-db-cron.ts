import { createClient } from "@supabase/supabase-js";

type ArgMap = Record<string, string | boolean>;

function parseArgs(argv: string[]): ArgMap {
  const args: ArgMap = {};

  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];
    if (!token.startsWith("--")) continue;

    const [flag, inlineValue] = token.slice(2).split("=", 2);
    if (inlineValue != null) {
      args[flag] = inlineValue;
      continue;
    }

    const next = argv[index + 1];
    if (!next || next.startsWith("--")) {
      args[flag] = true;
      continue;
    }

    args[flag] = next;
    index += 1;
  }

  return args;
}

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readInteger(value: unknown, fallback: number) {
  if (typeof value === "number" && Number.isFinite(value)) {
    return Math.trunc(value);
  }

  if (typeof value === "string" && value.trim().length > 0) {
    const parsed = Number.parseInt(value.trim(), 10);
    if (Number.isFinite(parsed)) {
      return parsed;
    }
  }

  return fallback;
}

function readBoolean(value: unknown, fallback: boolean) {
  if (typeof value === "boolean") {
    return value;
  }

  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();
    if (normalized === "true" || normalized === "1" || normalized === "yes") return true;
    if (normalized === "false" || normalized === "0" || normalized === "no") return false;
  }

  return fallback;
}

function isLocalOnlyHost(hostname: string) {
  return hostname === "localhost"
    || hostname === "127.0.0.1"
    || hostname === "::1"
    || hostname === "lvh.me"
    || hostname.endsWith(".lvh.me");
}

function isLocalSupabaseUrl(value: string | null) {
  if (!value) return false;

  try {
    return isLocalOnlyHost(new URL(value).hostname);
  } catch {
    return false;
  }
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const command = readString(args.command) ?? (args.status ? "status" : "configure");

  const supabaseUrl = readString(process.env.NEXT_PUBLIC_SUPABASE_URL);
  const serviceRoleKey = readString(process.env.SUPABASE_SERVICE_ROLE_KEY);

  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY.");
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false },
  });

  if (command === "status") {
    const { data, error } = await supabase.rpc("get_process_jobs_db_cron_status");
    if (error) {
      throw new Error(error.message);
    }

    console.log(JSON.stringify(data, null, 2));
    return;
  }

  const targetUrl = readString(args["target-url"])
    ?? readString(process.env.DB_CRON_TARGET_URL)
    ?? readString(process.env.NEXT_PUBLIC_APP_URL);
  const bearerSecret = readString(args["bearer-secret"])
    ?? readString(process.env.DB_CRON_BEARER_SECRET)
    ?? readString(process.env.CRON_SECRET);
  const schedule = readString(args.schedule)
    ?? readString(process.env.DB_CRON_SCHEDULE)
    ?? "* * * * *";
  const maxJobs = readInteger(args["max-jobs"] ?? process.env.DB_CRON_MAX_JOBS, 20);
  const timeoutMilliseconds = readInteger(
    args["timeout-ms"] ?? process.env.DB_CRON_TIMEOUT_MS,
    10000,
  );
  const enabled = readBoolean(args.enabled ?? process.env.DB_CRON_ENABLED, true);
  const allowLocalTarget = readBoolean(
    args["allow-local-target"] ?? process.env.DB_CRON_ALLOW_LOCAL_TARGET,
    false,
  );

  if (!targetUrl && enabled) {
    throw new Error("Missing DB_CRON_TARGET_URL or NEXT_PUBLIC_APP_URL.");
  }

  if (targetUrl) {
    const targetHostname = new URL(targetUrl).hostname;
    if (!allowLocalTarget && !isLocalSupabaseUrl(supabaseUrl) && isLocalOnlyHost(targetHostname)) {
      throw new Error(
        `Refusing to configure database cron with local-only target ${targetUrl}. ` +
        "A hosted database cannot call localhost/lvh.me on your machine. " +
        "Use a public URL or rerun with DB_CRON_ALLOW_LOCAL_TARGET=true if you are targeting a local database.",
      );
    }
  }

  const { data, error } = await supabase.rpc("configure_process_jobs_db_cron", {
    p_base_url: targetUrl,
    p_bearer_secret: bearerSecret,
    p_schedule: schedule,
    p_enabled: enabled,
    p_max_jobs: maxJobs,
    p_timeout_milliseconds: timeoutMilliseconds,
  });

  if (error) {
    throw new Error(error.message);
  }

  console.log(JSON.stringify(data, null, 2));
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
