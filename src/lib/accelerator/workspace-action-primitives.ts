export type AcceleratorWorkspaceActionTone = "default" | "danger" | "primary";

export type AcceleratorWorkspaceActionDefinition<TActionId extends string, TContext> = {
  description?: string;
  id: TActionId;
  isAvailable?: (context: TContext) => boolean;
  label: string;
  tone?: AcceleratorWorkspaceActionTone;
};

export type AcceleratorWorkspaceAction<TActionId extends string> = {
  description?: string;
  id: TActionId;
  label: string;
  tone: AcceleratorWorkspaceActionTone;
};

export function resolveWorkspaceActions<TActionId extends string, TContext>(
  definitions: readonly AcceleratorWorkspaceActionDefinition<TActionId, TContext>[],
  context: TContext,
): AcceleratorWorkspaceAction<TActionId>[] {
  return definitions
    .filter((definition) => definition.isAvailable?.(context) ?? true)
    .map((definition) => ({
      description: definition.description,
      id: definition.id,
      label: definition.label,
      tone: definition.tone ?? "default",
    }));
}

export function readWorkspaceAction<TActionId extends string>(
  actions: readonly AcceleratorWorkspaceAction<TActionId>[],
  actionId: TActionId,
) {
  return actions.find((action) => action.id === actionId) ?? null;
}

export function isWorkspaceActionAvailable<TActionId extends string, TContext>(
  definitions: readonly AcceleratorWorkspaceActionDefinition<TActionId, TContext>[],
  actionId: TActionId,
  context: TContext,
) {
  return Boolean(readWorkspaceAction(resolveWorkspaceActions(definitions, context), actionId));
}
