"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { prefetchInternalRouteOnce } from "@/lib/navigation/client-route-prefetch";
import { createClient } from "@/lib/supabase/client";

function buildInitials(value: string) {
  const words = value.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "W";
  return words
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? "")
    .join("");
}

export function AcceleratorSidebarSessionFooter({
  sessionUserEmail = null,
  sessionUserName = null,
}: {
  sessionUserEmail?: string | null;
  sessionUserName?: string | null;
}) {
  const router = useRouter();
  const [isSigningOut, setIsSigningOut] = useState(false);
  const displayName = sessionUserName || sessionUserEmail?.split("@")[0] || "Workspace user";
  const displayEmail = sessionUserEmail || "Signed in";

  useEffect(() => {
    prefetchInternalRouteOnce({
      href: "/auth/login",
      router,
    });
  }, [router]);

  async function handleSignOut() {
    if (isSigningOut) return;
    setIsSigningOut(true);

    try {
      await fetch("/api/demo/bfn-admin/sign-out", {
        method: "POST",
        credentials: "same-origin",
      }).catch(() => null);

      const supabase = createClient();
      await supabase.auth.signOut();
      router.push("/auth/login");
      router.refresh();
    } finally {
      setIsSigningOut(false);
    }
  }

  return (
    <div className="rounded-[10px] border border-[rgba(27,27,24,0.08)] bg-white/75 p-[8px] shadow-[0_1px_2px_rgba(27,27,24,0.04)]">
      <div className="flex items-center gap-[8px]">
        <div className="grid h-[22px] w-[22px] shrink-0 place-items-center rounded-full bg-[#D9D3C2] text-[10px] font-[550] text-[#5C4F1A]">
          {buildInitials(displayName)}
        </div>
        <div className="min-w-0 flex-1">
          <div className="truncate text-[12px] text-[#1B1B18]">
            {displayName}
          </div>
          <div className="truncate text-[11px] text-[#87857C]">
            {displayEmail}
          </div>
        </div>
        <button
          type="button"
          onClick={() => void handleSignOut()}
          disabled={isSigningOut}
          className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] text-[#46443E] transition hover:bg-[#F1F0EC] hover:text-[#1B1B18] disabled:cursor-wait disabled:opacity-60"
        >
          <LogOut className="h-[15px] w-[15px]" strokeWidth={1.8} />
          <span className="sr-only">{isSigningOut ? "Signing out" : "Sign out"}</span>
        </button>
      </div>
    </div>
  );
}
