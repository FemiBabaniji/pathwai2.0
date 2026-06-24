import { describe, expect, it } from "vitest";
import { getSupabaseCookieOptions } from "@/lib/supabase/cookie-options";

describe("getSupabaseCookieOptions", () => {
  it("keeps LAN development hosts on insecure cookies for plain HTTP access", () => {
    expect(getSupabaseCookieOptions("192.168.68.69:3000")).toEqual({
      path: "/",
      sameSite: "lax",
    });
  });

  it("still shares cookies across lvh.me tenant subdomains", () => {
    expect(getSupabaseCookieOptions("bfn-uoft.lvh.me:3000")).toEqual({
      domain: ".lvh.me",
      path: "/",
      sameSite: "lax",
    });
  });

  it("keeps secure cookies for public production hosts", () => {
    expect(getSupabaseCookieOptions("preview.coarray.com")).toEqual({
      domain: ".coarray.com",
      path: "/",
      sameSite: "lax",
      secure: true,
    });
  });
});
