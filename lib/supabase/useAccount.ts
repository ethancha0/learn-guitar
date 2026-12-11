"use client";

import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { createClient, isSupabaseConfigured } from "./client";

export type Account =
  /** The stored session has not been read yet. */
  | { status: "loading" }
  | { status: "signed-in"; user: User }
  | { status: "signed-out" }
  /** This build has no Supabase project, so songs live in the browser. */
  | { status: "unconfigured" };

/** Who is signed in, kept current across sign-in, sign-out and expiry. */
export function useAccount(): Account {
  const [account, setAccount] = useState<Account>(() =>
    isSupabaseConfigured() ? { status: "loading" } : { status: "unconfigured" },
  );

  useEffect(() => {
    if (!isSupabaseConfigured()) return;
    // Fires once straight away with the stored session, then on every change.
    const {
      data: { subscription },
    } = createClient().auth.onAuthStateChange((_event, session) => {
      setAccount(
        session
          ? { status: "signed-in", user: session.user }
          : { status: "signed-out" },
      );
    });
    return () => subscription.unsubscribe();
  }, []);

  return account;
}

/**
 * Leaves for Google's sign-in page, returning to the library. Resolves to false
 * when the redirect could not be started.
 *
 * The return URL is fixed because Supabase matches it, query included, against
 * the project's allow-list.
 */
export async function signInWithGoogle(): Promise<boolean> {
  const { error } = await createClient().auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: `${window.location.origin}/auth/callback?next=/library`,
    },
  });
  if (error) console.error("[auth] Google sign-in failed", error);
  return !error;
}
