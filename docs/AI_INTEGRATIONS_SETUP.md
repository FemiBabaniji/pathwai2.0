# AI Integrations Setup

## ChatGPT Actions

Use the OpenAPI spec at:

`/openapi/chatgpt-actions.json`

In local development that resolves to:

`http://localhost:3000/openapi/chatgpt-actions.json`

Primary API surfaces exposed in the spec:

- `/api/engagements`
- `/api/engagements/{id}`
- `/api/engagements/{id}/rooms`
- `/api/engagements/{id}/ingestion`
- `/api/engagements/{id}/integrations`
- `/api/engagements/{id}/renders`

Recommended auth model:

- authenticated bearer session routed through your app
- do not expose service-role credentials to ChatGPT

## MCP Clients

Base endpoints:

- resources: `/api/mcp/resources`
- tools: `/api/mcp/tools`

Local URLs:

- `http://localhost:3000/api/mcp/resources`
- `http://localhost:3000/api/mcp/tools`

Example engagement resource URL:

`http://localhost:3000/api/mcp/resources?uri=engagement://your-engagement-slug`

## Current Tool Surface

- `engagement.list`
- `engagement.get`
- `engagement.listRooms`
- `integration.list`
- `integration.configure`
- `integration.sync`
- `queue.list`
- `queue.approve`
- `queue.reject`
- `render.list`
- `render.create`
- `render.share`
