"use client";

import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { Button } from "@/components/ui/Button";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";

export function AuthButton() {
  const [user, setUser] = useState<User | null>(null);
  const [busy, setBusy] = useState(false);
  const configured = isSupabaseConfigured();

  useEffect(() => {
    if (!configured) return;
    const supabase = createClient();
    let mounted = true;

    supabase.auth.getUser().then(({ data }) => {
      if (mounted) setUser(data.user);
    });
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [configured]);

  if (!configured) return null;

  async function signIn() {
    setBusy(true);
    const supabase = createClient();
    const redirectTo = `${window.location.origin}/auth/callback?next=/library`;
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo },
    });
    if (error) {
      console.error("[AuthButton] Google sign-in failed", error);
      setBusy(false);
    }
  }

  async function signOut() {
    setBusy(true);
    const supabase = createClient();
    const { error } = await supabase.auth.signOut();
    if (error) console.error("[AuthButton] sign-out failed", error);
    setBusy(false);
  }

  if (!user) {
    return (
      <Button
        type="button"
        variant="ghost"
        onClick={signIn}
        disabled={busy}
        aria-label="Sign in with Google"
        className="px-4 font-medium"
      >
        Sign in
      </Button>
    );
  }

  return (
    <div className="flex min-w-0 items-center gap-1">
      <span className="hidden max-w-[240px] truncate px-2 text-sm text-ink-muted md:block">
        {user.email}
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
