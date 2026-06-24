export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") {
    return;
  }

  const { initSentry } = await import("@/lib/observability/sentry");
  initSentry({ runtime: "nextjs-node" });
}
