"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { createClient } from "@/lib/supabase/client";
import { useAccount } from "@/lib/supabase/useAccount";
import { SignInButton } from "./SignInButton";

export function AuthButton() {
  const account = useAccount();
  const [busy, setBusy] = useState(false);

  if (account.status === "unconfigured") return null;

  async function signOut() {
    setBusy(true);
    const supabase = createClient();
    const { error } = await supabase.auth.signOut();
    if (error) console.error("[AuthButton] sign-out failed", error);
    setBusy(false);
  }

  if (account.status !== "signed-in") {
    return (
      <SignInButton
        variant="ghost"
        aria-label="Sign in with Google"
        className="px-4 font-medium"
      >
        Sign in
      </SignInButton>
    );
  }

  return (
    <div className="flex min-w-0 items-center gap-1">
      <span className="hidden max-w-[240px] truncate px-2 text-sm text-ink-muted md:block">
        {account.user.email}
      </span>
      <Button
        type="button"
        variant="ghost"
        onClick={signOut}
        disabled={busy}
        className="px-4 font-medium"
      >
        Sign out
      </Button>
    </div>
  );
}
