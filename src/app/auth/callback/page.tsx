"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { BrainCircuit, Loader2, AlertCircle } from "lucide-react";

export default function AuthCallbackPage() {
  const router = useRouter();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function completeAuth() {
      try {
        const params = new URLSearchParams(window.location.search);
        const code = params.get("code");
        const errorDesc = params.get("error_description") || params.get("error");

        if (errorDesc) {
          if (active) setErrorMessage(errorDesc);
          return;
        }

        if (code) {
          const { error } = await supabase.auth.exchangeCodeForSession(code);
          if (error) {
            if (active) setErrorMessage(error.message);
            return;
          }
        } else {
          await supabase.auth.getSession();
        }

        if (active) {
          router.replace("/");
        }
      } catch (err: unknown) {
        if (active) {
          setErrorMessage(
            err instanceof Error ? err.message : "Could not complete Google sign-in."
          );
        }
      }
    }

    completeAuth();
    return () => {
      active = false;
    };
  }, [router]);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-background text-foreground p-6">
      <div className="w-full max-w-sm rounded-2xl border border-border bg-card p-8 text-center shadow-lg">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <BrainCircuit size={26} />
        </div>

        {errorMessage ? (
          <>
            <div className="mb-3 flex items-center justify-center gap-2 text-rose-500 font-semibold">
              <AlertCircle size={18} />
              <span>Sign-in couldn&apos;t finish</span>
            </div>
            <p className="text-sm text-muted-foreground mb-6">{errorMessage}</p>
            <button
              onClick={() => router.replace("/")}
              className="w-full rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90 transition-opacity"
            >
              Return to Quizzy
            </button>
          </>
        ) : (
          <>
            <div className="mb-2 flex items-center justify-center gap-2 font-semibold text-foreground">
              <Loader2 size={18} className="animate-spin text-primary" />
              <span>Signing you into Quizzy...</span>
            </div>
            <p className="text-xs text-muted-foreground">
              Setting up your personalized study session.
            </p>
          </>
        )}
      </div>
    </main>
  );
}
