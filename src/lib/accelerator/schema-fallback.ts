function readSupabaseErrorMessage(error: unknown) {
  if (typeof error === "string") return error;
  if (error && typeof error === "object" && "message" in error && typeof error.message === "string") {
    return error.message;
  }
  return null;
}

export function isMissingSupabaseRelationError(error: unknown, table: string) {
  const message = readSupabaseErrorMessage(error) ?? "";
  return (
    message.includes(`relation "${table}" does not exist`)
    || message.includes(`relation "public.${table}" does not exist`)
    || message.includes(`Could not find the table 'public.${table}' in the schema cache`)
    || message.includes(`Could not find the table '${table}' in the schema cache`)
  );
}

export function warnSupabaseMissingRelation(args: {
  error: unknown;
  fallback: string;
  table: string;
}) {
  const message = readSupabaseErrorMessage(args.error);
  console.warn(
    `[accelerator] Missing relation "${args.table}" in the current Supabase schema. Falling back to ${args.fallback}.`,
    message ?? args.error,
  );
}

export function isMissingSupabaseFunctionError(error: unknown, fn: string) {
  const message = readSupabaseErrorMessage(error) ?? "";
  return (
    message.includes(`function ${fn}(`)
    || message.includes(`function public.${fn}(`)
    || message.includes(`Could not find the function public.${fn}`)
    || message.includes(`Could not find the function ${fn}`)
  );
}

export function warnSupabaseMissingFunction(args: {
  error: unknown;
  fallback: string;
  fn: string;
}) {
  const message = readSupabaseErrorMessage(args.error);
  console.warn(
    `[accelerator] Missing function "${args.fn}" in the current Supabase schema. Falling back to ${args.fallback}.`,
    message ?? args.error,
  );
}
