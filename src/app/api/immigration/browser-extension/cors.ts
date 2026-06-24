import { NextRequest, NextResponse } from "next/server";

const DEFAULT_ALLOW_METHODS = "GET, POST, OPTIONS";
const DEFAULT_ALLOW_HEADERS = "authorization, content-type";
const DEFAULT_MAX_AGE = "86400";

function applyBrowserExtensionCorsHeaders(headers: Headers, request?: NextRequest) {
  const origin = request?.headers.get("origin")?.trim();
  const requestedMethod = request?.headers.get("access-control-request-method")?.trim();
  const requestedHeaders = request?.headers.get("access-control-request-headers")?.trim();
  const requestedPrivateNetwork = request?.headers.get("access-control-request-private-network")?.trim();

  headers.set("Access-Control-Allow-Origin", origin || "*");
  headers.set("Access-Control-Allow-Methods", requestedMethod || DEFAULT_ALLOW_METHODS);
  headers.set("Access-Control-Allow-Headers", requestedHeaders || DEFAULT_ALLOW_HEADERS);
  headers.set("Access-Control-Max-Age", DEFAULT_MAX_AGE);
  headers.set("Vary", "Origin, Access-Control-Request-Method, Access-Control-Request-Headers, Access-Control-Request-Private-Network");

  if (requestedPrivateNetwork?.toLowerCase() === "true") {
    headers.set("Access-Control-Allow-Private-Network", "true");
  }
}

export function withBrowserExtensionCors(response: NextResponse, request?: NextRequest) {
  applyBrowserExtensionCorsHeaders(response.headers, request);
  return response;
}

export function browserExtensionCorsPreflight(request: NextRequest) {
  return withBrowserExtensionCors(new NextResponse(null, { status: 204 }), request);
}
