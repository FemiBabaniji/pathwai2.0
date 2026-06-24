"use client";

import { useMemo, useState, type FormEvent } from "react";
import { buildAuthCallbackUrl, getCurrentAuthNextPath, persistAuthNextPath } from "@/lib/auth/redirect";
import {
  AuthPortalSurface,
} from "@/components/auth/AuthPortalSurface";
import { createClient } from "@/lib/supabase/client";
import { AcceleratorPortalAccessGateAside, AcceleratorPortalAccessGateForm } from "./AcceleratorPortalAccessGateSections";
import type { PortalAccessViewData } from "./CustomerPortalAccessGate";

type AcceleratorPortalAccessGateProps = {
  context: PortalAccessViewData;
  accessDenied?: boolean;
};

function buildPortalCallbackUrl() {
  return buildAuthCallbackUrl(getCurrentAuthNextPath());
}

function buildPortalOAuthCallbackUrl() {
  return buildAuthCallbackUrl(getCurrentAuthNextPath());
}

function persistPortalOAuthNext() {
  persistAuthNextPath(getCurrentAuthNextPath());
}

export function AcceleratorPortalAccessGate({
  context,
  accessDenied = false,
}: AcceleratorPortalAccessGateProps) {
  const supabase = useMemo(() => createClient(), []);
  const [email, setEmail] = useState(context.invitation?.email ?? "");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const handleMagicLink = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true);
    setMessage("");

    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        emailRedirectTo: buildPortalCallbackUrl(),
      },
    });

    if (error) {
      setMessage(error.message);
    } else {
      setMessage("Check your email for the founder sign-in link.");
    }

    setLoading(false);
  };

  const handleGoogle = async () => {
    setLoading(true);
    setMessage("");

    persistPortalOAuthNext();
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: buildPortalOAuthCallbackUrl(),
      },
    });

    if (error) {
      setMessage(error.message);
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    setLoading(true);
    await supabase.auth.signOut();
    window.location.reload();
  };

  return (
    <AuthPortalSurface
      eyebrow={context.portal.templateLabel}
      title={context.portal.headline || "Open your founder profile"}
      subtitle={accessDenied
        ? "This account cannot open the founder profile yet. Sign in with the founder email from intake or use the original secure link."
        : "Continue with Google, or we’ll send a magic link to the founder email used during intake."}
      aside={<AcceleratorPortalAccessGateAside accessDenied={accessDenied} context={context} />}
    >
      <AcceleratorPortalAccessGateForm accessDenied={accessDenied} email={email} loading={loading} message={message} onEmailChange={setEmail} onGoogle={handleGoogle} onMagicLink={handleMagicLink} onSignOut={() => void handleSignOut()} />
    </AuthPortalSurface>
  );
}
