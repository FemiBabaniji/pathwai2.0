import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseCookieOptions } from "./cookie-options";

function buildNextResponse(args: {
  request: NextRequest;
  requestHeaders?: Headers;
}) {
  return NextResponse.next({
    request: args.requestHeaders
      ? { headers: args.requestHeaders }
      : args.request,
  });
}

export async function updateSession(request: NextRequest, requestHeaders?: Headers) {
  let supabaseResponse = NextResponse.next({
    request: requestHeaders
      ? { headers: requestHeaders }
      : request,
  });
  const cookieOptions = getSupabaseCookieOptions(
    request.headers.get("x-forwarded-host") ?? request.headers.get("host"),
  );

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookieOptions,
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          supabaseResponse = buildNextResponse({
            request,
            requestHeaders,
          });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  // Refresh session if expired
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return { supabaseResponse, user };
}
