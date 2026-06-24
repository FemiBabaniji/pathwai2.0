# Accelerator App Runtime

This is the front door for building tenant portal apps.

Use this module when an engineer wants to create an installable app for a
tenant: a login-able member portal with pages, blocks, subblocks, widget
contracts, shared-widget sync policy, Temporal provisioning, and package/audit
output.

## Production Path

Production code should call `createTenantPortalApp`. It publishes the portal
blueprint and starts the generic Temporal provisioning workflow:

```ts
await createTenantPortalApp({
  blueprint,
  sourceMappings,
  functionBindings,
  context,
  temporalClient,
  solutionId,
  solutionSlug,
  portalId,
  accessPolicy,
});
```

The workflow behind that call is `accelerator.workflow.portal_app_provisioning`.
It is responsible for runtime instantiation, hierarchy materialization, package
manifest creation, negation audit, and shared-widget sync queuing.

## Local Harness Path

`instantiateTenantPortalAppForLocalHarnessOnly` is the direct state-engine path.
It exists for unit tests and local harnesses. It should not become the default
production path because it bypasses Temporal history, retry visibility, and
package orchestration.

## Where To Start

- App creation entrypoint: `create-app.ts`
- App definition and widget selection: `definition.ts`
- Runtime bundle generation: `package-artifact.ts`
- Member access work planning: `member-access.ts`
- Shared-widget sync work planning: `shared-widget-sync.ts`
- Runtime/package types: `contracts.ts`
- Widget registry facade: `../widget-platform/registry.ts`
- Current implementation adapters: `../portal-builder`, `../state-engine`,
  `../orchestration/temporal`

The next engineer should be able to create a new app through this folder:

1. call `defineTenantPortalApp`
2. call `createTenantPortalAppFromDefinition` for Temporal provisioning
3. use `instantiateTenantPortalAppDefinitionForLocalHarnessOnly` only in tests
4. inspect `buildTenantPortalAppArtifact`
5. inspect member-access and shared-widget-sync plans

The long-term goal is still to move generic widget definitions physically out
of `portfolio`, but app authoring now has a stable API here.
