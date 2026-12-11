"use client";

import { useState } from "react";
import { Button, type ButtonProps } from "@/components/ui/Button";
import { signInWithGoogle } from "@/lib/supabase/useAccount";

/** Any button whose job is to start the Google sign-in. */
export function SignInButton(props: Omit<ButtonProps, "onClick" | "type">) {
  const [busy, setBusy] = useState(false);

  return (
    <Button
      {...props}
      type="button"
      disabled={busy || props.disabled}
      onClick={async () => {
        setBusy(true);
        // On success the page is already leaving, so stay busy.
        if (!(await signInWithGoogle())) setBusy(false);
      }}
    />
  );
}
